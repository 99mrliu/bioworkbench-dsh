import { createHash } from 'node:crypto'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { performance } from 'node:perf_hooks'
import type { DataType, Tensor } from '@huggingface/transformers'

type FeatureExtractor = (
  texts: string[],
  options: { pooling: 'mean' | 'cls'; normalize: true },
) => Promise<Tensor>

/** Original model and the Transformers.js-compatible ONNX conversion actually loaded. */
export const E5_BASE_MODEL_ID = 'intfloat/multilingual-e5-small'
export const DEFAULT_EMBEDDING_MODEL_ID = 'Xenova/multilingual-e5-small'
export const DEFAULT_EMBEDDING_MODEL_REVISION = '761b726dd34fb83930e26aab4e9ac3899aa1fa78'
export const DEFAULT_EMBEDDING_DTYPE = 'q8'
export const E5_DIMENSIONS = 384
export const BGE_M3_MODEL_ID = 'Xenova/bge-m3'
export const BGE_M3_BASE_MODEL_ID = 'BAAI/bge-m3'
export const BGE_M3_DIMENSIONS = 1024

/** 每种 embedding 模型的推理约定：pooling 方式、是否加 E5 角色前缀、向量维度。 */
export interface EmbeddingProfile {
  pooling: 'mean' | 'cls'
  rolePrefix: boolean
  dimensions: number
  baseModelId: string
}
const E5_PROFILE: EmbeddingProfile = { pooling: 'mean', rolePrefix: true, dimensions: E5_DIMENSIONS, baseModelId: E5_BASE_MODEL_ID }
const BGE_M3_PROFILE: EmbeddingProfile = { pooling: 'cls', rolePrefix: false, dimensions: BGE_M3_DIMENSIONS, baseModelId: BGE_M3_BASE_MODEL_ID }

/** 按 runtime modelId 选择推理约定；未知模型回退到 E5 约定（保持向后兼容）。 */
export function embeddingProfileFor(modelId: string): EmbeddingProfile {
  return modelId.toLowerCase().includes('bge-m3') ? BGE_M3_PROFILE : E5_PROFILE
}
export const SEMANTIC_INDEX_FORMAT_VERSION = 1
export const SEMANTIC_TEXT_FORMAT_VERSION = 2
export const DEFAULT_DESCRIPTION_MAX_CHARS = 600
const SEMANTIC_TEXT_MAX_CHARS = 1200
export const DEFAULT_SEMANTIC_INDEX_PATH = fileURLToPath(
  new URL('../../data/embeddings/index.json', import.meta.url),
)
export const DEFAULT_MODEL_CACHE_DIR = fileURLToPath(
  new URL('../../data/embeddings/model-cache/', import.meta.url),
)

export type EmbeddingRole = 'query' | 'passage'

export interface EmbeddingProviderOptions {
  modelId?: string
  modelRevision?: string
  dtype?: string
  cacheDir?: string
  remoteHost?: string
  allowRemoteModels?: boolean
}

export interface SemanticIndexEntry {
  name: string
  textHash: string
}

export interface SemanticIndexMetadata {
  formatVersion: number
  modelId: string
  baseModelId: string
  modelRevision: string
  dtype: string
  dimensions: number
  toolCount: number
  catalogVersion: string
  textFormatVersion: number
  descriptionMaxChars: number
  vectorFile: string
  vectorEncoding: 'float32le'
  builtAt: string
  buildDurationMs: number
}

export interface SemanticIndexFile extends SemanticIndexMetadata {
  entries: SemanticIndexEntry[]
}

export interface LoadedSemanticIndex extends SemanticIndexFile {
  vectors: Float32Array
}

export interface SemanticIndexView {
  dimensions: number
  entries: Array<{ name: string }>
  vectors: Float32Array
}

export interface SemanticHit {
  name: string
  score: number
}

export interface SemanticSearchOptions {
  limit?: number
}

export interface SemanticRetrieverOptions extends EmbeddingProviderOptions {
  indexPath?: string
}

export interface SemanticSearchDiagnostics {
  results: SemanticHit[]
  error: string | null
  cold: boolean
  timing: {
    totalMs: number
    indexLoadMs: number
    modelLoadMs: number
    queryEmbeddingMs: number
    cosineSearchMs: number
  }
}

export interface CatalogEmbeddingText {
  name: string
  description?: string | null
  nameZh?: string
  nameEn?: string
  summaryZh?: string
  summaryEn?: string
  keywordsEn?: string[]
  keywordsZh?: string[]
  aliases?: string[]
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error)
}

function normalizedRemoteHost(value: string): string {
  return value.endsWith('/') ? value : `${value}/`
}

/** E5 requires role prefixes for asymmetric retrieval, including non-English input. */
export function formatE5Input(text: string, role: EmbeddingRole): string {
  const trimmed = text.trim()
  const prefix = `${role}: `
  return trimmed.toLowerCase().startsWith(prefix) ? trimmed : `${prefix}${trimmed}`
}

/** Put bilingual metadata before the bounded description so 512-token truncation drops description tail first. */
export function toolEmbeddingText(
  tool: CatalogEmbeddingText,
  descriptionMaxChars = DEFAULT_DESCRIPTION_MAX_CHARS,
): string {
  const normalize = (value: string | null | undefined) => (value ?? '').replace(/\s+/g, ' ').trim()
  const list = (values: string[] | undefined) => (values ?? []).map(value => normalize(value)).filter(Boolean).join(', ')
  const name = normalize(tool.name.replace(/_/g, ' '))
  const description = normalize(tool.description)
  const concise = description.length > descriptionMaxChars
    ? `${description.slice(0, Math.max(0, descriptionMaxChars - 1)).trimEnd()}…`
    : description
  const text = [
    name,
    normalize(tool.nameEn),
    normalize(tool.nameZh),
    list(tool.aliases),
    list(tool.keywordsEn),
    list(tool.keywordsZh),
    normalize(tool.summaryEn),
    normalize(tool.summaryZh),
    concise,
  ].filter(Boolean).join('\n')
  return text.length > SEMANTIC_TEXT_MAX_CHARS
    ? `${text.slice(0, SEMANTIC_TEXT_MAX_CHARS - 1).trimEnd()}…`
    : text
}

export function toolTextHash(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

/**
 * Lazy, in-process E5 provider. A failed load/inference returns null so callers
 * can fall back to keyword/domain retrieval; it never fabricates vectors.
 */
export class E5EmbeddingProvider {
  readonly modelId: string
  readonly modelRevision: string
  readonly dtype: string
  readonly cacheDir: string
  readonly remoteHost?: string
  readonly allowRemoteModels: boolean
  lastError: string | null = null
  loadDurationMs = 0

  private extractor: FeatureExtractor | null = null
  private loading: Promise<boolean> | null = null

  constructor(options: EmbeddingProviderOptions = {}) {
    this.modelId = options.modelId ?? process.env.BIOWB_EMBEDDING_MODEL ?? DEFAULT_EMBEDDING_MODEL_ID
    this.modelRevision = options.modelRevision
      ?? process.env.BIOWB_EMBEDDING_MODEL_REVISION
      ?? DEFAULT_EMBEDDING_MODEL_REVISION
    this.dtype = options.dtype ?? process.env.BIOWB_EMBEDDING_DTYPE ?? DEFAULT_EMBEDDING_DTYPE
    this.cacheDir = options.cacheDir ?? process.env.BIOWB_MODEL_CACHE ?? DEFAULT_MODEL_CACHE_DIR
    const endpoint = options.remoteHost ?? process.env.BIOWB_HF_ENDPOINT ?? process.env.HF_ENDPOINT
    this.remoteHost = endpoint ? normalizedRemoteHost(endpoint) : undefined
    this.allowRemoteModels = options.allowRemoteModels ?? process.env.BIOWB_SEMANTIC_OFFLINE !== '1'
  }

  get loaded(): boolean {
    return this.extractor !== null
  }

  async load(): Promise<boolean> {
    if (this.extractor) return true
    if (!this.loading) this.loading = this.loadModel()
    return this.loading
  }

  private async loadModel(): Promise<boolean> {
    const started = performance.now()
    try {
      // Dynamic import keeps keyword-only startup independent of ONNX/model assets.
      const { env, pipeline } = await import('@huggingface/transformers')
      env.cacheDir = this.cacheDir
      env.allowRemoteModels = this.allowRemoteModels
      if (this.remoteHost) env.remoteHost = this.remoteHost
      this.extractor = await pipeline('feature-extraction', this.modelId, {
        revision: this.modelRevision,
        dtype: this.dtype as DataType,
        cache_dir: this.cacheDir,
        local_files_only: !this.allowRemoteModels,
      }) as unknown as FeatureExtractor
      this.lastError = null
      this.loadDurationMs = performance.now() - started
      return true
    } catch (error) {
      this.lastError = `Embedding model unavailable (${this.modelId}@${this.modelRevision}, ${this.dtype}): ${errorMessage(error)}`
      this.loadDurationMs = performance.now() - started
      return false
    }
  }

  async embed(texts: string[], role: EmbeddingRole = 'query'): Promise<Float32Array[] | null> {
    if (texts.length === 0) return []
    if (!await this.load()) return null
    const extractor = this.extractor
    if (!extractor) return null
    try {
      const profile = embeddingProfileFor(this.modelId)
      const inputs = profile.rolePrefix ? texts.map(text => formatE5Input(text, role)) : texts
      const output = await extractor(inputs, { pooling: profile.pooling, normalize: true })
      const dimensions = output.dims[1]
      if (output.dims.length !== 2 || output.dims[0] !== texts.length || !dimensions) {
        output.dispose()
        throw new Error(`Unexpected embedding shape [${output.dims.join(', ')}] for ${texts.length} texts`)
      }
      const data = output.data
      if (data.length !== texts.length * dimensions) {
        output.dispose()
        throw new Error(`Embedding data length ${data.length} does not match shape [${output.dims.join(', ')}]`)
      }
      const vectors: Float32Array[] = []
      for (let row = 0; row < texts.length; row++) {
        const start = row * dimensions
        const vector = new Float32Array(dimensions)
        for (let column = 0; column < dimensions; column++) vector[column] = Number(data[start + column] ?? 0)
        vectors.push(vector)
      }
      output.dispose()
      this.lastError = null
      return vectors
    } catch (error) {
      this.lastError = `Embedding inference failed: ${errorMessage(error)}`
      return null
    }
  }
}

export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  if (a.length === 0 || a.length !== b.length) return 0
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < a.length; i++) {
    const av = a[i] ?? 0
    const bv = b[i] ?? 0
    dot += av * bv
    normA += av * av
    normB += bv * bv
  }
  if (normA === 0 || normB === 0) return 0
  return dot / Math.sqrt(normA * normB)
}

/** Exhaustive cosine top-k over 3,179 short vectors; no vector DB is needed. */
export function rankByCosine(
  query: Float32Array,
  index: SemanticIndexView,
  limit = 10,
): SemanticHit[] {
  const k = Math.min(Math.max(Math.floor(limit), 1), 100)
  if (query.length !== index.dimensions || index.vectors.length !== index.entries.length * index.dimensions) {
    return []
  }
  let queryNorm = 0
  for (const value of query) queryNorm += value * value
  if (queryNorm === 0) return []
  queryNorm = Math.sqrt(queryNorm)

  const hits: SemanticHit[] = []
  for (let row = 0; row < index.entries.length; row++) {
    const offset = row * index.dimensions
    let dot = 0
    let documentNorm = 0
    for (let column = 0; column < index.dimensions; column++) {
      const value = index.vectors[offset + column] ?? 0
      dot += (query[column] ?? 0) * value
      documentNorm += value * value
    }
    const entry = index.entries[row]
    if (!entry) continue
    const score = documentNorm === 0 ? 0 : dot / (queryNorm * Math.sqrt(documentNorm))
    hits.push({ name: entry.name, score })
  }
  hits.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
  return hits.slice(0, k)
}

function validateIndexMetadata(value: unknown): asserts value is SemanticIndexFile {
  if (!value || typeof value !== 'object') throw new Error('Semantic index metadata is not an object')
  const metadata = value as Partial<SemanticIndexFile>
  if (metadata.formatVersion !== SEMANTIC_INDEX_FORMAT_VERSION) {
    throw new Error(`Unsupported semantic index format: ${String(metadata.formatVersion)}`)
  }
  if (!metadata.modelId || !metadata.modelRevision || !metadata.dtype) {
    throw new Error('Semantic index is missing model identity')
  }
  if (!Number.isInteger(metadata.dimensions) || (metadata.dimensions ?? 0) <= 0) {
    throw new Error('Semantic index has invalid dimensions')
  }
  if (!Number.isInteger(metadata.toolCount) || (metadata.toolCount ?? 0) < 0) {
    throw new Error('Semantic index has invalid tool count')
  }
  if (!Array.isArray(metadata.entries) || metadata.entries.length !== metadata.toolCount) {
    throw new Error('Semantic index entries do not match tool count')
  }
  if (metadata.vectorEncoding !== 'float32le' || !metadata.vectorFile) {
    throw new Error('Semantic index has invalid vector encoding')
  }
  const names = new Set<string>()
  for (const entry of metadata.entries) {
    if (!entry || typeof entry.name !== 'string' || !entry.name || typeof entry.textHash !== 'string') {
      throw new Error('Semantic index contains an invalid entry')
    }
    if (names.has(entry.name)) throw new Error(`Duplicate semantic index entry: ${entry.name}`)
    names.add(entry.name)
  }
}

export async function loadSemanticIndex(indexPath = DEFAULT_SEMANTIC_INDEX_PATH): Promise<LoadedSemanticIndex | null> {
  try {
    const metadata: unknown = JSON.parse(await readFile(indexPath, 'utf8'))
    validateIndexMetadata(metadata)
    const dimensions = metadata.dimensions
    const expectedValues = metadata.toolCount * dimensions
    const vectorPath = resolve(dirname(indexPath), metadata.vectorFile)
    const bytes = await readFile(vectorPath)
    if (bytes.byteLength !== expectedValues * 4) {
      throw new Error(`Vector file has ${bytes.byteLength} bytes; expected ${expectedValues * 4}`)
    }
    const vectors = new Float32Array(expectedValues)
    for (let i = 0; i < expectedValues; i++) vectors[i] = bytes.readFloatLE(i * 4)
    return { ...metadata, entries: metadata.entries.map(entry => ({ ...entry })), vectors }
  } catch {
    return null
  }
}

/** Persist Float32LE vectors separately and atomically replace each local file. */
export async function saveSemanticIndex(
  indexPath: string,
  index: LoadedSemanticIndex,
): Promise<void> {
  validateIndexMetadata(index)
  const expectedValues = index.toolCount * index.dimensions
  if (index.vectors.length !== expectedValues) {
    throw new Error(`Cannot save ${index.vectors.length} values for ${index.toolCount}x${index.dimensions} index`)
  }
  const vectorPath = resolve(dirname(indexPath), index.vectorFile)
  const bytes = Buffer.allocUnsafe(expectedValues * 4)
  for (let i = 0; i < expectedValues; i++) bytes.writeFloatLE(index.vectors[i] ?? 0, i * 4)
  const metadata: SemanticIndexFile = {
    formatVersion: index.formatVersion,
    modelId: index.modelId,
    baseModelId: index.baseModelId,
    modelRevision: index.modelRevision,
    dtype: index.dtype,
    dimensions: index.dimensions,
    toolCount: index.toolCount,
    catalogVersion: index.catalogVersion,
    textFormatVersion: index.textFormatVersion,
    descriptionMaxChars: index.descriptionMaxChars,
    vectorFile: index.vectorFile,
    vectorEncoding: 'float32le',
    builtAt: index.builtAt,
    buildDurationMs: index.buildDurationMs,
    entries: index.entries.map(entry => ({ ...entry })),
  }
  const suffix = `.tmp-${process.pid}`
  await writeFile(`${vectorPath}${suffix}`, bytes)
  await rename(`${vectorPath}${suffix}`, vectorPath)
  await writeFile(`${indexPath}${suffix}`, `${JSON.stringify(metadata, null, 2)}\n`, 'utf8')
  await rename(`${indexPath}${suffix}`, indexPath)
}

/** Lazy semantic search with cold/warm diagnostics and empty-result fallback. */
export class SemanticRetriever {
  readonly indexPath: string
  lastError: string | null = null

  private readonly providerOptions: EmbeddingProviderOptions
  private index: LoadedSemanticIndex | null = null
  private provider: E5EmbeddingProvider | null = null
  private loading: Promise<boolean> | null = null
  private attempted = false
  private indexLoadMs = 0
  private modelLoadMs = 0

  constructor(options: SemanticRetrieverOptions = {}) {
    this.indexPath = options.indexPath ?? DEFAULT_SEMANTIC_INDEX_PATH
    this.providerOptions = {
      modelId: options.modelId,
      modelRevision: options.modelRevision,
      dtype: options.dtype,
      cacheDir: options.cacheDir,
      remoteHost: options.remoteHost,
      allowRemoteModels: options.allowRemoteModels,
    }
  }

  private async ensureLoaded(): Promise<boolean> {
    if (this.index && this.provider?.loaded) return true
    if (!this.loading) this.loading = this.load()
    return this.loading
  }

  private async load(): Promise<boolean> {
    this.attempted = true
    const indexStarted = performance.now()
    this.index = await loadSemanticIndex(this.indexPath)
    this.indexLoadMs = performance.now() - indexStarted
    if (!this.index) {
      this.lastError = `Unable to load semantic index: ${this.indexPath}`
      return false
    }
    const overrides = this.providerOptions
    this.provider = new E5EmbeddingProvider({
      ...overrides,
      modelId: overrides.modelId ?? this.index.modelId,
      modelRevision: overrides.modelRevision ?? this.index.modelRevision,
      dtype: overrides.dtype ?? this.index.dtype,
    })
    if (this.provider.modelId !== this.index.modelId
      || this.provider.modelRevision !== this.index.modelRevision
      || this.provider.dtype !== this.index.dtype) {
      this.lastError = 'Embedding provider configuration does not match the persisted index'
      return false
    }
    const modelStarted = performance.now()
    const loaded = await this.provider.load()
    this.modelLoadMs = performance.now() - modelStarted
    if (!loaded) {
      this.lastError = this.provider.lastError ?? 'Embedding model unavailable'
      return false
    }
    this.lastError = null
    return true
  }

  async search(query: string, options: SemanticSearchOptions = {}): Promise<SemanticHit[]> {
    return (await this.searchWithDiagnostics(query, options)).results
  }

  async searchWithDiagnostics(
    query: string,
    options: SemanticSearchOptions = {},
  ): Promise<SemanticSearchDiagnostics> {
    const totalStarted = performance.now()
    const cold = !this.attempted
    let queryEmbeddingMs = 0
    let cosineSearchMs = 0
    let results: SemanticHit[] = []
    try {
      if (query.trim() && await this.ensureLoaded()) {
        const index = this.index
        const provider = this.provider
        if (!index || !provider) throw new Error('Semantic retriever did not initialize')
        const embeddingStarted = performance.now()
        const vectors = await provider.embed([query], 'query')
        queryEmbeddingMs = performance.now() - embeddingStarted
        const queryVector = vectors?.[0]
        if (!queryVector) {
          this.lastError = provider.lastError ?? 'Embedding provider returned no query vector'
        } else if (queryVector.length !== index.dimensions) {
          this.lastError = `Query dimensions ${queryVector.length} do not match index dimensions ${index.dimensions}`
        } else {
          const searchStarted = performance.now()
          results = rankByCosine(queryVector, index, options.limit ?? 10)
          cosineSearchMs = performance.now() - searchStarted
          this.lastError = null
        }
      }
    } catch (error) {
      this.lastError = `Semantic search failed: ${errorMessage(error)}`
      results = []
    }
    return {
      results,
      error: this.lastError,
      cold,
      timing: {
        totalMs: performance.now() - totalStarted,
        indexLoadMs: cold ? this.indexLoadMs : 0,
        modelLoadMs: cold ? this.modelLoadMs : 0,
        queryEmbeddingMs,
        cosineSearchMs,
      },
    }
  }
}

#!/usr/bin/env node
import { readFile, readdir, stat, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { performance } from 'node:perf_hooks'
import {
  DEFAULT_DESCRIPTION_MAX_CHARS,
  DEFAULT_MODEL_CACHE_DIR,
  DEFAULT_SEMANTIC_INDEX_PATH,
  E5_BASE_MODEL_ID,
  E5_DIMENSIONS,
  E5EmbeddingProvider,
  SEMANTIC_INDEX_FORMAT_VERSION,
  SEMANTIC_TEXT_FORMAT_VERSION,
  loadSemanticIndex,
  saveSemanticIndex,
  toolEmbeddingText,
  toolTextHash,
} from '../lib/registry/semantic.js'
import { enrichIndex } from '../lib/registry/catalog.js'

const projectRoot = fileURLToPath(new URL('../', import.meta.url))
const catalogPath = fileURLToPath(new URL('../data/catalog-index.json', import.meta.url))
const metadataPath = fileURLToPath(new URL('../data/metadata/tools.json', import.meta.url))
const args = process.argv.slice(2)
const full = args.includes('--full')
const offline = args.includes('--offline')
const batchArg = args.find(arg => arg.startsWith('--batch-size='))
const reportArg = args.find(arg => arg.startsWith('--report='))
const batchSize = Math.max(1, Math.min(64, Number(batchArg?.split('=')[1] ?? 16)))
const reportPath = reportArg
  ? resolve(projectRoot, reportArg.split('=')[1])
  : fileURLToPath(new URL('../artifacts/embedding-build.json', import.meta.url))
const knownFlags = args.filter(arg => !arg.startsWith('--batch-size=') && !arg.startsWith('--report='))
for (const arg of knownFlags) {
  if (!['--full', '--offline'].includes(arg)) throw new Error(`Unknown argument: ${arg}`)
}
if (!Number.isInteger(batchSize)) throw new Error('--batch-size must be an integer from 1 to 64')

const mib = bytes => Number((bytes / 1048576).toFixed(3))
const ms = value => Number(value.toFixed(3))
const rss = () => process.memoryUsage().rss

async function fileSize(path) {
  try {
    return (await stat(path)).size
  } catch {
    return 0
  }
}

async function directorySize(path) {
  let total = 0
  let entries
  try {
    entries = await readdir(path, { withFileTypes: true })
  } catch {
    return 0
  }
  for (const entry of entries) {
    const child = join(path, entry.name)
    if (entry.isDirectory()) total += await directorySize(child)
    else if (entry.isFile()) total += (await stat(child)).size
  }
  return total
}

const started = performance.now()
const initialRSS = rss()
let peakRSS = initialRSS
const existing = full ? null : await loadSemanticIndex(DEFAULT_SEMANTIC_INDEX_PATH)
const rawCatalog = JSON.parse(await readFile(catalogPath, 'utf8'))
const metadata = JSON.parse(await readFile(metadataPath, 'utf8'))
if (!Array.isArray(metadata)) throw new Error('Embedding metadata must be an array')
const catalog = enrichIndex(rawCatalog, metadata)
if (!Array.isArray(catalog.tools)) throw new Error('Catalog tools must be an array')
const names = new Set()
for (const tool of catalog.tools) {
  if (!tool.name || names.has(tool.name)) throw new Error(`Missing or duplicate catalog tool: ${tool.name}`)
  names.add(tool.name)
}

const compatible = existing
  && existing.modelId === (process.env.BIOWB_EMBEDDING_MODEL ?? 'Xenova/multilingual-e5-small')
  && existing.modelRevision === (process.env.BIOWB_EMBEDDING_MODEL_REVISION ?? '761b726dd34fb83930e26aab4e9ac3899aa1fa78')
  && existing.dtype === (process.env.BIOWB_EMBEDDING_DTYPE ?? 'q8')
  && existing.textFormatVersion === SEMANTIC_TEXT_FORMAT_VERSION
  && existing.descriptionMaxChars === DEFAULT_DESCRIPTION_MAX_CHARS
  && existing.dimensions === E5_DIMENSIONS

const dimensions = compatible ? existing.dimensions : E5_DIMENSIONS
const vectors = new Float32Array(catalog.tools.length * dimensions)
const entries = []
const pending = []
const oldRows = new Map()
if (compatible) {
  existing.entries.forEach((entry, row) => oldRows.set(entry.name, { entry, row }))
}
const layoutChanged = !existing || !compatible
  || existing.catalogVersion !== String(catalog.version ?? '')
  || existing.entries.length !== catalog.tools.length
  || existing.entries.some((entry, row) => entry.name !== catalog.tools[row]?.name)
for (let row = 0; row < catalog.tools.length; row++) {
  const tool = catalog.tools[row]
  const text = toolEmbeddingText(tool)
  const textHash = toolTextHash(text)
  entries.push({ name: tool.name, textHash })
  const old = oldRows.get(tool.name)
  if (old && old.entry.textHash === textHash) {
    const oldOffset = old.row * dimensions
    vectors.set(existing.vectors.subarray(oldOffset, oldOffset + dimensions), row * dimensions)
  } else {
    pending.push({ row, text, name: tool.name })
  }
}

const provider = new E5EmbeddingProvider({ allowRemoteModels: !offline })
let modelLoadMs = 0
let embeddingMs = 0
let embeddedCount = 0
let failure = null
if (pending.length > 0) {
  const loadStarted = performance.now()
  const loaded = await provider.load()
  modelLoadMs = performance.now() - loadStarted
  peakRSS = Math.max(peakRSS, rss())
  if (!loaded) {
    failure = provider.lastError ?? 'Embedding model failed to load'
  } else {
    const embedStarted = performance.now()
    for (let offset = 0; offset < pending.length; offset += batchSize) {
      const batch = pending.slice(offset, offset + batchSize)
      const embedded = await provider.embed(batch.map(item => item.text), 'passage')
      if (!embedded || embedded.length !== batch.length) {
        failure = provider.lastError ?? `Embedding batch ${offset / batchSize + 1} returned no vectors`
        break
      }
      for (let i = 0; i < batch.length; i++) {
        const vector = embedded[i]
        const item = batch[i]
        if (!vector || vector.length !== dimensions || !vector.every(Number.isFinite)) {
          failure = `Invalid vector for ${item?.name ?? `row ${offset + i}`}`
          break
        }
        vectors.set(vector, item.row * dimensions)
        embeddedCount++
      }
      if (failure) break
      peakRSS = Math.max(peakRSS, rss())
      const completed = Math.min(offset + batch.length, pending.length)
      if (completed % (batchSize * 10) === 0 || completed === pending.length) {
        console.error(`embedded ${completed}/${pending.length}; RSS ${mib(rss())} MiB`)
      }
    }
    embeddingMs = performance.now() - embedStarted
  }
}

const vectorPath = resolve(dirname(DEFAULT_SEMANTIC_INDEX_PATH), 'index.bin')
let saved = false
if (!failure && (pending.length > 0 || layoutChanged)) {
  const buildDurationMs = performance.now() - started
  await saveSemanticIndex(DEFAULT_SEMANTIC_INDEX_PATH, {
    formatVersion: SEMANTIC_INDEX_FORMAT_VERSION,
    modelId: provider.modelId,
    baseModelId: E5_BASE_MODEL_ID,
    modelRevision: provider.modelRevision,
    dtype: provider.dtype,
    dimensions,
    toolCount: entries.length,
    catalogVersion: String(catalog.version ?? ''),
    textFormatVersion: SEMANTIC_TEXT_FORMAT_VERSION,
    descriptionMaxChars: DEFAULT_DESCRIPTION_MAX_CHARS,
    vectorFile: 'index.bin',
    vectorEncoding: 'float32le',
    builtAt: new Date().toISOString(),
    buildDurationMs: ms(buildDurationMs),
    entries,
    vectors,
  })
  saved = true
}

// Verify the actual persisted bytes rather than assuming a successful write is readable.
const verified = !failure && (saved || !layoutChanged)
  ? await loadSemanticIndex(DEFAULT_SEMANTIC_INDEX_PATH)
  : null
if (!verified && !failure) failure = 'Persisted semantic index failed validation'
if (verified && (verified.toolCount !== catalog.tools.length || verified.vectors.length !== catalog.tools.length * E5_DIMENSIONS)) {
  failure = 'Persisted semantic index does not cover the complete catalog'
}
peakRSS = Math.max(peakRSS, rss())

const report = {
  status: failure ? 'failed' : 'ok',
  mode: full ? 'full' : 'incremental',
  offline,
  node: process.version,
  platform: `${process.platform}/${process.arch}`,
  catalog: { path: catalogPath, version: catalog.version, tools: catalog.tools.length },
  model: {
    baseModelId: E5_BASE_MODEL_ID,
    runtimeModelId: provider.modelId,
    revision: provider.modelRevision,
    dtype: provider.dtype,
    dimensions,
    cacheDir: provider.cacheDir,
    cacheBytes: await directorySize(provider.cacheDir),
  },
  index: {
    path: DEFAULT_SEMANTIC_INDEX_PATH,
    vectorPath,
    jsonBytes: await fileSize(DEFAULT_SEMANTIC_INDEX_PATH),
    vectorBytes: await fileSize(vectorPath),
    totalVectors: verified?.toolCount ?? 0,
    saved,
  },
  work: {
    embedded: embeddedCount,
    requestedEmbeddings: pending.length,
    reused: compatible ? catalog.tools.length - pending.length : 0,
    batchSize,
    compatibleExistingIndex: Boolean(compatible),
  },
  timingMs: {
    total: ms(performance.now() - started),
    modelLoad: ms(modelLoadMs),
    embedding: ms(embeddingMs),
  },
  memory: {
    initialRSSBytes: initialRSS,
    peakSampledRSSBytes: peakRSS,
    finalRSSBytes: rss(),
    initialRSSMiB: mib(initialRSS),
    peakSampledRSSMiB: mib(peakRSS),
    finalRSSMiB: mib(rss()),
  },
  error: failure,
  measuredAt: new Date().toISOString(),
}
await mkdir(dirname(reportPath), { recursive: true })
await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8')
console.log(JSON.stringify(report, null, 2))
if (failure) {
  process.exitCode = 1
}

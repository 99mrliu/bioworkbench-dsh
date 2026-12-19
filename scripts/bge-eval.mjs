// BGE-M3 决定性实验：构建 3179×1024 索引（CLS pooling，无 E5 前缀），
// 在同一 DiscoveryEngine 上以 D(纯向量)/E(BM25+向量) 评估，与 e5-small 对比。
// 自包含：不改生产 semantic.ts。索引缓存到 data/embeddings/bge-index.{json,bin}。
process.env.HF_ENDPOINT = process.env.HF_ENDPOINT || 'https://hf-mirror.com'
import { readFileSync, existsSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { Catalog, enrichIndex } from '../lib/registry/catalog.js'
import { DiscoveryEngine } from '../lib/registry/discovery-engine.js'
import { toolEmbeddingText, toolTextHash, saveSemanticIndex, loadSemanticIndex, rankByCosine } from '../lib/registry/semantic.js'

const root = new URL('../', import.meta.url).pathname
const BGE_MODEL = 'Xenova/bge-m3'
const BGE_REV = '4de13258303883538bd53b696b452bf8099f0858'
const BGE_DIM = 1024
const INDEX_PATH = root + 'data/embeddings/bge-index.json'

const index0 = JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8'))
const metadata = JSON.parse(readFileSync(root + 'data/metadata/tools.json', 'utf8'))
const catalog = new Catalog(enrichIndex(index0, metadata))
const tasks = readFileSync(root + 'benchmark/v3/tasks.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l))

const { env, pipeline } = await import('@huggingface/transformers')
env.cacheDir = root + 'data/embeddings/model-cache/'
env.allowRemoteModels = true
env.remoteHost = process.env.HF_ENDPOINT.endsWith('/') ? process.env.HF_ENDPOINT : process.env.HF_ENDPOINT + '/'
const extractor = await pipeline('feature-extraction', BGE_MODEL, { dtype: 'q8', cache_dir: env.cacheDir })

async function embed(texts) {
  const out = await extractor(texts, { pooling: 'cls', normalize: true })
  const d = out.dims, data = out.data, rows = []
  for (let r = 0; r < d[0]; r++) rows.push(Float32Array.from(data.slice(r * d[1], (r + 1) * d[1])))
  out.dispose?.()
  return rows
}

// 1) 构建/加载 BGE 索引（带断点：每 500 条写 partial，崩溃后续跑）
let bgeIndex = await loadSemanticIndex(INDEX_PATH)
if (!bgeIndex || bgeIndex.toolCount !== catalog.all().length) {
  const tools = catalog.all()
  const vectors = new Float32Array(tools.length * BGE_DIM)
  const entries = []
  const t0 = performance.now()
  const batch = 16
  const PART_BIN = root + 'data/embeddings/bge-index.partial.bin'
  const PART_META = root + 'data/embeddings/bge-index.partial.json'
  let startAt = 0
  const { readFileSync: rf, writeFileSync: wf } = await import('node:fs')
  if (existsSync(PART_META) && existsSync(PART_BIN)) {
    try {
      const meta = JSON.parse(rf(PART_META, 'utf8'))
      if (meta.count > 0 && meta.count <= tools.length) {
        const buf = rf(PART_BIN)
        const arr = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4)
        vectors.set(arr.subarray(0, meta.count * BGE_DIM), 0)
        for (let i = 0; i < meta.count; i++) entries.push({ name: tools[i].name, textHash: '' })
        startAt = meta.count
        console.log('[bge] resume from checkpoint', startAt)
      }
    } catch (e) { console.error('[bge] checkpoint ignored', e.message) }
  }
  console.log('[bge] building index for', tools.length, 'tools (from', startAt, ')')
  for (let off = startAt; off < tools.length; off += batch) {
    const slice = tools.slice(off, off + batch)
    const texts = slice.map(t => toolEmbeddingText(t))
    const vecs = await embed(texts)
    for (let i = 0; i < slice.length; i++) {
      if (vecs[i].length !== BGE_DIM) throw new Error('dim mismatch')
      vectors.set(vecs[i], (off + i) * BGE_DIM)
      if (entries[off + i]) entries[off + i].textHash = toolTextHash(texts[i])
      else entries.push({ name: slice[i].name, textHash: toolTextHash(texts[i]) })
    }
    const done = off + slice.length
    if (done % 500 < batch || done === tools.length) {
      wf(PART_BIN, Buffer.from(vectors.buffer, 0, done * BGE_DIM * 4))
      wf(PART_META, JSON.stringify({ count: done }))
    }
    if ((off / batch) % 20 === 0) console.error(`[bge] embedded ${off}/${tools.length} RSS ${(process.memoryUsage().rss / 1048576).toFixed(0)}MiB`)
  }
  bgeIndex = {
    formatVersion: 1, modelId: BGE_MODEL, baseModelId: 'BAAI/bge-m3', modelRevision: BGE_REV, dtype: 'q8',
    dimensions: BGE_DIM, toolCount: entries.length, catalogVersion: String(catalog.version ?? ''),
    textFormatVersion: 2, descriptionMaxChars: 600, vectorFile: 'bge-index.bin', vectorEncoding: 'float32le',
    builtAt: new Date().toISOString(), buildDurationMs: Math.round(performance.now() - t0), entries, vectors,
  }
  await saveSemanticIndex(INDEX_PATH, bgeIndex)
  console.log('[bge] index built+saved in', Math.round(performance.now() - t0), 'ms')
} else {
  console.log('[bge] loaded cached index', bgeIndex.toolCount, 'x', bgeIndex.dimensions)
}

// 2) BGE semantic provider 接入现有引擎（查询向量缓存：D/E 共享，避免重复 embed）
const queryCache = new Map()
async function queryVector(q) {
  if (!queryCache.has(q)) { const [v] = await embed([q]); queryCache.set(q, v) }
  return queryCache.get(q)
}
const bgeProvider = {
  available: () => true,
  search: async (q, l) => rankByCosine(await queryVector(q), bgeIndex, l),
}
const eng = new DiscoveryEngine(catalog, bgeProvider)

function relOf(task) {
  const rel = task.relevance ?? Object.fromEntries((task.relevant_tools ?? []).map(t => [t, 2]))
  return Object.fromEntries(Object.entries(rel).map(([k, v]) => [k.toLowerCase(), v]))
}
function metricsFor(names, task) {
  const rel = relOf(task)
  const relNames = Object.keys(rel)
  const total = relNames.length
  const unsuit = new Set((task.unsuitable_tools ?? []).map(s => s.toLowerCase()))
  const hit = k => relNames.filter(n => names.slice(0, k).includes(n)).length
  const firstRank = names.findIndex(n => rel[n] > 0)
  return {
    total,
    recall10: total ? hit(10) / total : null, // null = 负样本，不计 recall
    mrr: firstRank >= 0 ? 1 / (firstRank + 1) : 0,
    unsuit: names.slice(0, 10).filter(n => unsuit.has(n)).length,
    zero: total > 0 && hit(10) === 0 ? 1 : 0,
  }
}
function agg(rows) {
  const ans = rows.filter(r => r.total > 0)
  const mean = (a, k) => a.length ? +(a.reduce((x, r) => x + (r[k] ?? 0), 0) / a.length).toFixed(3) : 0
  return { n: rows.length, answerable: ans.length, R10_answerable: mean(ans, 'recall10'), R10_all: +(rows.reduce((x, r) => x + (r.recall10 ?? 0), 0) / rows.length).toFixed(3), MRR: mean(rows, 'mrr'), unsuit: mean(rows, 'unsuit'), zeroRecall: mean(ans, 'zero') }
}

async function run(mode, fn) {
  const rows = []
  for (const t of tasks) {
    let names = []
    try { names = (await fn(t)).map(x => x.toLowerCase()) } catch { names = [] }
    rows.push({ split: t.split, lang: t.lang, ...metricsFor(names, t) })
  }
  const sub = s => rows.filter(r => r.split === s)
  const zh = rows.filter(r => r.lang === 'zh' && r.total > 0)
  const en = rows.filter(r => r.lang === 'en' && r.total > 0)
  console.log(`\n### ${mode}`)
  console.log('frozen:', JSON.stringify(agg(sub('frozen'))))
  console.log('dev   :', JSON.stringify(agg(sub('dev'))))
  console.log('ZH R10_answerable:', (zh.reduce((x, r) => x + r.recall10, 0) / zh.length).toFixed(3), ' EN:', (en.reduce((x, r) => x + r.recall10, 0) / en.length).toFixed(3))
}

await run('D-bge-pure-vector', async t => (await bgeProvider.search(t.task, 10)).map(h => h.name))
await run('E-bm25+bge', async t => (await eng.discover(t.task, { limit: 10, channels: { keyword: true, domain: false, semantic: true }, rerank: false })).candidates.map(c => c.tool.name))
console.log('\nDONE')

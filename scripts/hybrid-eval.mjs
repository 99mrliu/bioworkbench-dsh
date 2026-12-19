// 决定性组合实验：BM25 + BGE + e5 双通道语义（RRF 互补）± 重排 ± 领域。
// 目标：frozen 可回答 Recall@10 ≥ 0.75。两个索引均缓存，查询向量跨配置共享。
process.env.HF_ENDPOINT = process.env.HF_ENDPOINT || 'https://hf-mirror.com'
import { readFileSync } from 'node:fs'
import { Catalog, enrichIndex } from '../lib/registry/catalog.js'
import { DiscoveryEngine } from '../lib/registry/discovery-engine.js'
import { loadSemanticIndex, rankByCosine } from '../lib/registry/semantic.js'

const root = new URL('../', import.meta.url).pathname
const index0 = JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8'))
const metadata = JSON.parse(readFileSync(root + 'data/metadata/tools.json', 'utf8'))
const catalog = new Catalog(enrichIndex(index0, metadata))
const tasks = readFileSync(root + 'benchmark/v3/tasks.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l))

// e5 retriever
const { SemanticRetriever } = await import('../lib/registry/semantic.js')
const e5 = new SemanticRetriever()
// BGE extractor + index
const { env, pipeline } = await import('@huggingface/transformers')
env.cacheDir = root + 'data/embeddings/model-cache/'
env.allowRemoteModels = true
env.remoteHost = process.env.HF_ENDPOINT.endsWith('/') ? process.env.HF_ENDPOINT : process.env.HF_ENDPOINT + '/'
const extractor = await pipeline('feature-extraction', 'Xenova/bge-m3', { dtype: 'q8', cache_dir: env.cacheDir })
const bgeIndex = await loadSemanticIndex(root + 'data/embeddings/bge-index.json')
if (!bgeIndex) { console.error('bge-index missing'); process.exit(1) }

const bgeCache = new Map()
async function bgeVec(q) { if (!bgeCache.has(q)) { const out = await extractor([q], { pooling: 'cls', normalize: true }); const v = Float32Array.from(out.data); out.dispose?.(); bgeCache.set(q, v) } return bgeCache.get(q) }

async function bgeSearch(q, l) { return rankByCosine(await bgeVec(q), bgeIndex, l) }
async function e5Search(q, l) { return e5.search(q, { limit: l }) }
// 双通道 RRF 融合
async function dualSearch(q, l) {
  const [a, b] = await Promise.all([bgeSearch(q, 50), e5Search(q, 50)])
  const score = new Map()
  const add = (list) => list.forEach((h, i) => score.set(h.name, (score.get(h.name) ?? 0) + 1 / (60 + i + 1)))
  add(a); add(b)
  return [...score.entries()].map(([name, s]) => ({ name, score: s })).sort((x, y) => y.score - x.score).slice(0, l)
}

const mkProvider = (fn) => ({ available: () => true, search: async (q, l) => fn(q, l) })
function relOf(task) { const rel = task.relevance ?? Object.fromEntries((task.relevant_tools ?? []).map(t => [t, 2])); return Object.fromEntries(Object.entries(rel).map(([k, v]) => [k.toLowerCase(), v])) }
function metricsFor(names, task) {
  const rel = relOf(task); const relNames = Object.keys(rel); const total = relNames.length
  const unsuit = new Set((task.unsuitable_tools ?? []).map(s => s.toLowerCase()))
  const hit = k => relNames.filter(n => names.slice(0, k).includes(n)).length
  const firstRank = names.findIndex(n => rel[n] > 0)
  return { total, recall10: total ? hit(10) / total : null, mrr: firstRank >= 0 ? 1 / (firstRank + 1) : 0, unsuit: names.slice(0, 10).filter(n => unsuit.has(n)).length, zero: total > 0 && hit(10) === 0 ? 1 : 0 }
}
function agg(rows) {
  const ans = rows.filter(r => r.total > 0)
  const mean = (a, k) => a.length ? +(a.reduce((x, r) => x + (r[k] ?? 0), 0) / a.length).toFixed(3) : 0
  return { answerable: ans.length, R10_answerable: mean(ans, 'recall10'), R10_all: +(rows.reduce((x, r) => x + (r.recall10 ?? 0), 0) / rows.length).toFixed(3), MRR: mean(rows, 'mrr'), unsuit: mean(rows, 'unsuit'), zeroRecall: mean(ans, 'zero') }
}
async function run(mode, provider, opts) {
  const eng = new DiscoveryEngine(catalog, provider)
  const rows = []
  for (const t of tasks) {
    let names = []
    try { const r = await eng.discover(t.task, { limit: 10, ...opts }); names = r.candidates.map(c => c.tool.name.toLowerCase()) } catch { names = [] }
    rows.push({ split: t.split, lang: t.lang, ...metricsFor(names, t) })
  }
  const fz = rows.filter(r => r.split === 'frozen')
  const zh = rows.filter(r => r.lang === 'zh' && r.total > 0)
  console.log(`\n### ${mode}`)
  console.log('frozen:', JSON.stringify(agg(fz)))
  console.log('ZH R10_answerable:', (zh.reduce((x, r) => x + r.recall10, 0) / zh.length).toFixed(3))
}

const KW = { keyword: true, domain: false, semantic: true }
const KWDOM = { keyword: true, domain: true, semantic: true }
await run('E-bge（参考）', mkProvider(bgeSearch), { channels: KW, rerank: false })
await run('E-dual(bge+e5)', mkProvider(dualSearch), { channels: KW, rerank: false })
await run('F-dual+重排', mkProvider(dualSearch), { channels: KW, rerank: true })
await run('G-dual+领域+重排+可用性', mkProvider(dualSearch), { channels: KWDOM, rerank: true, includeUnavailable: false })
console.log('\nDONE')

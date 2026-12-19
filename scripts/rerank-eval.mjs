// 两阶段检索实测：E(BM25+BGE) top-50 召回 → cross-encoder(bge-reranker-base) 重排到 top-10。
// 对症"排名 headroom"。frozen 可回答 Recall@10 目标 ≥0.75。
process.env.HF_ENDPOINT = process.env.HF_ENDPOINT || 'https://hf-mirror.com'
import { readFileSync } from 'node:fs'
import { Catalog, enrichIndex } from '../lib/registry/catalog.js'
import { DiscoveryEngine } from '../lib/registry/discovery-engine.js'
import { loadSemanticIndex, rankByCosine, toolEmbeddingText } from '../lib/registry/semantic.js'

const root = new URL('../', import.meta.url).pathname
const index0 = JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8'))
const metadata = JSON.parse(readFileSync(root + 'data/metadata/tools.json', 'utf8'))
const catalog = new Catalog(enrichIndex(index0, metadata))
const byName = new Map(catalog.all().map(t => [t.name, t]))
const tasks = readFileSync(root + 'benchmark/v3/tasks.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l))
const frozen = tasks.filter(t => t.split === 'frozen')

const { env, pipeline } = await import('@huggingface/transformers')
env.cacheDir = root + 'data/embeddings/model-cache/'
env.allowRemoteModels = true
env.remoteHost = process.env.HF_ENDPOINT.endsWith('/') ? process.env.HF_ENDPOINT : process.env.HF_ENDPOINT + '/'

// BGE 召回
const extractor = await pipeline('feature-extraction', 'Xenova/bge-m3', { dtype: 'q8', cache_dir: env.cacheDir })
const bgeIndex = await loadSemanticIndex(root + 'data/embeddings/bge-index.json')
const bgeCache = new Map()
async function bgeSearch(q, l) { if (!bgeCache.has(q)) { const out = await extractor([q], { pooling: 'cls', normalize: true }); bgeCache.set(q, Float32Array.from(out.data)); out.dispose?.() } return rankByCosine(bgeCache.get(q), bgeIndex, l) }
const eng = new DiscoveryEngine(catalog, { available: () => true, search: async (q, l) => bgeSearch(q, l) })

// cross-encoder 重排器
console.log('[rerank] loading bge-reranker-base')
const reranker = await pipeline('text-classification', 'Xenova/bge-reranker-base', { dtype: 'q8', cache_dir: env.cacheDir })
// sanity
const s = await reranker(['find protein structure', 'Retrieve protein crystal structures from RCSB PDB'], { topk: 1 })
console.log('[rerank] sanity', JSON.stringify(s))

function relOf(task) { const rel = task.relevance ?? Object.fromEntries((task.relevant_tools ?? []).map(t => [t, 2])); return Object.fromEntries(Object.entries(rel).map(([k, v]) => [k.toLowerCase(), v])) }
function metricsFor(names, task) {
  const rel = relOf(task); const relNames = Object.keys(rel); const total = relNames.length
  const hit = k => relNames.filter(n => names.slice(0, k).includes(n)).length
  const firstRank = names.findIndex(n => rel[n] > 0)
  return { total, recall10: total ? hit(10) / total : null, mrr: firstRank >= 0 ? 1 / (firstRank + 1) : 0 }
}
const mean = (a, k) => a.length ? +(a.reduce((x, r) => x + (r[k] ?? 0), 0) / a.length).toFixed(3) : 0

const rowsE = [], rowsR = []
for (const task of frozen) {
  const rel = relOf(task)
  let cands = []
  try { const r = await eng.discover(task.task, { limit: 50, channels: { keyword: true, domain: false, semantic: true }, rerank: false }); cands = r.candidates } catch { cands = [] }
  const baseNames = cands.map(c => c.tool.name.toLowerCase())
  // cross-encoder 重排
  let rerankedNames = baseNames
  if (cands.length) {
    const scored = []
    for (const c of cands) {
      const tool = byName.get(c.tool.name)
      const text = toolEmbeddingText(tool).slice(0, 1200)
      try {
        const out = await reranker([task.task, text], { topk: 1 })
        const logit = Array.isArray(out) ? (out[0]?.score ?? 0) : 0
        scored.push({ name: c.tool.name.toLowerCase(), score: logit })
      } catch { scored.push({ name: c.tool.name.toLowerCase(), score: 0 }) }
    }
    scored.sort((a, b) => b.score - a.score)
    rerankedNames = scored.map(s => s.name)
  }
  rowsE.push({ lang: task.lang, ...metricsFor(baseNames, task) })
  rowsR.push({ lang: task.lang, ...metricsFor(rerankedNames, task) })
}
function agg(rows, label) {
  const ans = rows.filter(r => r.total > 0)
  const en = ans.filter(r => r.lang === 'en'), zh = ans.filter(r => r.lang === 'zh')
  console.log(`${label}: R10_answerable=${mean(ans, 'recall10')}  EN=${mean(en, 'recall10')}  ZH=${mean(zh, 'recall10')}  MRR=${mean(ans, 'mrr')}`)
}
console.log('\n=== frozen 可回答任务对比 ===')
agg(rowsE, 'E-bge top10（基线）')
agg(rowsR, 'E-bge top50 → cross-encoder 重排')
console.log('\nDONE')

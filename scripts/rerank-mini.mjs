// 小样本 go/no-go：cross-encoder 打分区分度 sanity + 40 个可回答 frozen 任务 top20 重排效果。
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
const reranker = await pipeline('text-classification', 'Xenova/bge-reranker-base', { dtype: 'q8', cache_dir: env.cacheDir })

console.log('=== 打分区分度 sanity（越相关分数应越高）===')
const q = 'retrieve protein crystal structure from PDB'
for (const [label, doc] of [['强相关', 'Retrieve protein crystal structures from RCSB PDB by accession'], ['弱相关', 'Search PubMed articles about protein structure'], ['无关', '红烧肉怎么做，需要哪些食材']]) {
  const out = await reranker([q, doc])
  console.log(`  ${label}: ${JSON.stringify(out)}`)
}

const extractor = await pipeline('feature-extraction', 'Xenova/bge-m3', { dtype: 'q8', cache_dir: env.cacheDir })
const bgeIndex = await loadSemanticIndex(root + 'data/embeddings/bge-index.json')
const bgeCache = new Map()
async function bgeSearch(q, l) { if (!bgeCache.has(q)) { const out = await extractor([q], { pooling: 'cls', normalize: true }); bgeCache.set(q, Float32Array.from(out.data)); out.dispose?.() } return rankByCosine(bgeCache.get(q), bgeIndex, l) }
const eng = new DiscoveryEngine(catalog, { available: () => true, search: async (qq, l) => bgeSearch(qq, l) })
function relOf(task) { const rel = task.relevance ?? Object.fromEntries((task.relevant_tools ?? []).map(t => [t, 2])); return Object.fromEntries(Object.entries(rel).map(([k, v]) => [k.toLowerCase(), v])) }
const recall10 = (names, task) => { const rel = relOf(task); const n = Object.keys(rel); return n.length ? n.filter(x => names.slice(0, 10).includes(x)).length / n.length : null }
const mean = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3) : 0

const sample = frozen.filter(t => Object.keys(relOf(t)).length > 0).slice(0, 40)
const baseR = [], rrR = []
for (const task of sample) {
  let cands = []
  try { const r = await eng.discover(task.task, { limit: 20, channels: { keyword: true, domain: false, semantic: true }, rerank: false }); cands = r.candidates } catch {}
  const baseNames = cands.map(c => c.tool.name.toLowerCase())
  const scored = []
  for (const c of cands) {
    const tool = byName.get(c.tool.name)
    const text = toolEmbeddingText(tool).slice(0, 1000)
    try { const out = await reranker([task.task, text]); const sc = Array.isArray(out) ? (out[0]?.score ?? 0) : (out?.score ?? 0); scored.push({ name: c.tool.name.toLowerCase(), score: sc }) } catch { scored.push({ name: c.tool.name.toLowerCase(), score: 0 }) }
  }
  scored.sort((a, b) => b.score - a.score)
  baseR.push(recall10(baseNames, task)); rrR.push(recall10(scored.map(s => s.name), task))
}
console.log(`\n=== ${sample.length} 个可回答 frozen 任务 ===`)
console.log('E-bge top10 基线 R10:', mean(baseR))
console.log('top20→cross-encoder 重排 R10:', mean(rrR))
console.log('DONE')

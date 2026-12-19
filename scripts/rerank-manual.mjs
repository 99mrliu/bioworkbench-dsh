// 正确的 cross-encoder 推理：绕过 text-classification pipeline，直接用 AutoTokenizer+AutoModelForSequenceClassification 取 raw logit。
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

const { env, AutoTokenizer, AutoModelForSequenceClassification, pipeline } = await import('@huggingface/transformers')
env.cacheDir = root + 'data/embeddings/model-cache/'
env.allowRemoteModels = true
env.remoteHost = process.env.HF_ENDPOINT.endsWith('/') ? process.env.HF_ENDPOINT : process.env.HF_ENDPOINT + '/'

const MODEL = 'Xenova/bge-reranker-base'
const tokenizer = await AutoTokenizer.from_pretrained(MODEL, { cache_dir: env.cacheDir })
const model = await AutoModelForSequenceClassification.from_pretrained(MODEL, { dtype: 'q8', cache_dir: env.cacheDir })

async function score(query, doc) {
  const inputs = tokenizer(query, { text_pair: doc, padding: true, truncation: true, max_length: 512 })
  const out = await model(inputs)
  const logits = out.logits
  const v = Number(logits.data[0])
  logits.dispose?.()
  return v
}

console.log('=== cross-encoder raw logit 区分度（越相关越高）===')
const q0 = 'retrieve protein crystal structure from PDB'
for (const [label, doc] of [['强相关', 'Retrieve protein crystal structures from RCSB PDB by accession'], ['弱相关', 'Search PubMed articles about protein structure'], ['无关', '红烧肉怎么做，需要哪些食材']]) {
  console.log(`  ${label}: logit=${(await score(q0, doc)).toFixed(3)}`)
}

// 小样本重排
const extractor = await pipeline('feature-extraction', 'Xenova/bge-m3', { dtype: 'q8', cache_dir: env.cacheDir })
const bgeIndex = await loadSemanticIndex(root + 'data/embeddings/bge-index.json')
const bgeCache = new Map()
async function bgeSearch(q, l) { if (!bgeCache.has(q)) { const out = await extractor([q], { pooling: 'cls', normalize: true }); bgeCache.set(q, Float32Array.from(out.data)); out.dispose?.() } return rankByCosine(bgeCache.get(q), bgeIndex, l) }
const eng = new DiscoveryEngine(catalog, { available: () => true, search: async (qq, l) => bgeSearch(qq, l) })
function relOf(task) { const rel = task.relevance ?? Object.fromEntries((task.relevant_tools ?? []).map(t => [t, 2])); return Object.fromEntries(Object.entries(rel).map(([k, v]) => [k.toLowerCase(), v])) }
const recall10 = (names, task) => { const rel = relOf(task); const n = Object.keys(rel); return n.length ? n.filter(x => names.slice(0, 10).includes(x)).length / n.length : null }
const mean = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3) : 0

const sample = frozen.filter(t => Object.keys(relOf(t)).length > 0)
const baseR = [], rrR = []
for (const task of sample) {
  let cands = []
  try { const r = await eng.discover(task.task, { limit: 50, channels: { keyword: true, domain: false, semantic: true }, rerank: false }); cands = r.candidates } catch {}
  const baseNames = cands.map(c => c.tool.name.toLowerCase())
  const scored = []
  for (const c of cands) {
    const tool = byName.get(c.tool.name)
    const text = toolEmbeddingText(tool).slice(0, 900)
    try { scored.push({ name: c.tool.name.toLowerCase(), score: await score(task.task, text) }) } catch { scored.push({ name: c.tool.name.toLowerCase(), score: -999 }) }
  }
  scored.sort((a, b) => b.score - a.score)
  baseR.push({ lang: task.lang, r: recall10(baseNames, task) }); rrR.push({ lang: task.lang, r: recall10(scored.map(s => s.name), task) })
  if ((baseR.length % 25) === 0) console.error(`[rerank] ${baseR.length}/${sample.length}`)
}
const m = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3) : 0
const grp = (rows) => ({ all: m(rows.map(x => x.r)), EN: m(rows.filter(x => x.lang === 'en').map(x => x.r)), ZH: m(rows.filter(x => x.lang === 'zh').map(x => x.r)) })
console.log(`\n=== 全量 ${sample.length} 个可回答 frozen 任务 ===`)
console.log('E-bge top10 基线:', JSON.stringify(grp(baseR)))
console.log('top30→cross-encoder 重排:', JSON.stringify(grp(rrR)))
console.log('DONE')

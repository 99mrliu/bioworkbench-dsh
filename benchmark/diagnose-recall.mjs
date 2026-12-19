// 诊断：frozen 集上 E 模式深候选（top50）召回分析。区分“排名不足”与“真召回缺失”。
import { readFileSync } from 'node:fs'
import { Catalog, enrichIndex } from '../lib/registry/catalog.js'
import { DiscoveryEngine } from '../lib/registry/discovery-engine.js'

const root = new URL('../', import.meta.url).pathname
const index = JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8'))
let metadata = null
try { metadata = JSON.parse(readFileSync(root + 'data/metadata/tools.json', 'utf8')) } catch {}
const catalog = new Catalog(enrichIndex(index, metadata))
const tasks = readFileSync(root + 'benchmark/v3/tasks.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l))
const frozen = tasks.filter(t => t.split === 'frozen')

let retriever = null
try {
  const { SemanticRetriever } = await import('../lib/registry/semantic.js')
  retriever = new SemanticRetriever()
} catch (e) { console.error('semantic unavailable', e.message) }

const eng = new DiscoveryEngine(catalog, retriever ? { available: () => true, search: async (q, l) => retriever.search(q, { limit: l }).then(h => h.map(x => ({ name: x.name, score: x.score }))) } : null)

function relOf(task) {
  const rel = task.relevance ?? Object.fromEntries((task.relevant_tools ?? []).map(t => [t, 2]))
  return Object.fromEntries(Object.entries(rel).map(([k, v]) => [k.toLowerCase(), v]))
}

let agg = { r10: [], r20: [], r50: [], rankHeadroom: 0, recallMiss: 0, answerable: 0 }
const missExamples = []
const rankExamples = []

for (const task of frozen) {
  const rel = relOf(task)
  const total = Object.keys(rel).length
  if (total === 0) continue // 负样本：不计 recall（标准 IR 口径）
  agg.answerable++
  let candidates = []
  try {
    const res = await eng.discover(task.task, { limit: 50, channels: { keyword: true, domain: false, semantic: true }, rerank: false })
    candidates = res.candidates.map(c => c.tool.name.toLowerCase())
  } catch { candidates = [] }
  const at = (k) => Object.keys(rel).filter(n => candidates.slice(0, k).includes(n)).length
  const h10 = at(10), h20 = at(20), h50 = at(50)
  agg.r10.push(h10 / total); agg.r20.push(h20 / total); agg.r50.push(h50 / total)
  const missed = Object.keys(rel).filter(n => !candidates.slice(0, 10).includes(n))
  for (const n of missed) {
    const idx = candidates.indexOf(n)
    if (idx >= 10) { agg.rankHeadroom++; if (rankExamples.length < 12) rankExamples.push({ id: task.id, tool: n, rank: idx + 1, q: task.task.slice(0, 60) }) }
    else { agg.recallMiss++; if (missExamples.length < 12) missExamples.push({ id: task.id, tool: n, q: task.task.slice(0, 60), lang: task.lang }) }
  }
}

const mean = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3) : 0
console.log(JSON.stringify({
  answerableFrozen: agg.answerable,
  recall10_answerable: mean(agg.r10),
  recall20_answerable: mean(agg.r20),
  recall50_answerable: mean(agg.r50),
  totalMissedFromTop10: agg.rankHeadroom + agg.recallMiss,
  rankHeadroom_inTop50butNotTop10: agg.rankHeadroom,
  trueRecallMiss_notInTop50: agg.recallMiss,
}, null, 2))
console.log('\n=== RANK headroom examples (relevant in top50, ranked 11-50) ===')
for (const e of rankExamples) console.log(`  #${e.rank} ${e.tool}  | ${e.q}`)
console.log('\n=== TRUE recall-miss examples (relevant NOT in top50) ===')
for (const e of missExamples) console.log(`  [${e.lang}] ${e.tool}  | ${e.q}`)

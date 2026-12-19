// dev-only 融合调参：扫描 RRF k / 通道权重 / 单通道强命中奖励，仅在开发集上评估（不碰 frozen）。
// 口径：recall@10 仅在"有相关工具"的可回答任务上计算（标准 IR，负样本不计入 recall）。
import { readFileSync } from 'node:fs'
import { Catalog, enrichIndex } from '../lib/registry/catalog.js'
import { DiscoveryEngine } from '../lib/registry/discovery-engine.js'

const root = new URL('../', import.meta.url).pathname
const index = JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8'))
let metadata = null
try { metadata = JSON.parse(readFileSync(root + 'data/metadata/tools.json', 'utf8')) } catch {}
const catalog = new Catalog(enrichIndex(index, metadata))
const tasks = readFileSync(root + 'benchmark/v3/tasks.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l))
const dev = tasks.filter(t => t.split === 'dev')

let retriever = null
try { const { SemanticRetriever } = await import('../lib/registry/semantic.js'); retriever = new SemanticRetriever() } catch (e) { console.error('semantic off', e.message) }
const eng = new DiscoveryEngine(catalog, retriever ? { available: () => true, search: async (q, l) => retriever.search(q, { limit: l }).then(h => h.map(x => ({ name: x.name, score: x.score }))) } : null)

function relOf(task) {
  const rel = task.relevance ?? Object.fromEntries((task.relevant_tools ?? []).map(t => [t, 2]))
  return Object.fromEntries(Object.entries(rel).map(([k, v]) => [k.toLowerCase(), v]))
}
const answerable = dev.filter(t => Object.keys(relOf(t)).length > 0)

// 预取每任务通道结果（fusion 无关）：但为简单可靠，逐 config 调 discover，模型仅加载一次。
const configs = []
configs.push({ label: 'baseline k60 b0', fusion: { k: 60, bestChannelBonus: 0 } })
for (const k of [20, 40]) configs.push({ label: `k${k}`, fusion: { k, bestChannelBonus: 0 } })
for (const b of [0.5, 1.0, 2.0, 3.0]) configs.push({ label: `k60 bonus${b}`, fusion: { k: 60, bestChannelBonus: b } })
for (const b of [1.0, 2.0]) configs.push({ label: `k40 bonus${b}`, fusion: { k: 40, bestChannelBonus: b } })
configs.push({ label: 'sem1.3', fusion: { k: 60, semanticWeight: 1.3, bestChannelBonus: 0 } })
configs.push({ label: 'sem0.7', fusion: { k: 60, semanticWeight: 0.7, bestChannelBonus: 0 } })
configs.push({ label: 'k40 bonus2 sem1.2', fusion: { k: 40, bestChannelBonus: 2, semanticWeight: 1.2 } })

const results = []
for (const cfg of configs) {
  let sum = 0
  for (const task of answerable) {
    const rel = relOf(task)
    const total = Object.keys(rel).length
    let names = []
    try {
      const res = await eng.discover(task.task, { limit: 10, channels: { keyword: true, domain: false, semantic: true }, rerank: false, fusion: cfg.fusion })
      names = res.candidates.map(c => c.tool.name.toLowerCase())
    } catch { names = [] }
    const hit = Object.keys(rel).filter(n => names.includes(n)).length
    sum += hit / total
  }
  const r10 = +(sum / answerable.length).toFixed(3)
  results.push({ label: cfg.label, devAnswerableRecall10: r10 })
  console.log(`${cfg.label.padEnd(24)} devAnswerable R10 = ${r10}`)
}
results.sort((a, b) => b.devAnswerableRecall10 - a.devAnswerableRecall10)
console.log('\n=== TOP ===')
console.log(JSON.stringify(results.slice(0, 5), null, 2))

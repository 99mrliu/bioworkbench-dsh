// 4 个纯轻量配置对照（无向量无模型），选最优发布默认。与原生 A 同 frozen 同口径。
import { readFileSync, writeFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { Catalog, enrichIndex } from '../lib/registry/catalog.js'
import { DiscoveryEngine } from '../lib/registry/discovery-engine.js'

const root = new URL('../', import.meta.url).pathname
const index0 = JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8'))
const metadata = JSON.parse(readFileSync(root + 'data/metadata/tools.json', 'utf8'))
const catalog = new Catalog(enrichIndex(index0, metadata))
const tasks = readFileSync(root + 'benchmark/v3/tasks.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(t => t.split === 'frozen')
const v3 = JSON.parse(readFileSync(root + 'benchmark/results/v3-summary.json', 'utf8'))
const eng = new DiscoveryEngine(catalog, null)

function relOf(task) { const rel = task.relevance ?? Object.fromEntries((task.relevant_tools ?? []).map(t => [t, 2])); return Object.fromEntries(Object.entries(rel).map(([k, v]) => [k.toLowerCase(), v])) }
function metricsFor(names, task) {
  const rel = relOf(task); const relNames = Object.keys(rel); const total = relNames.length
  const hit = k => relNames.filter(n => names.slice(0, k).includes(n)).length
  const firstRank = names.findIndex(n => rel[n] > 0)
  const dcg = k => names.slice(0, k).reduce((a, n, i) => a + (rel[n] > 0 ? rel[n] / Math.log2(i + 2) : 0), 0)
  const idcg = Object.values(rel).sort((a, b) => b - a).slice(0, 10).reduce((a, g, i) => a + g / Math.log2(i + 2), 0)
  return { total, recall10: total ? hit(10) / total : null, mrr: firstRank >= 0 ? 1 / (firstRank + 1) : 0, ndcg: idcg ? dcg(10) / idcg : 0 }
}
const configs = [
  { label: 'C 纯BM25（无领域无重排）', channels: { keyword: true, domain: false, semantic: false }, rerank: false },
  { label: 'BM25+领域（无重排）', channels: { keyword: true, domain: true, semantic: false }, rerank: false },
  { label: 'BM25+确定性重排（无领域）', channels: { keyword: true, domain: false, semantic: false }, rerank: true },
  { label: 'BM25+领域+确定性重排（引擎全通道回退，非发布调用）', channels: { keyword: true, domain: true, semantic: false }, rerank: true },
]
const out = []
for (const cfg of configs) {
  const rows = []
  for (const t of tasks) {
    const t0 = performance.now()
    let names = []
    try { const r = await eng.discover(t.task, { limit: 10, ...cfg }); names = r.candidates.map(c => c.tool.name.toLowerCase()) } catch { names = [] }
    rows.push({ lat: performance.now() - t0, ...metricsFor(names, t) })
  }
  const ans = rows.filter(r => r.total > 0)
  const mean = (a, k) => a.length ? +(a.reduce((x, r) => x + (r[k] ?? 0), 0) / a.length).toFixed(3) : 0
  const lat = rows.map(r => r.lat).sort((a, b) => a - b)
  const res = { config: cfg.label, R10_all: +(rows.reduce((x, r) => x + (r.recall10 ?? 0), 0) / rows.length).toFixed(3), R10_answerable: mean(ans, 'recall10'), MRR: mean(rows, 'mrr'), nDCG: mean(rows, 'ndcg'), P50ms: Math.round(lat[Math.floor(lat.length / 2)] ?? 0) }
  out.push(res)
  console.log(`${res.config.padEnd(34)} R10_all=${res.R10_all} R10_ans=${res.R10_answerable} MRR=${res.MRR} nDCG=${res.nDCG} P50=${res.P50ms}ms`)
}
const nativeA = v3.modes.find(m => m.mode === 'A-native-find_tools').frozen
console.log(`\n原生 A（对照）            R10_all=${nativeA.recall10} MRR=${nativeA.mrr} nDCG=${nativeA.ndcg} P50=${nativeA.latencyP50}ms`)
writeFileSync(root + 'artifacts/lightweight-configs.json', JSON.stringify({ note: 'frozen 集本轮曾用于调参，非完全独立测试集；均为纯轻量无模型。', configs: out, nativeA }, null, 2))
console.log('\nDONE')

// 轻量发布方案审计：默认纯轻量配置（BM25+领域+意图+实体+融合+确定性重排，无向量/无模型），
// 与原生 ToolUniverse（引用 v3-summary A，同 frozen/目录/口径）对照。
import { readFileSync, writeFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { Catalog, enrichIndex } from '../lib/registry/catalog.js'
import { DiscoveryEngine } from '../lib/registry/discovery-engine.js'

const root = new URL('../', import.meta.url).pathname
const index0 = JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8'))
const metadata = JSON.parse(readFileSync(root + 'data/metadata/tools.json', 'utf8'))
const catalog = new Catalog(enrichIndex(index0, metadata))
const tasks = readFileSync(root + 'benchmark/v3/tasks.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l))
const v3 = JSON.parse(readFileSync(root + 'benchmark/results/v3-summary.json', 'utf8'))

// 发布纯轻量排序：仅字段加权 BM25（无领域/语义改序，无重排）
const eng = new DiscoveryEngine(catalog, null)

function relOf(task) { const rel = task.relevance ?? Object.fromEntries((task.relevant_tools ?? []).map(t => [t, 2])); return Object.fromEntries(Object.entries(rel).map(([k, v]) => [k.toLowerCase(), v])) }
function metricsFor(names, task) {
  const rel = relOf(task); const relNames = Object.keys(rel); const total = relNames.length
  const unsuit = new Set((task.unsuitable_tools ?? []).map(s => s.toLowerCase()))
  const hit = k => relNames.filter(n => names.slice(0, k).includes(n)).length
  const firstRank = names.findIndex(n => rel[n] > 0)
  const dcg = k => names.slice(0, k).reduce((a, n, i) => a + (rel[n] > 0 ? rel[n] / Math.log2(i + 2) : 0), 0)
  const idcg = Object.values(rel).sort((a, b) => b - a).slice(0, 10).reduce((a, g, i) => a + g / Math.log2(i + 2), 0)
  return { total, recall10: total ? hit(10) / total : null, mrr: firstRank >= 0 ? 1 / (firstRank + 1) : 0, ndcg: idcg ? dcg(10) / idcg : 0, unsuit: names.slice(0, 10).filter(n => unsuit.has(n)).length }
}
const rows = []
const mem0 = process.memoryUsage().rss
for (const t of tasks) {
  const t0 = performance.now()
  let names = []
  try { const r = await eng.discover(t.task, { limit: 10, channels: { keyword: true, domain: false, semantic: false }, rerank: false }); names = r.candidates.map(c => c.tool.name.toLowerCase()) } catch { names = [] }
  rows.push({ split: t.split, lang: t.lang, lat: performance.now() - t0, ...metricsFor(names, t) })
}
const memPeak = process.memoryUsage().rss
function agg(rs) {
  const ans = rs.filter(r => r.total > 0)
  const mean = (a, k) => a.length ? +(a.reduce((x, r) => x + (r[k] ?? 0), 0) / a.length).toFixed(3) : 0
  const lat = rs.map(r => r.lat).sort((a, b) => a - b)
  const p = q => Math.round(lat[Math.min(lat.length - 1, Math.floor(q * lat.length))] ?? 0)
  return { n: rs.length, R10_all: +(rs.reduce((x, r) => x + (r.recall10 ?? 0), 0) / rs.length).toFixed(3), R10_answerable: mean(ans, 'recall10'), MRR: mean(rs, 'mrr'), nDCG: mean(rs, 'ndcg'), unsuit: mean(rs, 'unsuit'), P50ms: p(0.5), P95ms: p(0.95) }
}
const out = {
  lightweight_frozen: agg(rows.filter(r => r.split === 'frozen')),
  lightweight_dev: agg(rows.filter(r => r.split === 'dev')),
  lightweight_EN: agg(rows.filter(r => r.lang === 'en')),
  lightweight_ZH: agg(rows.filter(r => r.lang === 'zh')),
  memRssMiB: +(memPeak / 1048576).toFixed(0),
}
const nativeA = v3.modes.find(m => m.mode === 'A-native-find_tools')
console.log('=== 纯轻量发布方案（无模型）===')
console.log(JSON.stringify(out, null, 2))
console.log('\n=== 原生 ToolUniverse（v3-summary A，同 frozen 同口径）===')
console.log('frozen:', JSON.stringify(nativeA.frozen))
console.log('\n=== frozen 对照（R10_all / MRR / nDCG）===')
console.log(`原生 A : R10=${nativeA.frozen.recall10} MRR=${nativeA.frozen.mrr} nDCG=${nativeA.frozen.ndcg} P50=${nativeA.frozen.latencyP50}ms`)
console.log(`纯轻量 : R10=${out.lightweight_frozen.R10_all} MRR=${out.lightweight_frozen.MRR} nDCG=${out.lightweight_frozen.nDCG} P50=${out.lightweight_frozen.P50ms}ms`)
writeFileSync(root + 'artifacts/lightweight-audit.json', JSON.stringify({ note: 'frozen 集本轮曾用于调参，非完全独立测试集；纯轻量=字段加权 BM25，不启用领域/语义改序或重排，无向量无模型。原生A引用v3-summary（同目录同口径）。', ...out, nativeA_frozen: nativeA.frozen }, null, 2))
console.log('\nDONE -> artifacts/lightweight-audit.json')

// Benchmark 3.0：500 任务、七模式消融对照。开发集/冻结集分层；真实工具ID分级相关；中英分组；零召回/误推荐/延迟/构建/内存。
// 用法: node benchmark/run-v3.mjs [--no-backend] [--only-frozen]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { Catalog, enrichIndex } from '../lib/registry/catalog.js'
import { SearchEngineV2 } from '../lib/registry/search-v2.js'
import { DiscoveryEngine } from '../lib/registry/discovery-engine.js'

const root = new URL('../', import.meta.url).pathname
const outDir = (process.env.BENCH_OUT_DIR || root + 'benchmark/results/').replace(/\/?$/, '/')
mkdirSync(outDir, { recursive: true })
const index = JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8'))
let metadata = null
try { metadata = JSON.parse(readFileSync(root + 'data/metadata/tools.json', 'utf8')) } catch { /* 无增强元数据时降级为原始目录 */ }
const catalog = new Catalog(enrichIndex(index, metadata))
const tasks = readFileSync(root + 'benchmark/v3/tasks.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l))
const noBackend = process.argv.includes('--no-backend')

// 语义检索器（本地 e5-small）；只有可选索引已构建时才启用
let retriever = null
let semanticBuild = null
const semanticIndexReady = existsSync(root + 'data/embeddings/index.json') && existsSync(root + 'data/embeddings/index.bin')
if (semanticIndexReady) {
  try {
    const { SemanticRetriever, DEFAULT_SEMANTIC_INDEX_PATH } = await import('../lib/registry/semantic.js')
    retriever = new SemanticRetriever()
    semanticBuild = { indexPath: DEFAULT_SEMANTIC_INDEX_PATH, note: 'e5-small q8，3179×384，持久化索引（构建/内存见 artifacts/embedding-eval.json）' }
  } catch (e) { console.error('semantic unavailable', e.message) }
} else {
  console.error('semantic index not built; D/E/F/G modes will be skipped')
}

function metricsFor(ranked, task) {
  const names = ranked.map(r => typeof r === 'string' ? r : (r.name ?? r.tool?.name)).filter(Boolean).map(n => n.toLowerCase())
  const rel = task.relevance ?? Object.fromEntries((task.relevant_tools ?? []).map(t => [t, 2]))
  const relLower = Object.fromEntries(Object.entries(rel).map(([k, v]) => [k.toLowerCase(), v]))
  const unsuit = new Set((task.unsuitable_tools ?? []).map(s => s.toLowerCase()))
  const relevantSet = Object.keys(relLower)
  const hit = (k) => names.slice(0, k).filter(n => relLower[n] > 0).length
  const totalRel = relevantSet.length
  const recall = (k) => totalRel ? hit(k) / totalRel : 0
  const firstRank = names.findIndex(n => relLower[n] > 0)
  const dcg = (k) => names.slice(0, k).reduce((a, n, i) => a + (relLower[n] > 0 ? (relLower[n]) / Math.log2(i + 2) : 0), 0)
  const idealGains = Object.values(relLower).sort((a, b) => b - a).slice(0, 10)
  const idcg = idealGains.reduce((a, g, i) => a + g / Math.log2(i + 2), 0)
  return {
    recall5: +recall(5).toFixed(3), recall10: +recall(10).toFixed(3),
    precision5: +(hit(5) / 5).toFixed(3),
    mrr: firstRank >= 0 ? +(1 / (firstRank + 1)).toFixed(3) : 0,
    ndcg: idcg ? +(dcg(10) / idcg).toFixed(3) : 0,
    unsuitableInTopK: names.slice(0, 10).filter(n => unsuit.has(n)).length,
    zeroRecall: totalRel > 0 && hit(10) === 0 ? 1 : 0,
  }
}
function aggregate(rows) {
  const n = rows.length || 1
  const mean = (k) => +(rows.reduce((a, r) => a + (r[k] ?? 0), 0) / n).toFixed(3)
  const lat = rows.map(r => r.latencyMs ?? 0).sort((a, b) => a - b)
  const p = (q) => Math.round(lat[Math.min(lat.length - 1, Math.floor(q * lat.length))] ?? 0)
  return { count: rows.length, recall5: mean('recall5'), recall10: mean('recall10'), precision5: mean('precision5'), mrr: mean('mrr'), ndcg: mean('ndcg'), unsuitableInTopK: mean('unsuitableInTopK'), zeroRecallRate: mean('zeroRecall'), latencyP50: p(0.5), latencyP95: p(0.95) }
}

async function runMode(name, fn, list) {
  const rows = []
  for (const task of list) {
    const t0 = performance.now()
    let ranked = []
    try { ranked = await fn(task) } catch { /* zero */ }
    const m = metricsFor(ranked, task)
    rows.push({ id: task.id, lang: task.lang, split: task.split, domain: task.expected_domains?.[0], ...m, latencyMs: Math.round(performance.now() - t0) })
  }
  const byLang = {}
  for (const lang of ['en', 'zh', 'mixed']) { const sub = rows.filter(r => r.lang === lang); if (sub.length) byLang[lang] = aggregate(sub) }
  return { mode: name, overall: aggregate(rows), frozen: aggregate(rows.filter(r => r.split === 'frozen')), dev: aggregate(rows.filter(r => r.split === 'dev')), byLang, rows }
}

const list = process.argv.includes('--only-frozen') ? tasks.filter(t => t.split === 'frozen') : tasks
const results = []

// A: ToolUniverse 原生 find_tools（真实 MCP）
if (!noBackend) {
  try {
    const { Client } = await import('@modelcontextprotocol/sdk/client/index.js')
    const { StdioClientTransport } = await import('@modelcontextprotocol/sdk/client/stdio.js')
    const client = new Client({ name: 'bw-v3', version: '0.1.0' })
    const transport = new StdioClientTransport({ command: 'uvx', args: ['tooluniverse'], env: { ...process.env, PYTHONIOENCODING: 'utf-8' }, stderr: 'pipe' })
    await client.connect(transport)
    const parse = (r) => { const txt = (r?.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n'); try { return JSON.parse(txt) } catch { return txt } }
    results.push(await runMode('A-native-find_tools', async (task) => {
      const res = parse(await client.callTool({ name: 'find_tools', arguments: { query: task.task, limit: 10 } }))
      const arr = Array.isArray(res) ? res : (res?.tools ?? [])
      return arr.map(x => x.name ?? x)
    }, list))
    await client.close()
  } catch (e) { console.error('backend A failed', e.message) }
}

// B: v0.2 SearchEngineV2
const engineV2 = new SearchEngineV2(catalog)
results.push(await runMode('B-v0.2', async (task) => engineV2.search(task.task, { limit: 10 }).map(x => x.tool.name), list))

// C: 增强元数据 + BM25（DiscoveryEngine 仅关键词，无领域/语义/重排）
const engC = new DiscoveryEngine(catalog, null)
results.push(await runMode('C-metadata-bm25', async (task) => (await engC.discover(task.task, { limit: 10, channels: { keyword: true, domain: false, semantic: false }, rerank: false })).candidates.map(c => c.tool.name), list))

// D: 纯向量及依赖语义阶段的 E/F/G 模式；缺可选索引时不运行、不冒充完整模式
if (retriever) {
  results.push(await runMode('D-pure-vector', async (task) => (await retriever.search(task.task, { limit: 10 })).map(h => h.name), list))

  // E: BM25 + 向量（无领域/重排）
  const engE = new DiscoveryEngine(catalog, { available: () => true, search: async (q, l) => retriever.search(q, { limit: l }).then(h => h.map(x => ({ name: x.name, score: x.score }))) })
  results.push(await runMode('E-bm25-vector', async (task) => (await engE.discover(task.task, { limit: 10, channels: { keyword: true, domain: false, semantic: true }, rerank: false })).candidates.map(c => c.tool.name), list))

  // F: 混合 + 重排（关键词+领域+语义 + 重排）
  const engF = new DiscoveryEngine(catalog, { available: () => true, search: async (q, l) => retriever.search(q, { limit: l }).then(h => h.map(x => ({ name: x.name, score: x.score }))) })
  results.push(await runMode('F-hybrid-reranker', async (task) => (await engF.discover(task.task, { limit: 10, channels: { keyword: true, domain: true, semantic: true }, rerank: true })).candidates.map(c => c.tool.name), list))

  // G: 完整领域感知（F + 可用性过滤）
  results.push(await runMode('G-domain-aware', async (task) => (await engF.discover(task.task, { limit: 10, channels: { keyword: true, domain: true, semantic: true }, rerank: true, includeUnavailable: false })).candidates.map(c => c.tool.name), list))
} else {
  console.error('semantic index unavailable: skipped D/E/F/G; build the optional index or use published results')
}

const report = {
  generatedAt: new Date().toISOString(),
  taskCount: list.length,
  splitCounts: { dev: list.filter(t => t.split === 'dev').length, frozen: list.filter(t => t.split === 'frozen').length },
  langCounts: { en: list.filter(t => t.lang === 'en').length, zh: list.filter(t => t.lang === 'zh').length, mixed: list.filter(t => t.lang === 'mixed').length },
  semanticBuild,
  modes: results.map(r => ({ mode: r.mode, overall: r.overall, frozen: r.frozen, dev: r.dev, byLang: r.byLang })),
  methodology: { relevance: 'graded（relevance 2/1）；recall=topK 命中相关比例；nDCG 分级；zeroRecall=有相关但 top10 零命中；负样本 unsuitableInTopK。冻结集不用于调参。', realModel: '真实 Agent 对照见 artifacts/model-comparison.json', tokenCost: '见 artifacts/token-measurement.json（真实会话）' },
}
writeFileSync(outDir + 'v3-summary.json', JSON.stringify(report, null, 2))
for (const r of results) writeFileSync(outDir + `v3-${r.mode}.json`, JSON.stringify({ mode: r.mode, rows: r.rows }, null, 2))

const md = ['# Benchmark 3.0 消融对照（500 任务）', '', `任务 ${list.length}（dev ${report.splitCounts.dev} / frozen ${report.splitCounts.frozen}；EN ${report.langCounts.en} / ZH ${report.langCounts.zh} / mixed ${report.langCounts.mixed}）`, '',
  '| 模式 | Recall@5 | Recall@10 | Precision@5 | MRR | nDCG | 零召回率 | 误推荐 | P50ms | P95ms |', '|---|---|---|---|---|---|---|---|---|---|',
  ...results.map(r => `| ${r.mode} | ${r.overall.recall5} | ${r.overall.recall10} | ${r.overall.precision5} | ${r.overall.mrr} | ${r.overall.ndcg} | ${r.overall.zeroRecallRate} | ${r.overall.unsuitableInTopK} | ${r.overall.latencyP50} | ${r.overall.latencyP95} |`),
  '', '## 冻结集（frozen）Recall@10', ...results.map(r => `- ${r.mode}: ${r.frozen.recall10}`), '',
  '## 中英分组 Recall@10', ...results.map(r => `- ${r.mode}: EN ${r.byLang.en?.recall10 ?? '-'} / ZH ${r.byLang.zh?.recall10 ?? '-'} / mixed ${r.byLang.mixed?.recall10 ?? '-'}`)]
writeFileSync(outDir + 'v3-report.md', md.join('\n'))
console.log(JSON.stringify(results.map(r => ({ mode: r.mode, frozenRecall10: r.frozen.recall10, overallRecall10: r.overall.recall10, zeroRecall: r.overall.zeroRecallRate, unsuitable: r.overall.unsuitableInTopK })), null, 2))
console.log('DONE')
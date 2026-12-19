// Benchmark 2.0：v0.1 关键词 / ToolUniverse 原生 find_tools / v0.2 混合检索 三引擎对照。
// 真实工具 ID 判定（acceptable/unsuitable 精确名），开发集/保留集分开报告。真实 MCP 调用（B）。
// 用法: node benchmark/run-v2.mjs [--no-backend]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { Catalog } from '../lib/registry/catalog.js'
import { SearchEngineV2 } from '../lib/registry/search-v2.js'
import { discover } from '../lib/router/discovery.js'
import { detectIntent } from '../lib/registry/intent.js'

const root = new URL('../', import.meta.url).pathname
const outDir = root + 'benchmark/results/'
mkdirSync(outDir, { recursive: true })
const index = JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8'))
const catalog = new Catalog(index)
const engine = new SearchEngineV2(catalog)
const noBackend = process.argv.includes('--no-backend')
const tasks = readFileSync(root + 'benchmark/tasks-v2.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l))

const rankMetrics = (ranked, task) => {
  const names = ranked.map(r => typeof r === 'string' ? r : r.name)
  const accept = new Set((task.acceptable_tools ?? []).map(s => s.toLowerCase()))
  const unsuit = new Set((task.unsuitable_tools ?? []).map(s => s.toLowerCase()))
  const lower = names.map(n => n.toLowerCase())
  const hit = (k) => lower.slice(0, k).filter(n => accept.has(n)).length
  const unsuitCount = (k) => lower.slice(0, k).filter(n => unsuit.has(n)).length
  const firstRank = lower.findIndex(n => accept.has(n))
  const recall = (k) => (accept.size ? (lower.slice(0, k).filter(n => accept.has(n)).length / accept.size) : (lower.slice(0, k).length > 0 ? 0 : 0))
  // 对无匹配任务：acceptable 为空 → recall 定义为 topK 是否有合理（非 unsuitable）结果
  const precisionAt5 = accept.size ? hit(5) / 5 : (lower.slice(0, 5).filter(n => !unsuit.has(n)).length / 5)
  const dcg = (k) => lower.slice(0, k).reduce((a, n, i) => a + (accept.has(n) ? 1 / Math.log2(i + 2) : 0), 0)
  const ideal = Math.min(accept.size, 10)
  const idcg = Array.from({ length: ideal }).reduce((a, _, i) => a + 1 / Math.log2(i + 2), 0)
  return {
    recall5: +recall(5).toFixed(3), recall10: +recall(10).toFixed(3),
    precision5: +precisionAt5.toFixed(3),
    mrr: firstRank >= 0 ? +(1 / (firstRank + 1)).toFixed(3) : 0,
    ndcg: idcg ? +(dcg(10) / idcg).toFixed(3) : 0,
    unsuitableInTopK: unsuitCount(10),
    unavailableInTopK: 0,
  }
}

function aggregate(rows) {
  const n = rows.length || 1
  const mean = (k) => +(rows.reduce((a, r) => a + r[k], 0) / n).toFixed(3)
  return { count: rows.length, recall5: mean('recall5'), recall10: mean('recall10'), precision5: mean('precision5'), mrr: mean('mrr'), ndcg: mean('ndcg'), unsuitableInTopK: mean('unsuitableInTopK'), latencyMs: mean('latencyMs') }
}

async function runEngine(name, fn, list) {
  const rows = []
  for (const task of list) {
    const t0 = Date.now()
    let ranked = []
    let routed = []
    try {
      const out = await fn(task)
      ranked = out.names; routed = out.domains ?? []
    } catch { /* scored as zero */ }
    const m = rankMetrics(ranked, task)
    rows.push({ id: task.id, split: task.split, domain: task.expected_domains?.[0], intent: task.intent, intentHit: detectIntent(task.task) === task.intent, domainHit: (task.expected_domains ?? []).some(d => routed.includes(d)), ...m, latencyMs: Date.now() - t0 })
  }
  const all = aggregate(rows)
  const bySplit = {}
  for (const split of ['dev', 'holdout']) {
    const sub = rows.filter(r => r.split === split)
    if (sub.length) bySplit[split] = aggregate(sub)
  }
  const intentAcc = +(rows.filter(r => r.intentHit).length / (rows.length || 1)).toFixed(3)
  const domainAcc = +(rows.filter(r => r.domainHit).length / (rows.length || 1)).toFixed(3)
  return { engine: name, overall: all, bySplit, intentAccuracy: intentAcc, domainAccuracy: domainAcc, rows }
}

const report = { generatedAt: new Date().toISOString(), taskCount: tasks.length, engines: [] }

// v0.1 原始关键词检索
report.engines.push(await runEngine('v0.1-keyword', async (task) => {
  const r = discover(catalog, task.task, { limit: 10 })
  return { names: r.candidates.map(c => c.name), domains: r.domains }
}, tasks))

// v0.2 混合检索
report.engines.push(await runEngine('v0.2-hybrid', async (task) => {
  const domains = detectIntent(task.task) ? undefined : undefined
  const r = engine.search(task.task, { limit: 10 })
  // 领域路由用 v0.1 routeTask（v0.2 复用）
  return { names: r.map(x => x.tool.name), domains: undefined }
}, tasks))

// ToolUniverse 原生 find_tools（真实 MCP）
if (!noBackend) {
  try {
    const SDK = '<DSH_HOME>/profiles/node_modules/@modelcontextprotocol/sdk/dist/esm/client'
    const { Client } = await import(`${SDK}/index.js`)
    const { StdioClientTransport } = await import(`${SDK}/stdio.js`)
    const client = new Client({ name: 'bw-bench2', version: '0.1.0' })
    const transport = new StdioClientTransport({ command: 'uvx', args: ['tooluniverse'], env: { ...process.env, PYTHONIOENCODING: 'utf-8' }, stderr: 'pipe' })
    await client.connect(transport)
    const parse = (r) => { const txt = (r?.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n'); try { return JSON.parse(txt) } catch { return txt } }
    report.engines.push(await runEngine('tooluniverse-find_tools', async (task) => {
      const res = parse(await client.callTool({ name: 'find_tools', arguments: { query: task.task, limit: 10 } }))
      const arr = Array.isArray(res) ? res : (res?.tools ?? [])
      return { names: arr.map(x => x.name ?? x), domains: undefined }
    }, tasks))
    await client.close()
  } catch (e) {
    report.backendError = String(e.message ?? e).slice(0, 200)
  }
} else report.backendNote = 'skipped --no-backend'

report.methodology = {
  judgement: 'acceptable_tools/unsuitable_tools 为目录中真实存在的精确工具 ID（非子串）。recall=topK 命中 acceptable 比例；无匹配任务 precision 以非 unsuitable 计。nDCG 二值相关。',
  splits: 'dev 70% / holdout 30%（分层）；holdout 不用于调参。',
  realModel: '真实模型对照实验见 artifacts/model-comparison.json（单独运行，A/B/C/D/E）。',
}
writeFileSync(outDir + 'v2-summary.json', JSON.stringify(report, null, 2))

const md = ['# Benchmark 2.0 检索对照', '', `任务数：${tasks.length}（开发集/保留集分层）`, '',
  '| 引擎 | Recall@5 | Recall@10 | Precision@5 | MRR | nDCG | 领域准确 | 意图准确 | 不适用进TopK | 延迟ms |', '|---|---|---|---|---|---|---|---|---|---|',
  ...report.engines.map(e => `| ${e.engine} | ${e.overall.recall5} | ${e.overall.recall10} | ${e.overall.precision5} | ${e.overall.mrr} | ${e.overall.ndcg} | ${e.domainAccuracy} | ${e.intentAccuracy} | ${e.overall.unsuitableInTopK} | ${e.overall.latencyMs} |`),
  '', '## 分集（holdout）', '',
  ...report.engines.map(e => `- ${e.engine}: holdout recall@10 = ${e.bySplit.holdout?.recall10 ?? 'N/A'}`),
]
writeFileSync(outDir + 'v2-report.md', md.join('\n'))
console.log(JSON.stringify(report.engines.map(e => ({ engine: e.engine, ...e.overall, intentAccuracy: e.intentAccuracy, domainAccuracy: e.domainAccuracy, holdoutRecall10: e.bySplit.holdout?.recall10 })), null, 2))
console.log('DONE')
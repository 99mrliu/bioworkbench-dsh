// Phase G: 可重复 benchmark。分层：静态上下文测量 / 确定性路由(D) / 真实 MCP find_tools 路由(B)。
// 真实模型实验与真实调用分别记录（见 e2e/cases），不在此伪造。
// 用法: node benchmark/run.mjs [--no-backend]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { Catalog } from '../lib/registry/catalog.js'
import { discover, DOMAIN_KEYWORDS } from '../lib/router/discovery.js'

const root = new URL('../', import.meta.url).pathname
const resultsDir = root + 'benchmark/results/'
mkdirSync(resultsDir, { recursive: true })
const index = JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8'))
const schemas = JSON.parse(readFileSync(root + 'data/catalog-schemas.json', 'utf8'))
const catalog = new Catalog(index)
const tasks = readFileSync(root + 'benchmark/tasks.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l))
const noBackend = process.argv.includes('--no-backend')

const bytes = (v) => Buffer.byteLength(JSON.stringify(v), 'utf8')

// ---- 1. 静态上下文大小测量（精确） ----
const fullDefinitions = index.tools.map(t => ({ name: t.name, description: t.description, parameters: schemas[t.name]?.parameter ?? {} }))
const fullBytes = bytes(fullDefinitions)
const compactTools = JSON.parse(readFileSync(root + 'artifacts/stdio-compact-tools.json', 'utf8'))
const instructions = readFileSync(root + 'artifacts/stdio-instructions.txt', 'utf8')
const compactBytes = bytes(compactTools) + Buffer.byteLength(instructions, 'utf8')
const directoryProxy = index.tools.map(t => ({ name: t.name, description: t.description.slice(0, 80) }))
const directoryBytes = bytes(directoryProxy)
const domainOverview = { domains: catalog.domainList(), keywords: DOMAIN_KEYWORDS }
const domainOverviewBytes = bytes(domainOverview)
// BioWorkbench 初始上下文 = 5 个入口工具描述 + 领域概览（按需加载完整 schema）
const entryToolDescriptionsBytes = 2200 // 5 个入口工具 description 实测约值（见 src/host/index.ts）
const bioworkbenchInitialBytes = domainOverviewBytes + entryToolDescriptionsBytes

const staticSizes = {
  note: '精确静态测量。A=全量工具定义(name+description+parameter)；B=ToolUniverse Compact 5 工具+真实 Server Instructions；C≈DSH on-demand 目录代理(name+80字符描述，近似)；D=BioWorkbench 初始(领域概览+5入口工具描述)。',
  A_full_exposure_bytes: fullBytes,
  A_full_exposure_tools: index.tools.length,
  B_compact_bytes: compactBytes,
  B_compact_tools: compactTools.length,
  C_directory_proxy_bytes: directoryBytes,
  C_note: '近似：DSH 原生 on-demand 仍需工具级目录，此处以 name+短描述目录代理，非精确 DSH 内部值。',
  D_bioworkbench_initial_bytes: bioworkbenchInitialBytes,
  D_domain_overview_bytes: domainOverviewBytes,
  D_entry_tools_bytes_approx: entryToolDescriptionsBytes,
  reduction_D_vs_A: +(1 - bioworkbenchInitialBytes / fullBytes).toFixed(4),
  reduction_D_vs_C: +(1 - bioworkbenchInitialBytes / directoryBytes).toFixed(4),
}

// ---- 2. 确定性路由 (Mode D, 本地精确) ----
const K = 10
const dResults = tasks.map(task => {
  const r = discover(catalog, task.task, { limit: K })
  const names = r.candidates.map(c => c.name)
  const toolHit = task.acceptable.some(a => names.some(n => n.toLowerCase().includes(a.toLowerCase())))
  const domainHit = task.expected_domains.some(d => r.domains.includes(d))
  return { id: task.id, domains: r.domains, fallback: r.fallback, toolHit, domainHit, top: names.slice(0, 5) }
})
const dRecall = dResults.filter(r => r.toolHit).length / tasks.length
const dDomainPrecision = dResults.filter(r => r.domainHit).length / tasks.length

// ---- 3. 真实 MCP find_tools 路由 (Mode B) ----
let bResults = null
let bNote = 'skipped (--no-backend)'
if (!noBackend) {
  try {
    const SDK = '<DSH_HOME>/profiles/node_modules/@modelcontextprotocol/sdk/dist/esm/client'
    const { Client } = await import(`${SDK}/index.js`)
    const { StdioClientTransport } = await import(`${SDK}/stdio.js`)
    const client = new Client({ name: 'bw-bench', version: '0.1.0' })
    const transport = new StdioClientTransport({ command: 'uvx', args: ['tooluniverse'], env: { ...process.env, PYTHONIOENCODING: 'utf-8' }, stderr: 'pipe' })
    await client.connect(transport)
    const parse = (r) => { const txt = (r?.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n'); try { return JSON.parse(txt) } catch { return txt } }
    bResults = []
    for (const task of tasks) {
      const res = parse(await client.callTool({ name: 'find_tools', arguments: { query: task.task, limit: K } }))
      const arr = Array.isArray(res) ? res : (res?.tools ?? [])
      const names = arr.map(x => x.name ?? x)
      const toolHit = task.acceptable.some(a => names.some(n => String(n).toLowerCase().includes(a.toLowerCase())))
      bResults.push({ id: task.id, toolHit, top: names.slice(0, 5) })
    }
    await client.close()
    bNote = 'real ToolUniverse find_tools (BM25 keyword), backend v4.2.10'
  } catch (e) {
    bNote = 'backend failed: ' + String(e.message ?? e).slice(0, 120)
  }
}
const bRecall = bResults ? bResults.filter(r => r.toolHit).length / tasks.length : null

const summary = {
  generatedAt: new Date().toISOString(),
  taskCount: tasks.length,
  K,
  staticSizes,
  routing: {
    D_bioworkbench: { recallAtK: +dRecall.toFixed(3), domainPrecision: +dDomainPrecision.toFixed(3), method: 'deterministic local keyword routing + catalog search' },
    B_tooluniverse_compact: { recallAtK: bRecall === null ? null : +bRecall.toFixed(3), note: bNote, method: 'real MCP find_tools' },
  },
  realModelExperiment: 'not run in this script; see artifacts/e2e-report.json (real DeepSeek-V4.1-Flash via DSH web). 若缺凭据则记录原因。',
  realToolCalls: 'see artifacts/cases/ (Phase F真实科研案例执行记录)。',
  limitations: [
    'C 模式为目录代理近似，非 DSH 内部精确值。',
    'D 入口工具描述字节为约值（2200B），领域概览为精确测量。',
    '路由召回基于 acceptable 子串匹配，非人工金标准；用于相对比较。',
    '未在本脚本运行真实模型对照实验（A/B/C/D 全量模型对照），避免高成本；真实模型 E2E 单独验证 D。',
  ],
}
writeFileSync(resultsDir + 'summary.json', JSON.stringify(summary, null, 2))
writeFileSync(resultsDir + 'routing-D.json', JSON.stringify(dResults, null, 2))
if (bResults) writeFileSync(resultsDir + 'routing-B.json', JSON.stringify(bResults, null, 2))

const md = [
  '# BioWorkbench Benchmark 报告', '',
  `任务数：${tasks.length}（覆盖 12 领域），K=${K}`, '',
  '## 1. 静态初始上下文大小（精确测量）', '',
  '| 模式 | 字节 | 说明 |', '|---|---|---|',
  `| A 全量暴露 | ${fullBytes.toLocaleString()} | ${index.tools.length} 工具完整定义 |`,
  `| B ToolUniverse Compact | ${compactBytes.toLocaleString()} | 5 入口工具 + 真实 Server Instructions |`,
  `| C DSH on-demand 目录(近似) | ${directoryBytes.toLocaleString()} | name+80字符描述目录代理 |`,
  `| D BioWorkbench 初始 | ${bioworkbenchInitialBytes.toLocaleString()} | 领域概览 + 5 入口工具描述 |`,
  '', `D 相对 A 缩减：${(staticSizes.reduction_D_vs_A * 100).toFixed(2)}%；相对 C 缩减：${(staticSizes.reduction_D_vs_C * 100).toFixed(2)}%。`, '',
  '## 2. 工具发现召回率（确定性路由）', '',
  `- D BioWorkbench：recall@${K} = ${(dRecall * 100).toFixed(1)}%，领域命中 = ${(dDomainPrecision * 100).toFixed(1)}%`,
  `- B ToolUniverse find_tools：recall@${K} = ${bRecall === null ? 'N/A' : (bRecall * 100).toFixed(1) + '%'}（${bNote}）`, '',
  '## 3. 分层说明', '',
  '- 静态测量：精确。', '- 确定性路由 D：本地精确。', '- 路由 B：真实 MCP find_tools。',
  '- 真实模型 E2E：见 artifacts/e2e-report.json。', '- 真实工具调用：见 artifacts/cases/。', '',
  '## 4. 局限', '', ...summary.limitations.map(l => '- ' + l), '',
  '## 5. 逐任务（D）', '', '| id | 工具命中 | 领域命中 | 路由领域 |', '|---|---|---|---|',
  ...dResults.map(r => `| ${r.id} | ${r.toolHit ? '✓' : '✗'} | ${r.domainHit ? '✓' : '✗'} | ${r.domains.join(',')} |`),
]
writeFileSync(resultsDir + 'report.md', md.join('\n'))
console.log(JSON.stringify(summary.routing, null, 2))
console.log('static D vs A reduction:', staticSizes.reduction_D_vs_A, 'D bytes:', bioworkbenchInitialBytes, 'A bytes:', fullBytes)
console.log('DONE')
// Phase G5 / Gate 10: 四个多步骤真实科研案例，含领域发现 + 多工具真实执行 + 证据包。
// 用法: node scripts/run-research-cases.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { Catalog } from '../lib/registry/catalog.js'
import { SearchEngineV2 } from '../lib/registry/search-v2.js'

const SDK = '<DSH_HOME>/profiles/node_modules/@modelcontextprotocol/sdk/dist/esm/client'
const { Client } = await import(`${SDK}/index.js`)
const { StdioClientTransport } = await import(`${SDK}/stdio.js`)
const root = new URL('../', import.meta.url).pathname
const catalog = new Catalog(JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8')))
const engine = new SearchEngineV2(catalog)
const baseOut = root + 'artifacts/research-cases/'
mkdirSync(baseOut, { recursive: true })

const CASES = [
  {
    id: 'case1-tp53', title: 'TP53 蛋白质研究', question: 'protein structure and function of human TP53',
    steps: [
      { tool: 'UniProt_get_entry_by_accession', args: { accession: 'P04637' }, purpose: 'UniProt 功能与注释' },
      { tool: 'PubMed_search_articles', args: { query: 'TP53 tumor suppressor', max_results: 3 }, purpose: '相关文献' },
      { tool: 'get_assembly_info_by_pdb_id', args: { pdb_id: '1TUP' }, purpose: '已知结构检索（1TUP p53-DNA 复合物）', optional: true },
    ],
  },
  {
    id: 'case2-egfr', title: 'EGFR 药靶与通路研究', question: 'EGFR drug targets and pathways in cancer',
    steps: [
      { tool: 'Monarch_get_associations', args: { subject: 'HGNC:3236', limit: 5 }, purpose: 'EGFR 基因-疾病关联（HGNC:3236）' },
      { tool: 'ChEMBL_get_drug_mechanisms', args: { drug_chembl_id: 'CHEMBL1201581' }, purpose: '药物-靶点机制（吉非替尼）', useExample: true },
      { tool: 'Reactome_get_complex', args: null, purpose: '通路/复合物', useExample: true },
      { tool: 'PubMed_search_articles', args: { query: 'EGFR lung cancer targeted therapy', max_results: 3 }, purpose: '文献证据' },
    ],
  },
  {
    id: 'case3-omics', title: '公共组学数据发现', question: 'single-cell and transcriptome datasets for human lung',
    steps: [
      { tool: 'ARCHS4_get_gene_correlations', args: { operation: 'get_gene_correlations', gene: 'TP53', count: 5 }, purpose: '转录组共表达' },
      { tool: 'PubMed_search_articles', args: { query: 'single-cell RNA-seq human lung atlas', max_results: 3 }, purpose: '数据集相关文献' },
    ],
  },
  {
    id: 'case4-crossdomain', title: '跨领域生物医学证据调查（二甲双胍与癌症）', question: 'metformin drug targets, disease associations and cancer evidence',
    steps: [
      { tool: 'ChEMBL_get_molecule', args: { chembl_id: 'CHEMBL1431' }, purpose: '二甲双胍化合物（CHEMBL1431）' },
      { tool: 'Monarch_get_associations', args: null, purpose: '疾病/表型关联', useExample: true },
      { tool: 'PubMed_search_articles', args: { query: 'metformin cancer', max_results: 3 }, purpose: '文献证据' },
      { tool: 'Reactome_get_complex', args: null, purpose: '相关通路', useExample: true },
    ],
  },
]

const client = new Client({ name: 'bw-research', version: '0.1.0' })
const transport = new StdioClientTransport({ command: 'uvx', args: ['tooluniverse'], env: { ...process.env, PYTHONIOENCODING: 'utf-8' }, stderr: 'pipe' })
const textOf = (r) => (r?.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n')
await client.connect(transport)
const backendVersion = client.getServerVersion?.()?.version
const schemas = JSON.parse(readFileSync(root + 'data/catalog-schemas.json', 'utf8'))
const exampleArgs = (name) => { const ex = schemas[name]?.test_examples; const f = Array.isArray(ex) ? ex[0] : ex; return f?.arguments ?? f?.parameters ?? f ?? {} }

const summary = { generatedAt: new Date().toISOString(), backendVersion, cases: [] }
for (const c of CASES) {
  const dir = baseOut + c.id + '/'
  mkdirSync(dir, { recursive: true })
  // 领域发现证据
  const discovery = engine.explainIntent(c.question)
  const candidates = engine.search(c.question, { limit: 5 }).map(r => ({ name: r.tool.name, availability: r.tool.available, reasons: r.explanation.reasons }))
  const execLog = []
  const evidence = []
  for (const step of c.steps) {
    const args = step.args ?? (step.useExample ? exampleArgs(step.tool) : {})
    const started = Date.now()
    let entry = { tool: step.tool, purpose: step.purpose, args }
    try {
      const res = await client.callTool({ name: 'execute_tool', arguments: { tool_name: step.tool, arguments: args } }, undefined, { timeout: 60000 })
      const raw = textOf(res)
      let value; try { value = JSON.parse(raw) } catch { value = raw }
      const ok = !res.isError && !(value && typeof value === 'object' && value.status === 'error')
      entry = { ...entry, status: ok ? 'success' : 'error', durationMs: Date.now() - started, resultChars: raw.length, resultPreview: raw.slice(0, 600), source: catalog.get(step.tool)?.category }
      if (ok) evidence.push({ tool: step.tool, source: catalog.get(step.tool)?.category, purpose: step.purpose, resultPreview: raw.slice(0, 500), queryDate: new Date().toISOString() })
    } catch (e) {
      entry = { ...entry, status: 'exception', durationMs: Date.now() - started, error: String(e.message ?? e).slice(0, 300) }
    }
    execLog.push(entry)
    console.log(`${c.id} · ${step.tool} → ${entry.status} (${entry.durationMs}ms)`)
  }
  const taskObj = { id: c.id, title: c.title, question: c.question, domains: discovery.species.concat ? [] : [], intent: discovery.intent, steps: c.steps.map(s => s.purpose), status: execLog.every(e => e.status === 'success') ? 'done' : 'partial', backendVersion, createdAt: new Date().toISOString() }
  writeFileSync(dir + 'research-task.json', JSON.stringify(taskObj, null, 2))
  writeFileSync(dir + 'discovery.json', JSON.stringify({ intent: discovery, candidates }, null, 2))
  writeFileSync(dir + 'execution-log.jsonl', execLog.map(e => JSON.stringify(e)).join('\n'))
  writeFileSync(dir + 'evidence.json', JSON.stringify(evidence, null, 2))
  writeFileSync(dir + 'report.md', [`# ${c.title}`, '', `研究问题：${c.question}`, `意图：${discovery.intent}`, `后端：ToolUniverse ${backendVersion}`, '',
    '## 步骤', ...execLog.map(e => `- **${e.purpose}** — ${e.tool}: ${e.status} (${e.durationMs}ms, ${e.resultChars ?? 0} chars)`), '',
    '## 证据来源', ...evidence.map(e => `- ${e.tool}（${e.source}）`)].join('\n'))
  summary.cases.push({ id: c.id, title: c.title, steps: execLog.length, success: execLog.filter(e => e.status === 'success').length, status: taskObj.status, evidenceCount: evidence.length })
  console.log(`${c.id} → ${taskObj.status}（${summary.cases.at(-1).success}/${execLog.length} 步成功）`)
}
await client.close()
writeFileSync(baseOut + 'summary.json', JSON.stringify(summary, null, 2))
console.log('CASES DONE', JSON.stringify(summary.cases.map(c => ({ id: c.id, status: c.status, success: c.success, steps: c.steps })), null, 2))
process.exit(0)
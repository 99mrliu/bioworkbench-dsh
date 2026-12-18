// Phase F / Gate 3: 跨 ≥3 领域真实 ToolUniverse 执行案例。用上游 test_examples 作参数，记录真实结果。
const SDK = '<DSH_HOME>/profiles/node_modules/@modelcontextprotocol/sdk/dist/esm/client'
const { Client } = await import(`${SDK}/index.js`)
const { StdioClientTransport } = await import(`${SDK}/stdio.js`)
const fs = await import('node:fs')
const root = new URL('../', import.meta.url).pathname
const outDir = root + 'artifacts/cases/'
fs.mkdirSync(outDir, { recursive: true })

const index = JSON.parse(fs.readFileSync(root + 'data/catalog-index.json', 'utf8'))
const schemas = JSON.parse(fs.readFileSync(root + 'data/catalog-schemas.json', 'utf8'))

// 每个领域优先选择稳健 REST 工具前缀；参数取上游 test_examples[0]（可覆盖）。
const caseSpecs = [
  { domain: 'proteomics', prefixes: ['UniProt_get_entry_by_accession'], args: { accession: 'P04637' }, label: 'TP53 蛋白入口（P04637）' },
  { domain: 'literature_evidence', prefixes: ['PubMed_search_articles'], args: { query: 'CRISPR cancer', max_results: 2 }, label: 'CRISPR 癌症文献检索' },
  { domain: 'transcriptomics', prefixes: ['ARCHS4_get_gene_correlations', 'GTEx'], args: null, label: 'TP53 基因共表达' },
  { domain: 'genomics', prefixes: ['AFND_search_hla_allele_frequencies', 'Ensembl_get_gene'], args: null, label: 'HLA 等位基因频率' },
  { domain: 'drug_target', prefixes: ['ChEMBL_get_molecule', 'PubChem_get_compound_by_name'], args: { chembl_id: 'CHEMBL25' }, label: 'ChEMBL 化合物查询（阿司匹林 CHEMBL25）' },
  { domain: 'pathways_networks', prefixes: ['Reactome_get', 'Reactome_search', 'Reactome_list'], args: null, label: 'Reactome 通路查询' },
  { domain: 'disease_phenotype', prefixes: ['Monarch_get', 'EFO_search', 'OpenTargets_get', 'Orphanet_get'], args: null, label: '疾病/表型查询' },
]

function pickTool(spec) {
  for (const prefix of spec.prefixes) {
    const exact = index.tools.find(t => t.name === prefix && t.available && !t.gated)
    if (exact) return exact
    const match = index.tools.find(t => t.name.startsWith(prefix) && t.available && !t.gated && schemas[t.name]?.test_examples)
    if (match) return match
  }
  return index.tools.find(t => t.domains.includes(spec.domain) && t.available && !t.gated && schemas[t.name]?.test_examples && t.type === 'BaseRESTTool')
}
function exampleArgs(name) {
  const ex = schemas[name]?.test_examples
  if (!ex) return {}
  const first = Array.isArray(ex) ? ex[0] : ex
  return first?.arguments ?? first?.parameters ?? first ?? {}
}

const client = new Client({ name: 'bw-cases', version: '0.1.0' })
const transport = new StdioClientTransport({ command: 'uvx', args: ['tooluniverse'], env: { ...process.env, PYTHONIOENCODING: 'utf-8' }, stderr: 'pipe' })
const textOf = (r) => (r?.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n')
await client.connect(transport)
const serverVersion = client.getServerVersion?.()

const results = []
for (const spec of caseSpecs) {
  const tool = pickTool(spec)
  if (!tool) { results.push({ ...spec, status: 'no_tool' }); continue }
  const args = spec.args ?? exampleArgs(tool.name)
  const started = Date.now()
  let entry = { domain: spec.domain, label: spec.label, tool: tool.name, source: tool.category, args, backendVersion: serverVersion?.version }
  try {
    const res = await client.callTool({ name: 'execute_tool', arguments: { tool_name: tool.name, arguments: args } }, undefined, { timeout: 60000 })
    const raw = textOf(res)
    let value; try { value = JSON.parse(raw) } catch { value = raw }
    const ok = !res.isError && !(value && typeof value === 'object' && value.status === 'error')
    entry.status = ok ? 'success' : 'error'
    entry.durationMs = Date.now() - started
    entry.resultPreview = raw.slice(0, 800)
    entry.resultChars = raw.length
  } catch (e) {
    entry.status = 'exception'
    entry.durationMs = Date.now() - started
    entry.error = String(e.message ?? e).slice(0, 300)
  }
  results.push(entry)
  fs.writeFileSync(outDir + `${spec.domain}.json`, JSON.stringify(entry, null, 2))
  console.log(`${spec.domain}: ${tool.name} → ${entry.status} (${entry.durationMs}ms, ${entry.resultChars ?? 0} chars)`)
}
await client.close()

const successDomains = [...new Set(results.filter(r => r.status === 'success').map(r => r.domain))]
const summary = { generatedAt: new Date().toISOString(), backendVersion: serverVersion?.version, total: results.length, success: results.filter(r => r.status === 'success').length, successDomains, results }
fs.writeFileSync(outDir + 'summary.json', JSON.stringify(summary, null, 2))
const md = ['# 真实科研案例执行记录', '', `后端：ToolUniverse ${serverVersion?.version}`, `成功领域数：${successDomains.length}（${successDomains.join(', ')}）`, '',
  '| 领域 | 工具 | 来源 | 状态 | 耗时 |', '|---|---|---|---|---|',
  ...results.map(r => `| ${r.domain} | ${r.tool ?? 'N/A'} | ${r.source ?? ''} | ${r.status} | ${r.durationMs ?? ''}ms |`)]
fs.writeFileSync(outDir + 'report.md', md.join('\n'))
console.log('SUCCESS DOMAINS:', successDomains.length, successDomains.join(','))
process.exit(0)
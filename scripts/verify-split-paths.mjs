// 验证 Agent 侧英文发现 vs UI 侧中文跨语言检索（架构分层）。
import { readFileSync } from 'node:fs'
import { Catalog, enrichIndex } from '../lib/registry/catalog.js'
import { DiscoveryEngine } from '../lib/registry/discovery-engine.js'

const root = new URL('../', import.meta.url).pathname
const index = JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8'))
const metadata = JSON.parse(readFileSync(root + 'data/metadata/tools.json', 'utf8'))
const catalog = new Catalog(enrichIndex(index, metadata))
let retriever = null
try { const { SemanticRetriever } = await import('../lib/registry/semantic.js'); retriever = new SemanticRetriever() } catch {}
const eng = new DiscoveryEngine(catalog, retriever ? { available: () => true, search: async (q, l) => retriever.search(q, { limit: l }).then(h => h.map(x => ({ name: x.name, score: x.score }))) } : null)

const agentQueries = ['find protein structures and drug targets for human EGFR', 'CRISPR cancer therapy literature', 'TP53 protein function']
const uiQueries = ['查找文献', '检索 TP53 的结构', 'EGFR 的药物靶点']

console.log('=== Agent 侧（英文归一化后的查询）===')
for (const q of agentQueries) {
  const r = await eng.discover(q, { limit: 3 })
  console.log(`\nQ: "${q}"`)
  for (const c of r.candidates) console.log(`  ${c.tool.name}  | nameEn=${c.tool.nameEn ?? '-'} | ${(c.tool.summaryEn ?? '').slice(0, 60)}`)
}
console.log('\n=== UI 侧（中文跨语言检索，服务人类用户）===')
for (const q of uiQueries) {
  const r = await eng.discover(q, { limit: 3 })
  console.log(`\nQ: "${q}"  (命中 ${r.candidates.length})`)
  for (const c of r.candidates) console.log(`  ${c.tool.name}  | nameZh=${c.tool.nameZh ?? '-'} | ${(c.tool.summaryZh ?? '').slice(0, 40)}`)
}
console.log('\nDONE')

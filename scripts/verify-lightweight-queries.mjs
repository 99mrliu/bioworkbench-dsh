// 基础问题复测：生产默认纯轻量配置（BM25 keyword，无领域改序、无重排、无模型）。
import { readFileSync } from 'node:fs'
import { Catalog, enrichIndex } from '../lib/registry/catalog.js'
import { DiscoveryEngine } from '../lib/registry/discovery-engine.js'
const root = new URL('../', import.meta.url).pathname
const index0 = JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8'))
const metadata = JSON.parse(readFileSync(root + 'data/metadata/tools.json', 'utf8'))
const catalog = new Catalog(enrichIndex(index0, metadata))
const eng = new DiscoveryEngine(catalog, null)
const OPT = { channels: { keyword: true, domain: false, semantic: true }, rerank: false }
const queries = ['查找文献', '搜索 PubMed', '查询蛋白质结构', '找论文', 'find protein structure for TP53', 'EGFR drug targets']
for (const q of queries) {
  const r = await eng.discover(q, { limit: 3, ...OPT })
  console.log(`\nQ: "${q}" (命中 ${r.candidates.length})`)
  for (const c of r.candidates) console.log(`  ${c.tool.name} | ${c.tool.nameZh ?? c.tool.nameEn ?? ''}`)
}
console.log('\nDONE')

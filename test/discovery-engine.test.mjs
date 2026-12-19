import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Catalog, enrichIndex } from '../lib/registry/catalog.js'
import { DiscoveryEngine } from '../lib/registry/discovery-engine.js'

const index = JSON.parse(readFileSync(fileURLToPath(new URL('../data/catalog-index.json', import.meta.url)), 'utf8'))
let metadata = null
try { metadata = JSON.parse(readFileSync(fileURLToPath(new URL('../data/metadata/tools.json', import.meta.url)), 'utf8')) } catch { /* 无增强元数据时降级 */ }
const catalog = new Catalog(enrichIndex(index, metadata))
const engine = new DiscoveryEngine(catalog) // 无语义（降级路径）

for (const q of ['查找文献', '找论文', '文献检索', '查找科研文献', '搜索 PubMed']) {
  test(`中文文献查询 "${q}" 召回真实工具`, async () => {
    const r = await engine.discover(q, { limit: 10 })
    assert.ok(r.candidates.length > 0, `"${q}" 不应零候选`)
    const names = r.candidates.map(c => c.tool.name)
    assert.ok(names.some(n => /pubmed|europepmc|openalex|literature|crossref|semantic/i.test(n)), `应含文献检索工具，实得 ${names.slice(0, 5).join(',')}`)
    assert.equal(r.intent.id, 'literature_search')
  })
}

test('中文基因功能查询路由到 genomics/proteomics', async () => {
  const r = await engine.discover('基因功能注释', { limit: 10 })
  assert.ok(r.candidates.length > 0)
  assert.ok(r.candidates.some(c => c.tool.domains.includes('genomics') || c.tool.domains.includes('proteomics')))
})

test('中文蛋白结构查询路由到 proteomics', async () => {
  const r = await engine.discover('蛋白质三维结构检索', { limit: 10 })
  assert.ok(r.candidates.length > 0)
  assert.equal(r.intent.id, 'known_structure_retrieval')
})

test('中文单细胞查询路由到 single_cell', async () => {
  const r = await engine.discover('单细胞数据集检索', { limit: 10 })
  assert.ok(r.candidates.length > 0)
  assert.ok(r.candidates.some(c => c.tool.domains.includes('single_cell')))
})

test('标识符保留（TP53/P04637/PMID/GSE/ChEMBL）', async () => {
  const r = await engine.discover('查询 TP53 的 UniProt 条目 P04637 和 PMID:12345678', { limit: 10 })
  assert.ok(r.entities.includes('TP53'))
  assert.ok(r.entities.includes('P04637'))
  assert.ok(r.entities.some(e => /PMID/i.test(e)))
})

test('EGFR 与 eGFR 实体边界（不误判）', async () => {
  const r = await engine.discover('EGFR 的药物靶点', { limit: 10 })
  assert.ok(r.entities.includes('EGFR'))
})

test('降级：无语义时仍返回关键词+领域结果', async () => {
  const r = await engine.discover('查找文献', { limit: 10 })
  assert.equal(r.debug.semanticAvailable, false)
  assert.equal(r.debug.degraded, true)
  assert.ok(r.debug.keywordCount > 0 || r.debug.domainCount > 0)
})

test('候选带通道与解释', async () => {
  const r = await engine.discover('protein structure of human TP53', { limit: 5 })
  assert.ok(r.candidates.every(c => c.channels.length > 0))
  assert.ok(r.candidates.every(c => c.confidence))
})

test('确实不相关的查询不强行推荐（低置信度）', async () => {
  const r = await engine.discover('zzzzqqqq 完全无关的内容 xyz', { limit: 10 })
  if (r.candidates.length) assert.ok(r.candidates.every(c => c.confidence === 'low' || c.score < 1))
})

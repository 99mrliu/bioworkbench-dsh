// 快速 dev 集迭代：隔离领域通道与重排对 Recall@10 的影响。仅用于开发集调参，不碰冻结集。
import { readFileSync } from 'node:fs'
import { Catalog, enrichIndex } from '../lib/registry/catalog.js'
import { DiscoveryEngine } from '../lib/registry/discovery-engine.js'

const root = new URL('../', import.meta.url).pathname
const index = JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8'))
const metadata = JSON.parse(readFileSync(root + 'data/metadata/tools.json', 'utf8'))
const catalog = new Catalog(enrichIndex(index, metadata))
const tasks = readFileSync(root + 'benchmark/v3/tasks.jsonl', 'utf8').trim().split('\n').map(JSON.parse).filter(t => t.split === 'dev')

let retriever = null
try {
  const { SemanticRetriever } = await import('../lib/registry/semantic.js')
  retriever = new SemanticRetriever()
} catch (e) { console.error('no semantic', e.message) }
const semantic = retriever ? { available: () => true, search: async (q, l) => retriever.search(q, { limit: l }).then(h => h.map(x => ({ name: x.name, score: x.score }))) } : null

function recall10(ranked, task) {
  const names = ranked.map(r => (typeof r === 'string' ? r : r.name).toLowerCase())
  const rel = task.relevance ?? {}
  const keys = Object.keys(rel).map(k => k.toLowerCase())
  if (!keys.length) return null
  const hit = names.slice(0, 10).filter(n => rel[n] > 0 || keys.includes(n)).length
  return hit / keys.length
}

const eng = new DiscoveryEngine(catalog, semantic)
const configs = [
  ['E  kw+sem, no domain, no rerank', { channels: { keyword: true, domain: false, semantic: true }, rerank: false }],
  ['E+domain (no rerank)           ', { channels: { keyword: true, domain: true, semantic: true }, rerank: false }],
  ['E+rerank (no domain)           ', { channels: { keyword: true, domain: false, semantic: true }, rerank: true }],
  ['F  kw+sem+domain+rerank         ', { channels: { keyword: true, domain: true, semantic: true }, rerank: true }],
  ['C  kw only (no sem/domain)      ', { channels: { keyword: true, domain: false, semantic: false }, rerank: false }],
]
for (const [label, opt] of configs) {
  const scores = []
  for (const t of tasks) {
    const r = await eng.discover(t.task, { limit: 10, ...opt })
    const s = recall10(r.candidates.map(c => ({ name: c.tool.name })), t)
    if (s !== null) scores.push(s)
  }
  console.log(label, 'devR10=', (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(3), 'n=', scores.length)
}

// Phase C2: 长尾分类分层抽样质检（≥150 工具，覆盖常见/长尾/跨领域/此前未分类），报告准确性与问题。
import { readFileSync, writeFileSync } from 'node:fs'
const root = new URL('../', import.meta.url).pathname
const index = JSON.parse(readFileSync(root + 'data/catalog-index.json', 'utf8'))
const tools = index.tools

// 语义 sanity 规则：类别/名称关键词应与其被赋领域一致（用于发现明显误分类）
const SUSPICIOUS = [
  { when: t => /bvbrc|pathogen|bacterial|virus/i.test(t.category ?? ''), expectNot: ['proteomics'], reason: '病原体来源误入 proteomics（需人工确认是否蛋白结构库）', soft: true },
  { when: t => /boltz|predict/i.test(t.name), expect: ['proteomics'], reason: '预测类工具应属 proteomics' },
  { when: t => /pubmed|europepmc|openalex|crossref/i.test(t.category ?? ''), expect: ['literature_evidence'], reason: '文献源应含 literature_evidence' },
  { when: t => /chembl|pubchem|drugbank|fda|faers/i.test(t.category ?? ''), expect: ['drug_target'], reason: '药物源应含 drug_target' },
  { when: t => /reactome|kegg|biogrid|intact|string|omnipath/i.test(t.category ?? ''), expect: ['pathways_networks'], reason: '通路/互作源应含 pathways_networks' },
  { when: t => /uniprot|rcsb|pdb|alphafold/i.test(t.category ?? ''), expect: ['proteomics'], reason: '蛋白/结构源应含 proteomics' },
]

function stratifiedSample(all, n) {
  const buckets = {
    unclassified: all.filter(t => t.domains[0] === 'unclassified'),
    multiLabel: all.filter(t => t.domains.length > 1),
    longTail: all.filter(t => t.domains[0] !== 'unclassified'),
  }
  const out = []
  const take = (arr, k) => { for (let i = 0; i < k && arr.length; i++) out.push(arr.splice(Math.floor(Math.random() * arr.length), 1)[0]) }
  take(buckets.unclassified, Math.min(40, buckets.unclassified.length))
  take(buckets.multiLabel, Math.min(40, buckets.multiLabel.length))
  take(buckets.longTail, n - out.length)
  return out.slice(0, n)
}

const sample = stratifiedSample(tools, 160)
const issues = []
for (const t of sample) {
  for (const rule of SUSPICIOUS) {
    if (rule.when(t)) {
      if (rule.expect && !rule.expect.some(d => t.domains.includes(d)) && !rule.soft) issues.push({ name: t.name, category: t.category, domains: t.domains, reason: rule.reason })
      if (rule.expectNot && rule.expectNot.some(d => t.domains.includes(d)) && rule.soft) issues.push({ name: t.name, category: t.category, domains: t.domains, reason: rule.reason, soft: true })
    }
  }
}
const accuracy = +((sample.length - issues.filter(i => !i.soft).length) / sample.length).toFixed(3)
const report = {
  sampleSize: sample.length,
  accuracy,
  hardIssues: issues.filter(i => !i.soft),
  softFlags: issues.filter(i => i.soft),
  breakdown: {
    unclassified: sample.filter(t => t.domains[0] === 'unclassified').length,
    multiLabel: sample.filter(t => t.domains.length > 1).length,
  },
}
writeFileSync(root + 'artifacts/classification-qc.json', JSON.stringify(report, null, 2))
const md = ['# 长尾分类抽样质检（v0.2）', '', `抽样 ${sample.length} 个工具（未分类 ${report.breakdown.unclassified}、多标签 ${report.breakdown.multiLabel}、长尾为主）。`, `估计准确率（规则 sanity）：${(accuracy * 100).toFixed(1)}%`, '',
  '## 发现的问题', ...issues.map(i => `- ${i.name}（${i.category} → ${i.domains.join('/')}）：${i.reason}${i.soft ? '（软提示，需人工）' : ''}`), '',
  '> 说明：此为基于语义一致性规则的自动 sanity 抽检，非人工金标准。硬问题为明确语义冲突；软提示为需人工复核项。未分类桶保留真实不确定项，未强行归类。']
writeFileSync(root + 'artifacts/classification-qc.md', md.join('\n'))
console.log(`sample=${sample.length} accuracy=${accuracy} hardIssues=${report.hardIssues.length} softFlags=${report.softFlags.length}`)
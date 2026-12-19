#!/usr/bin/env node
// Reproducible BioWorkbench v0.3 dataset generator. No v2 task text is imported.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { scenarios } from './reviewed-scenarios.mjs'

const v3Dir = dirname(fileURLToPath(import.meta.url))
const projectDir = resolve(v3Dir, '..', '..')
const catalog = JSON.parse(readFileSync(join(projectDir, 'data', 'catalog-index.json'), 'utf8'))
const schemas = JSON.parse(readFileSync(join(projectDir, 'data', 'catalog-schemas.json'), 'utf8'))
const toolByName = new Map(catalog.tools.map(tool => [tool.name, tool]))
const schemaNames = new Set(Object.keys(schemas))

const domainPairs = {
  genomics: [26, 8], transcriptomics: [24, 7], single_cell: [22, 7],
  proteomics: [24, 7], metabolomics: [20, 6], epigenomics: [20, 6],
  multi_omics: [18, 5], pathways_networks: [22, 7], drug_target: [24, 7],
  disease_phenotype: [20, 6], literature_evidence: [18, 5],
  general_scientific: [12, 4],
}
const domains = Object.keys(domainPairs)
const intents = [
  'database_query', 'id_resolution', 'literature_search',
  'known_structure_retrieval', 'structure_prediction', 'pathway_retrieval',
  'enrichment_analysis', 'visualization', 'dataset_discovery',
  'omics_computation', 'drug_target_association', 'general',
]
const executions = new Set(['none', 'backend', 'credentials', 'deps'])
const expectedKinds = { standard: 180, challenge: 40, negative: 30 }
const assert = (condition, message) => { if (!condition) throw new Error(message) }
const hash = value => createHash('sha256').update(`BioWorkbench-v3:${value}`).digest('hex')

assert(catalog.tools.length === toolByName.size, 'Catalog index contains duplicate tool IDs')
assert(scenarios.length === 250, `Expected 250 reviewed pairs, found ${scenarios.length}`)
for (const [kind, expected] of Object.entries(expectedKinds)) {
  const actual = scenarios.filter(item => item.kind === kind).length
  assert(actual === expected, `${kind}: expected ${expected} pairs, found ${actual}`)
}
const scenarioKeys = new Set()
for (const item of scenarios) {
  const key = `${item.domain}:${item.key}`
  assert(!scenarioKeys.has(key), `Duplicate scenario key ${key}`)
  scenarioKeys.add(key)
  assert(domains.includes(item.domain), `${key}: unknown domain`)
  assert(intents.includes(item.intent), `${key}: unknown intent ${item.intent}`)
  assert(executions.has(item.execution), `${key}: unknown execution ${item.execution}`)
  assert(item.en.trim().length >= 24 && item.zh.trim().length >= 24, `${key}: query too short`)
  assert(item.reference.trim().length >= 35, `${key}: reference too short`)
  assert(item.capability.trim().length >= 5, `${key}: missing required capability`)
  assert(item.unsuitable.length > 0, `${key}: missing plausible unsuitable tools`)
  assert(item.kind !== 'negative' ? item.full.length > 0 : item.full.length === 0 && item.partial.length === 0, `${key}: invalid positive/negative labels`)
  const all = [...item.full, ...item.partial, ...item.unsuitable]
  assert(new Set(all).size === all.length, `${key}: duplicate or overlapping tool label`)
  for (const name of all) {
    const tool = toolByName.get(name)
    assert(tool && schemaNames.has(name), `${key}: ${name} absent from real index or schemas`)
    assert(typeof tool.category === 'string' && tool.category.length > 0, `${key}: ${name} lacks a real category`)
    assert(typeof tool.description === 'string' && tool.description.length >= 30, `${key}: ${name} lacks a real description`)
  }
  if (item.execution === 'credentials') {
    assert(item.full.some(name => toolByName.get(name).required_api_keys?.length), `${key}: credentials label lacks a credential-gated full tool`)
  }
}
for (const [domain, [expected]] of Object.entries(domainPairs)) {
  assert(scenarios.filter(item => item.domain === domain).length === expected, `${domain}: scenario quota mismatch`)
}

// Split at pair level using a stable hash; all EN/ZH equivalents stay in the same split.
const frozenKeys = new Set()
for (const [domain, [, frozenPairs]] of Object.entries(domainPairs)) {
  const candidates = scenarios.filter(item => item.domain === domain)
  const selected = [...candidates]
    .sort((a, b) => hash(`${domain}:${a.key}`).localeCompare(hash(`${domain}:${b.key}`)) || a.key.localeCompare(b.key))
    .slice(0, frozenPairs)
  for (const item of selected) frozenKeys.add(`${item.domain}:${item.key}`)
}
assert(frozenKeys.size === 75, `Expected 75 frozen pairs, found ${frozenKeys.size}`)

const rows = []
const pairKeys = new Map()
scenarios.forEach((item, pairIndex) => {
  const pairId = `bw3-p${String(pairIndex + 1).padStart(4, '0')}`
  const key = `${item.domain}:${item.key}`
  pairKeys.set(pairId, key)
  const split = frozenKeys.has(key) ? 'frozen' : 'dev'
  const relevantTools = [...item.full, ...item.partial]
  const relevance = Object.fromEntries([
    ...item.full.map(name => [name, 2]),
    ...item.partial.map(name => [name, 1]),
  ])
  for (const [lang, task] of [['en', item.en], ['zh', item.zh]]) {
    rows.push({
      id: `bw3-${String(rows.length + 1).padStart(4, '0')}`,
      task,
      lang,
      expected_domains: [item.domain, ...item.extra],
      intent: item.intent,
      relevant_tools: relevantTools,
      relevance,
      required_capability: item.capability,
      unsuitable_tools: item.unsuitable,
      reference: item.reference,
      execution: item.execution,
      split,
      pairId,
      tags: ['paired', ...(item.kind === 'standard' ? [] : [item.kind])],
    })
  }
})
assert(rows.length === 500, `Expected 500 rows, found ${rows.length}`)
assert(rows.filter(row => row.split === 'dev').length === 350, 'Development split is not 350')
assert(rows.filter(row => row.split === 'frozen').length === 150, 'Frozen split is not 150')

const jsonl = rows.map(row => JSON.stringify(row)).join('\n') + '\n'
const tasksPath = join(v3Dir, 'tasks.jsonl')
writeFileSync(tasksPath, jsonl)

const count = (items, key, value) => items.filter(item => item[key] === value).length
const table = (headers, body) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...body.map(row => `| ${row.join(' | ')} |`),
]
const pct = value => `${(100 * value / rows.length).toFixed(1)}%`
const tagCount = tag => rows.filter(row => row.tags.includes(tag)).length
const uniqueTools = new Set(rows.flatMap(row => [...row.relevant_tools, ...row.unsuitable_tools]))
const uniqueRelevant = new Set(rows.flatMap(row => row.relevant_tools))
const uniqueCategories = new Set([...uniqueTools].map(name => toolByName.get(name).category))
const gradeOne = rows.reduce((sum, row) => sum + Object.values(row.relevance).filter(grade => grade === 1).length, 0)
const gradeTwo = rows.reduce((sum, row) => sum + Object.values(row.relevance).filter(grade => grade === 2).length, 0)

const domainTable = domains.map(domain => {
  const group = rows.filter(row => row.expected_domains[0] === domain)
  return [domain, group.length, count(group, 'split', 'dev'), count(group, 'split', 'frozen'),
    count(group, 'lang', 'en'), count(group, 'lang', 'zh'),
    group.filter(row => row.tags.includes('challenge')).length,
    group.filter(row => row.tags.includes('negative')).length]
})
const languageTable = ['en', 'zh', 'mixed'].map(lang => {
  const group = rows.filter(row => row.lang === lang)
  return [lang, group.length, pct(group.length), count(group, 'split', 'dev'), count(group, 'split', 'frozen'), new Set(group.map(row => row.pairId)).size]
})
const intentTable = intents.map(intent => {
  const group = rows.filter(row => row.intent === intent)
  return [intent, group.length, pct(group.length), count(group, 'split', 'dev'), count(group, 'split', 'frozen'),
    group.filter(row => row.tags.includes('challenge')).length,
    group.filter(row => row.tags.includes('negative')).length]
})
const splitTable = ['dev', 'frozen'].map(split => {
  const group = rows.filter(row => row.split === split)
  return [split, group.length, pct(group.length), count(group, 'lang', 'en'), count(group, 'lang', 'zh'),
    new Set(group.map(row => row.pairId)).size,
    group.filter(row => row.tags.includes('challenge')).length,
    group.filter(row => row.tags.includes('negative')).length]
})
const executionTable = [...executions].map(execution => [execution, count(rows, 'execution', execution)])

const exampleSelectors = [
  ['genomics:official-human-gene', 'en', 'Routine gene resolution with graded relevance', 'Shows why multiple gene resources can be fully correct while a broader gene service is only partial; protein and drug-target tools are plausible but wrong.'],
  ['genomics:egfr-not-egfr', 'en', 'Entity-confusion challenge', 'Tests uppercase EGFR/ERBB1 gene recognition against the superficially similar renal eGFR abbreviation.'],
  ['transcriptomics:de-without-observations', 'zh', 'Unsupported computation negative', 'The correct answer is no tool: count-model differential expression cannot produce exact FDR values without counts and a sample design.'],
  ['multi_omics:gwas-eqtl-colocalization', 'en', 'Cross-omics computation', 'Requires an actual colocalization method over matched summary statistics, not expression retrieval or GWAS lookup.'],
  ['literature_evidence:forward-citations', 'zh', 'Directional literature evidence', 'Distinguishes later citing papers from the target article’s own reference list; reversing citation direction is a labeled failure.'],
]
const exampleSections = []
for (const [exampleIndex, [key, lang, title, explanation]] of exampleSelectors.entries()) {
  const pairId = [...pairKeys].find(([, value]) => value === key)?.[0]
  const row = rows.find(item => item.pairId === pairId && item.lang === lang)
  assert(row, `Missing report example ${key}/${lang}`)
  const relevance = Object.entries(row.relevance).map(([name, grade]) => `\`${name}\`=${grade}`).join(', ') || 'None (unsupported task)'
  exampleSections.push(
    `### ${exampleIndex + 1}. ${title}`, '',
    `- **Record:** \`${row.id}\`; **pair:** \`${row.pairId}\`; **split:** \`${row.split}\`; **language:** \`${row.lang}\``,
    `- **Task:** ${row.task}`,
    `- **Domains / intent:** ${row.expected_domains.map(value => `\`${value}\``).join(', ')} / \`${row.intent}\``,
    `- **Required capability:** ${row.required_capability}`,
    `- **Relevant tools (graded):** ${relevance}`,
    `- **Plausible but unsuitable:** ${row.unsuitable_tools.map(name => `\`${name}\``).join(', ')}`,
    `- **Why:** ${explanation} ${row.reference}`, '',
  )
}

const report = [
  '# BioWorkbench v0.3 Benchmark Dataset Report', '',
  '## Build and review design', '',
  `This build contains **${rows.length} reviewed tool-discovery tasks** derived from ${scenarios.length} hand-authored EN/ZH-equivalent intent pairs. It does not import or copy the v2 JSONL. Every referenced ID was checked exactly against both \`data/catalog-index.json\` and \`data/catalog-schemas.json\`; catalog categories and descriptions were required to be present.`,
  '',
  `The bank contains ${expectedKinds.standard} standard pairs, ${expectedKinds.challenge} identifier/species/entity challenge pairs, and ${expectedKinds.negative} hard-negative/ambiguous/unsupported pairs. Full relevance is grade 2 and partial relevance is grade 1. Negative tasks deliberately have no relevant tools and must specify plausible wrong alternatives.`,
  '',
  'The split is assigned at pair level by stable SHA-256 ordering within each primary domain. Each domain has a fixed frozen-pair quota, yielding exactly 70% development and 30% frozen records with equal EN/ZH representation. Pair members never cross splits. The frozen records are labels for evaluation only and are not used to tune retrieval rules.', '',
  '## Summary', '',
  ...table(['Measure', 'Count'], [
    ['Tasks', rows.length], ['Equivalent EN/ZH pairs', new Set(rows.map(row => row.pairId)).size],
    ['Challenge tasks', tagCount('challenge')], ['Negative tasks', tagCount('negative')],
    ['Unique referenced tool IDs', uniqueTools.size], ['Unique relevant tool IDs', uniqueRelevant.size],
    ['Referenced catalog categories', uniqueCategories.size], ['Grade-2 labels', gradeTwo], ['Grade-1 labels', gradeOne],
  ]), '',
  '## Counts by primary domain', '',
  'Primary domain is the first item in `expected_domains`; secondary domains are not double-counted in this table.', '',
  ...table(['Domain', 'Total', 'Dev', 'Frozen', 'EN', 'ZH', 'Challenge', 'Negative'], domainTable), '',
  '## Counts by language', '',
  ...table(['Language', 'Total', 'Percent', 'Dev', 'Frozen', 'Pairs represented'], languageTable), '',
  '## Counts by intent', '',
  ...table(['Intent', 'Total', 'Percent', 'Dev', 'Frozen', 'Challenge', 'Negative'], intentTable), '',
  '## Counts by split', '',
  ...table(['Split', 'Total', 'Percent', 'EN', 'ZH', 'Pairs', 'Challenge', 'Negative'], splitTable), '',
  '## Execution labels', '',
  ...table(['Execution', 'Tasks'], executionTable), '',
  '## Five explained examples', '',
  ...exampleSections,
  '## Reproduction and validation', '',
  'Run `node benchmark/v3/build.mjs` from the project root, then `node benchmark/v3/validate.mjs`. The validator independently parses the emitted JSONL and checks all minimums, exact catalog membership, schema fields, graded relevance, disjoint labels, pair equivalence, domain/language split stratification, and answer-key or serialized synonym leakage.', '',
].join('\n')
const reportPath = join(v3Dir, 'dataset-report.md')
writeFileSync(reportPath, report)

console.log(`Wrote ${rows.length} tasks to ${tasksPath}`)
console.log(`Wrote report to ${reportPath}`)
console.log(`Pairs=${scenarios.length}; EN=${count(rows, 'lang', 'en')}; ZH=${count(rows, 'lang', 'zh')}; challenge=${tagCount('challenge')}; negative=${tagCount('negative')}`)
console.log(`Split: dev=${count(rows, 'split', 'dev')}; frozen=${count(rows, 'split', 'frozen')}`)
console.log(`Real tool references: ${uniqueTools.size} unique IDs across ${uniqueCategories.size} categories`)

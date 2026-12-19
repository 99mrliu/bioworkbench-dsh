#!/usr/bin/env node
// Independent, fail-closed validation of the emitted BioWorkbench v0.3 JSONL.
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const v3Dir = dirname(fileURLToPath(import.meta.url))
const projectDir = resolve(v3Dir, '..', '..')
const datasetPath = join(v3Dir, 'tasks.jsonl')
const indexPath = join(projectDir, 'data', 'catalog-index.json')
const schemasPath = join(projectDir, 'data', 'catalog-schemas.json')

const domains = [
  'genomics', 'transcriptomics', 'single_cell', 'proteomics',
  'metabolomics', 'epigenomics', 'multi_omics', 'pathways_networks',
  'drug_target', 'disease_phenotype', 'literature_evidence', 'general_scientific',
]
const intents = [
  'database_query', 'id_resolution', 'literature_search',
  'known_structure_retrieval', 'structure_prediction', 'pathway_retrieval',
  'enrichment_analysis', 'visualization', 'dataset_discovery',
  'omics_computation', 'drug_target_association', 'general',
]
const domainPairs = {
  genomics: [26, 8], transcriptomics: [24, 7], single_cell: [22, 7],
  proteomics: [24, 7], metabolomics: [20, 6], epigenomics: [20, 6],
  multi_omics: [18, 5], pathways_networks: [22, 7], drug_target: [24, 7],
  disease_phenotype: [20, 6], literature_evidence: [18, 5],
  general_scientific: [12, 4],
}
const allowed = {
  lang: new Set(['en', 'zh', 'mixed']),
  intent: new Set(intents),
  execution: new Set(['none', 'backend', 'credentials', 'deps']),
  split: new Set(['dev', 'frozen']),
}
const requiredFields = [
  'id', 'task', 'lang', 'expected_domains', 'intent', 'relevant_tools',
  'relevance', 'required_capability', 'unsuitable_tools', 'reference',
  'execution', 'split', 'tags',
]
const errors = []
const fail = (where, message) => errors.push(`${where}: ${message}`)
const readJson = path => JSON.parse(readFileSync(path, 'utf8'))
const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const count = (rows, key, value) => rows.filter(row => row[key] === value).length

let catalog
let schemas
let records
try {
  catalog = readJson(indexPath)
  schemas = readJson(schemasPath)
} catch (error) {
  console.error(`Cannot read real catalog inputs: ${error.message}`)
  process.exit(1)
}
try {
  const lines = readFileSync(datasetPath, 'utf8').split('\n')
  records = lines.flatMap((line, index) => {
    if (!line.trim()) {
      if (index !== lines.length - 1) {
        fail(`line ${index + 1}`, 'blank lines are not valid JSONL records')
      }
      return []
    }
    try {
      return [{ task: JSON.parse(line), line: index + 1 }]
    } catch (error) {
      fail(`line ${index + 1}`, `invalid JSON: ${error.message}`)
      return []
    }
  })
} catch (error) {
  console.error(`Cannot read dataset ${datasetPath}: ${error.message}`)
  process.exit(1)
}

if (!Array.isArray(catalog.tools)) {
  console.error('Catalog index has no tools array')
  process.exit(1)
}
const toolByName = new Map(catalog.tools.map(tool => [tool.name, tool]))
if (toolByName.size !== catalog.tools.length) fail('catalog', 'duplicate tool IDs in catalog index')
const schemaNames = new Set(Object.keys(schemas))
const ids = new Map()
const normalizedTasks = new Map()
const pairGroups = new Map()
const unknown = []
let referenceOccurrences = 0
const referencedTools = new Set()
let gradeOne = 0
let gradeTwo = 0

for (const [index, entry] of records.entries()) {
  const task = entry.task
  const where = `line ${entry.line} (${task?.id ?? 'missing id'})`
  if (!task || Array.isArray(task) || typeof task !== 'object') {
    fail(where, 'record must be an object')
    continue
  }
  for (const field of requiredFields) {
    if (!(field in task)) fail(where, `missing required field ${field}`)
  }
  const expectedId = `bw3-${String(index + 1).padStart(4, '0')}`
  if (task.id !== expectedId) fail(where, `expected sequential ID ${expectedId}`)
  if (ids.has(task.id)) fail(where, `duplicate ID also on line ${ids.get(task.id)}`)
  ids.set(task.id, entry.line)

  if (typeof task.task !== 'string' || task.task.trim().length < 24) {
    fail(where, 'task must be a substantive natural-language string')
    continue
  }
  const normalized = task.task.trim().toLowerCase().replace(/\s+/g, ' ')
  if (normalizedTasks.has(normalized)) fail(where, `duplicate task text also on line ${normalizedTasks.get(normalized)}`)
  normalizedTasks.set(normalized, entry.line)
  if (task.lang === 'en' && /[\u3400-\u9fff]/.test(task.task)) fail(where, 'English-only record contains Chinese prose')
  if (task.lang === 'zh' && !/[\u3400-\u9fff]/.test(task.task)) fail(where, 'Chinese record contains no Chinese text')

  for (const key of ['lang', 'intent', 'execution', 'split']) {
    if (!allowed[key].has(task[key])) fail(where, `invalid ${key}: ${task[key]}`)
  }
  if (!Array.isArray(task.expected_domains) || task.expected_domains.length === 0) {
    fail(where, 'expected_domains must be nonempty')
  } else {
    if (new Set(task.expected_domains).size !== task.expected_domains.length) fail(where, 'duplicate expected domain')
    for (const domain of task.expected_domains) {
      if (!domains.includes(domain)) fail(where, `invalid domain ${domain}`)
    }
  }
  if (typeof task.required_capability !== 'string' || task.required_capability.trim().length < 5) {
    fail(where, 'required_capability must be a nonempty capability description')
  }
  if (typeof task.reference !== 'string' || task.reference.trim().length < 35) {
    fail(where, 'reference must explain both positive and negative labels')
  }
  if (!Array.isArray(task.tags) || new Set(task.tags).size !== task.tags.length) {
    fail(where, 'tags must be an array without duplicates')
  }
  const tags = Array.isArray(task.tags) ? task.tags : []
  for (const tag of tags) if (!['paired', 'challenge', 'negative'].includes(tag)) fail(where, `unknown tag ${tag}`)
  if (!tags.includes('paired')) fail(where, 'v3 stratified build requires every task to be paired')

  if (typeof task.pairId !== 'string' || !/^bw3-p\d{4}$/.test(task.pairId)) {
    fail(where, 'pairId must match bw3-pNNNN')
  } else {
    if (!pairGroups.has(task.pairId)) pairGroups.set(task.pairId, [])
    pairGroups.get(task.pairId).push(task)
  }

  for (const field of ['relevant_tools', 'unsuitable_tools']) {
    const tools = task[field]
    if (!Array.isArray(tools)) {
      fail(where, `${field} must be an array`)
      continue
    }
    if (new Set(tools).size !== tools.length) fail(where, `${field} contains duplicate tool IDs`)
    for (const name of tools) {
      if (typeof name !== 'string' || !name) {
        fail(where, `${field} contains a non-string or empty tool ID`)
        continue
      }
      referenceOccurrences++
      referencedTools.add(name)
      if (!toolByName.has(name) || !schemaNames.has(name)) {
        unknown.push(`${task.id}:${field}:${name}`)
        fail(where, `${field} tool ${name} is absent from the real index or schema catalog`)
      }
      const normalizedId = name.toLowerCase()
      const humanizedId = normalizedId.replaceAll('_', ' ')
      if (normalized.includes(normalizedId) || normalized.includes(humanizedId)) {
        fail(where, `answer-key/tool-ID leakage in query: ${name}`)
      }
    }
  }

  const relevant = Array.isArray(task.relevant_tools) ? task.relevant_tools : []
  const unsuitable = Array.isArray(task.unsuitable_tools) ? task.unsuitable_tools : []
  const overlap = relevant.filter(name => unsuitable.includes(name))
  if (overlap.length) fail(where, `relevant/unsuitable overlap: ${overlap.join(', ')}`)
  if (!unsuitable.length) fail(where, 'at least one plausible unsuitable tool is required')
  if (tags.includes('negative')) {
    if (relevant.length) fail(where, 'negative task must have no relevant tools')
    if (task.execution !== 'none') fail(where, 'negative task must use execution=none')
  } else if (!relevant.length) {
    fail(where, 'only tagged negative tasks may have no relevant tools')
  }

  if (!task.relevance || Array.isArray(task.relevance) || typeof task.relevance !== 'object') {
    fail(where, 'relevance must be an object')
  } else {
    const relevanceKeys = Object.keys(task.relevance)
    if (!sameJson([...relevanceKeys].sort(), [...relevant].sort())) fail(where, 'relevance keys must exactly match relevant_tools')
    for (const [name, grade] of Object.entries(task.relevance)) {
      if (grade !== 1 && grade !== 2) fail(where, `relevance for ${name} must be integer 1 or 2`)
      if (grade === 1) gradeOne++
      if (grade === 2) gradeTwo++
    }
    if (relevant.length && !Object.values(task.relevance).includes(2)) fail(where, 'supported task needs at least one fully relevant tool')
  }
  if (task.execution === 'credentials' && !relevant.some(name => toolByName.get(name)?.required_api_keys?.length)) {
    fail(where, 'credentials execution requires a credential-gated relevant tool')
  }

  // Catch embedded answer keys and serialized synonym/alias payloads, not legitimate entity aliases.
  if (/\b(?:relevant_tools|unsuitable_tools|expected_domains|answer[_ -]?key)\b|正确工具|答案[：:]/i.test(task.task)) {
    fail(where, 'query contains answer-key or annotation-field leakage')
  }
  if (/(?:synonyms?|alias(?:es)?|keywords?)\s*[:=]\s*[\[{]|(?:同义词|别名|关键词)\s*[:=]\s*[\[{]/i.test(task.task)) {
    fail(where, 'query contains a hardcoded serialized synonym/keyword payload')
  }
}

const rows = records.map(entry => entry.task).filter(Boolean)
if (rows.length < 500) fail('dataset', `at least 500 tasks required; found ${rows.length}`)
if (rows.length !== 500) fail('dataset', `reproducible v3 build must contain exactly 500 tasks; found ${rows.length}`)
const english = count(rows, 'lang', 'en')
const chinese = count(rows, 'lang', 'zh')
const mixed = count(rows, 'lang', 'mixed')
if (english < 150) fail('language', `at least 150 English tasks required; found ${english}`)
if (chinese < 150) fail('language', `at least 150 Chinese tasks required; found ${chinese}`)
const challengeRows = rows.filter(row => row.tags?.includes('challenge'))
const challenges = challengeRows.length
const negatives = rows.filter(row => row.tags?.includes('negative')).length
if (challenges < 50) fail('challenge', `at least 50 challenge tasks required; found ${challenges}`)
if (negatives < 50) fail('negative', `at least 50 negative tasks required; found ${negatives}`)
const challengeText = challengeRows.map(row => row.task).join('\n')
const challengePatterns = {
  'EGFR versus eGFR entity confusion': /\bEGFR\b[^\n]*\beGFR\b/i,
  'UniProt accession recognition': /\bUniProt\b[^\n]*\bP\d{5}\b/,
  'PMID recognition': /\bPMID\s*\d{5,8}\b/i,
  'GSE accession recognition': /\bGSE\d{3,}\b/,
  'ChEMBL identifier recognition': /\bCHEMBL\d+\b/i,
  'PDB identifier recognition': /\bPDB\b[^\n]*\b[1-9][A-Z0-9]{3}\b/i,
}
for (const [label, pattern] of Object.entries(challengePatterns)) {
  if (!pattern.test(challengeText)) fail('challenge coverage', `missing ${label}`)
}
if (count(rows, 'split', 'dev') !== 350 || count(rows, 'split', 'frozen') !== 150) {
  fail('split', `expected exact 350 dev / 150 frozen; found ${count(rows, 'split', 'dev')} / ${count(rows, 'split', 'frozen')}`)
}
for (const lang of ['en', 'zh']) {
  if (rows.filter(row => row.lang === lang && row.split === 'dev').length !== 175 ||
      rows.filter(row => row.lang === lang && row.split === 'frozen').length !== 75) {
    fail('language split', `${lang} must be stratified to 175 dev / 75 frozen`)
  }
}

for (const domain of domains) {
  const group = rows.filter(row => row.expected_domains?.[0] === domain)
  const [totalPairs, frozenPairs] = domainPairs[domain]
  const expectedTotal = totalPairs * 2
  const expectedFrozen = frozenPairs * 2
  const expectedDev = expectedTotal - expectedFrozen
  if (group.length !== expectedTotal) fail('domain stratification', `${domain}: expected ${expectedTotal}, found ${group.length}`)
  if (count(group, 'split', 'dev') !== expectedDev || count(group, 'split', 'frozen') !== expectedFrozen) {
    fail('domain stratification', `${domain}: expected ${expectedDev} dev / ${expectedFrozen} frozen`)
  }
  for (const split of ['dev', 'frozen']) {
    const en = group.filter(row => row.split === split && row.lang === 'en').length
    const zh = group.filter(row => row.split === split && row.lang === 'zh').length
    if (en !== zh) fail('domain/language stratification', `${domain}/${split}: ${en} EN versus ${zh} ZH`)
  }
}
for (const intent of intents) {
  if (!rows.some(row => row.intent === intent)) fail('intent coverage', `missing ${intent}`)
}
if (!gradeOne || !gradeTwo) fail('relevance coverage', 'both partial (1) and full (2) relevance grades must occur')

let validPairs = 0
for (const [pairId, pair] of pairGroups) {
  if (pair.length !== 2) {
    fail(`pair ${pairId}`, `expected exactly two records; found ${pair.length}`)
    continue
  }
  const languages = pair.map(row => row.lang).sort().join(',')
  if (languages !== 'en,zh') fail(`pair ${pairId}`, `expected one EN and one ZH record; found ${languages}`)
  const [a, b] = pair
  for (const field of ['expected_domains', 'intent', 'relevant_tools', 'relevance', 'required_capability', 'unsuitable_tools', 'execution', 'split', 'tags']) {
    if (!sameJson(a[field], b[field])) fail(`pair ${pairId}`, `equivalent pair has mismatched ${field}`)
  }
  if (a.task.trim().toLowerCase() === b.task.trim().toLowerCase()) fail(`pair ${pairId}`, 'pair members have identical text')
  validPairs++
}
if (pairGroups.size < 100) fail('pairs', `at least 100 EN/ZH-equivalent pairs required; found ${pairGroups.size}`)
if (pairGroups.size !== 250) fail('pairs', `reproducible v3 build requires 250 pairs; found ${pairGroups.size}`)

console.log(`Catalog: ${toolByName.size} index IDs / ${schemaNames.size} schema IDs`)
console.log(`Tasks: ${rows.length}; languages: EN=${english}, ZH=${chinese}, mixed=${mixed}`)
console.log(`Pairs: ${pairGroups.size}; challenge=${challenges}; negative=${negatives}`)
console.log(`Splits: dev=${count(rows, 'split', 'dev')}, frozen=${count(rows, 'split', 'frozen')}`)
console.log(`Relevance: grade2=${gradeTwo}, grade1=${gradeOne}`)
console.log(`Tool references: ${referenceOccurrences} occurrences / ${referencedTools.size} unique IDs; unknown=${unknown.length}`)
console.log(`Domains: ${domains.map(domain => `${domain}=${rows.filter(row => row.expected_domains?.[0] === domain).length}`).join(', ')}`)
console.log(`Intents: ${intents.map(intent => `${intent}=${count(rows, 'intent', intent)}`).join(', ')}`)
if (errors.length) {
  console.error(`\nVALIDATION FAILED: ${errors.length} error(s)`)
  for (const error of errors) console.error(`  ${error}`)
  process.exitCode = 1
} else {
  console.log('\nVALIDATION PASSED: all minimums, real index+schema IDs, graded relevance, disjoint labels, pair linkage, domain/language-stratified frozen split, and answer/synonym-leakage checks passed.')
}

#!/usr/bin/env node
// Independent validation of the emitted JSONL; never uses prefix or substring matching.
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const benchmarkDir = dirname(fileURLToPath(import.meta.url))
const projectDir = resolve(benchmarkDir, '..')
const datasetPath = join(benchmarkDir, 'tasks-v2.jsonl')
const catalogPath = join(projectDir, 'data', 'catalog-index.json')
const domains = ['genomics', 'transcriptomics', 'single_cell', 'proteomics', 'metabolomics', 'epigenomics', 'multi_omics', 'pathways_networks', 'drug_target', 'disease_phenotype', 'literature_evidence', 'general_scientific']
const intents = ['database_query', 'id_resolution', 'literature_search', 'known_structure_retrieval', 'structure_prediction', 'pathway_retrieval', 'enrichment_analysis', 'visualization', 'dataset_discovery', 'omics_computation', 'drug_target_association', 'general']
const allowed = {
  lang: new Set(['en', 'cn']),
  intent: new Set(intents),
  split: new Set(['dev', 'holdout']),
  execution: new Set(['none', 'backend', 'credentials', 'deps']),
}
const requiredFields = ['id', 'task', 'lang', 'expected_domains', 'intent', 'acceptable_tools', 'unsuitable_tools', 'reference', 'execution', 'split']
const errors = []
const fail = (where, message) => errors.push(`${where}: ${message}`)

let catalog
let records
try {
  catalog = JSON.parse(readFileSync(catalogPath, 'utf8'))
} catch (error) {
  console.error(`Cannot read catalog ${catalogPath}: ${error.message}`)
  process.exit(1)
}
try {
  const lines = readFileSync(datasetPath, 'utf8').split('\n')
  records = []
  lines.forEach((line, index) => {
    if (!line.trim()) {
      if (index !== lines.length - 1) fail(`line ${index + 1}`, 'blank lines are not valid JSONL records')
      return
    }
    try {
      records.push({ value: JSON.parse(line), line: index + 1 })
    } catch (error) {
      fail(`line ${index + 1}`, `invalid JSON: ${error.message}`)
    }
  })
} catch (error) {
  console.error(`Cannot read dataset ${datasetPath}: ${error.message}`)
  process.exit(1)
}

if (!Array.isArray(catalog.tools)) {
  console.error('Catalog has no tools array')
  process.exit(1)
}
const toolByName = new Map()
for (const tool of catalog.tools) {
  if (toolByName.has(tool.name)) fail(`catalog ${tool.name}`, 'duplicate exact tool ID in catalog')
  toolByName.set(tool.name, tool)
}
const idSeen = new Map()
const taskSeen = new Map()
const unknownReferences = []
let referencedOccurrences = 0
const referencedUnique = new Set()

for (const [index, entry] of records.entries()) {
  const task = entry.value
  const where = `line ${entry.line} (${task?.id ?? 'missing id'})`
  if (!task || Array.isArray(task) || typeof task !== 'object') {
    fail(where, 'record must be a JSON object')
    continue
  }
  for (const field of requiredFields) if (!(field in task)) fail(where, `missing field ${field}`)
  if (typeof task.id !== 'string' || !/^bw2-\d{3}$/.test(task.id)) fail(where, 'id must match bw2-NNN')
  const expectedId = `bw2-${String(index + 1).padStart(3, '0')}`
  if (task.id !== expectedId) fail(where, `expected sequential id ${expectedId}`)
  if (idSeen.has(task.id)) fail(where, `duplicate id also at line ${idSeen.get(task.id)}`)
  idSeen.set(task.id, entry.line)
  if (typeof task.task !== 'string' || task.task.trim().length < 20) fail(where, 'task must be a substantive string')
  const normalizedTask = typeof task.task === 'string' ? task.task.trim().toLowerCase().replace(/\s+/g, ' ') : ''
  if (normalizedTask && taskSeen.has(normalizedTask)) fail(where, `duplicate task text also at line ${taskSeen.get(normalizedTask)}`)
  if (normalizedTask) taskSeen.set(normalizedTask, entry.line)
  for (const key of ['lang', 'intent', 'split', 'execution']) {
    if (!allowed[key].has(task[key])) fail(where, `invalid ${key}: ${task[key]}`)
  }
  if (!Array.isArray(task.expected_domains) || task.expected_domains.length === 0) {
    fail(where, 'expected_domains must be a nonempty array')
  } else {
    if (new Set(task.expected_domains).size !== task.expected_domains.length) fail(where, 'duplicate expected domain')
    for (const domain of task.expected_domains) if (!domains.includes(domain)) fail(where, `invalid expected domain: ${domain}`)
  }
  if (typeof task.reference !== 'string' || task.reference.trim().length < 30) fail(where, 'reference must explain the labels')

  for (const field of ['acceptable_tools', 'unsuitable_tools']) {
    const names = task[field]
    if (!Array.isArray(names)) {
      fail(where, `${field} must be an array`)
      continue
    }
    if (new Set(names).size !== names.length) fail(where, `${field} contains duplicate IDs`)
    for (const name of names) {
      if (typeof name !== 'string' || !name) {
        fail(where, `${field} contains a non-string or empty tool ID`)
        continue
      }
      referencedOccurrences++
      referencedUnique.add(name)
      if (!toolByName.has(name)) {
        unknownReferences.push({ id: task.id, line: entry.line, field, name })
        fail(where, `unknown ${field} tool ID ${JSON.stringify(name)} (exact match required)`)
      }
    }
  }
  if (Array.isArray(task.acceptable_tools) && Array.isArray(task.unsuitable_tools)) {
    const good = new Set(task.acceptable_tools)
    const overlap = task.unsuitable_tools.filter(name => good.has(name))
    if (overlap.length) fail(where, `acceptable/unsuitable overlap: ${overlap.join(', ')}`)
    if (!task.acceptable_tools.length && !task.unsuitable_tools.length) fail(where, 'no-match record still needs explicit unsuitable negatives')
    if (!task.acceptable_tools.length && task.execution !== 'none') fail(where, 'empty acceptable_tools requires execution=none')
    if (task.execution === 'credentials') {
      const withoutCredentials = task.acceptable_tools.filter(name => {
        const tool = toolByName.get(name)
        return tool && (!Array.isArray(tool.required_api_keys) || tool.required_api_keys.length === 0)
      })
      if (withoutCredentials.length) fail(where, `credentials record has tools with no declared credential requirement: ${withoutCredentials.join(', ')}`)
    }
  }
}

if (records.length < 110) fail('dataset', `at least 110 records required; found ${records.length}`)
if (records.length !== 120) fail('dataset', `this stratified build must contain exactly 120 records; found ${records.length}`)
const validRecords = records.map(x => x.value).filter(x => x && Array.isArray(x.expected_domains))
const count = (items, key, value) => items.filter(x => x[key] === value).length
for (const domain of domains) {
  const group = validRecords.filter(x => x.expected_domains[0] === domain)
  if (group.length !== 10) fail('domain stratification', `${domain}: expected 10 primary tasks, found ${group.length}`)
  for (const [key, value, expected] of [['split', 'dev', 7], ['split', 'holdout', 3], ['lang', 'en', 6], ['lang', 'cn', 4]]) {
    if (count(group, key, value) !== expected) fail('domain stratification', `${domain}: expected ${expected} ${key}=${value}, found ${count(group, key, value)}`)
  }
}
if (count(validRecords, 'split', 'dev') !== 84 || count(validRecords, 'split', 'holdout') !== 36) fail('split', 'expected exact 84/36 (70%/30%) dev/holdout counts')
if (count(validRecords, 'lang', 'en') !== 72 || count(validRecords, 'lang', 'cn') !== 48) fail('language', 'expected exact 72/48 (60%/40%) EN/CN counts')
for (const intent of intents) if (!validRecords.some(x => x.intent === intent)) fail('coverage', `missing intent ${intent}`)
if (!validRecords.some(x => x.acceptable_tools?.length === 0)) fail('coverage', 'missing no-matching-tool tasks')
if (!validRecords.some(x => x.execution === 'credentials')) fail('coverage', 'missing credential-gated tasks')
if (!validRecords.some(x => x.execution === 'deps')) fail('coverage', 'missing dependency-gated tasks')
if (!validRecords.some(x => x.expected_domains.length > 1)) fail('coverage', 'missing multi-domain tasks')
const unavailableAcceptable = new Set()
for (const task of validRecords) for (const name of task.acceptable_tools ?? []) {
  const tool = toolByName.get(name)
  if (tool && tool.available === false) unavailableAcceptable.add(name)
}
if (!unavailableAcceptable.size) fail('coverage', 'missing catalog-unavailable acceptable tools')

console.log(`Catalog: ${toolByName.size} exact unique tool IDs`)
console.log(`Dataset: ${records.length} JSONL records`)
console.log(`Languages: ${count(validRecords, 'lang', 'en')} EN / ${count(validRecords, 'lang', 'cn')} CN`)
console.log(`Splits: ${count(validRecords, 'split', 'dev')} dev / ${count(validRecords, 'split', 'holdout')} holdout`)
console.log(`Multi-domain: ${validRecords.filter(x => x.expected_domains.length > 1).length}; no-match: ${validRecords.filter(x => x.acceptable_tools?.length === 0).length}`)
console.log(`Execution: none=${count(validRecords, 'execution', 'none')}, backend=${count(validRecords, 'execution', 'backend')}, credentials=${count(validRecords, 'execution', 'credentials')}, deps=${count(validRecords, 'execution', 'deps')}`)
console.log(`Tool references checked: ${referencedOccurrences} occurrences, ${referencedUnique.size} unique exact IDs`)
console.log(`Unknown tool names: ${unknownReferences.length}`)
if (unknownReferences.length) for (const ref of unknownReferences) console.log(`  UNKNOWN ${ref.id} line=${ref.line} ${ref.field}: ${ref.name}`)
console.log(`Distinct unavailable acceptable tools: ${unavailableAcceptable.size}`)
if (unavailableAcceptable.size) console.log(`  ${[...unavailableAcceptable].sort().join(', ')}`)
if (errors.length) {
  console.error(`\nVALIDATION FAILED: ${errors.length} error(s)`)
  for (const error of errors) console.error(`  ${error}`)
  process.exitCode = 1
} else {
  console.log('\nVALIDATION PASSED: schema, exact tool membership, disjoint labels, domain/language balance, stratified splits, and execution coverage all valid.')
}

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Catalog } from '../lib/registry/catalog.js'
import { SearchEngineV2 } from '../lib/registry/search-v2.js'
import { detectIntent, extractSpecies, expandEntities } from '../lib/registry/intent.js'

const index = JSON.parse(readFileSync(fileURLToPath(new URL('../data/catalog-index.json', import.meta.url)), 'utf8'))
const catalog = new Catalog(index)
const engine = new SearchEngineV2(catalog)

test('intent detection: structure retrieval vs prediction', () => {
  assert.equal(detectIntent('Find the known 3D crystal structure of human EGFR'), 'known_structure_retrieval')
  assert.equal(detectIntent('Predict the protein structure of a novel sequence'), 'structure_prediction')
  assert.equal(detectIntent('Find recent literature on CRISPR'), 'literature_search')
  assert.equal(detectIntent('Reactome pathway members of apoptosis'), 'pathway_retrieval')
})

test('species extraction', () => {
  assert.ok(extractSpecies('protein structure of human TP53').includes('human'))
  assert.ok(extractSpecies('小鼠的基因表达').includes('mouse'))
})

test('entity expansion recognizes TP53 synonyms', () => {
  const e = expandEntities('Tell me about p53 tumor suppressor')
  assert.ok(e.includes('TP53'))
})

test('TP53 structure query does not top-rank pathogen tools', () => {
  const results = engine.search('protein structure of human TP53', { limit: 10 })
  assert.ok(results.length > 0)
  const top = results[0]
  assert.ok(!top.tool.category?.toLowerCase().includes('bvbrc'), `top should not be BV-BRC, got ${top.tool.name}`)
  // pathogen tools should be penalized if present
  const pathogen = results.find(r => (r.tool.category ?? '').toLowerCase().includes('bvbrc'))
  if (pathogen) assert.ok(pathogen.explanation.risks.includes('pathogen-scope-mismatch'))
})

test('known-structure retrieval boosts structure databases over prediction', () => {
  const results = engine.search('Find the known 3D crystal structure of human EGFR', { limit: 10 })
  const top = results[0]
  assert.ok(['rcsb', 'pdb', 'pdbe', 'alphafold'].some(s => (top.tool.category ?? '').toLowerCase().includes(s) || top.tool.name.toLowerCase().includes(s)), `top=${top.tool.name}/${top.tool.category}`)
})

test('structure prediction intent boosts prediction tools', () => {
  const results = engine.search('Predict the 3D structure of a novel protein sequence', { limit: 10 })
  assert.ok(results.some(r => r.explanation.reasons.includes('prediction-capable')))
})

test('unavailable tools are deprioritized', () => {
  const results = engine.search('ChEMBL compound', { limit: 50 })
  const unavail = results.filter(r => !r.tool.available)
  for (const r of unavail) assert.ok(r.explanation.risks.includes('unavailable-backend'))
})

test('gated tools carry credential risk note', () => {
  const results = engine.search('AlphaMissense pathogenicity score', { limit: 10 })
  const gated = results.find(r => r.tool.gated)
  if (gated) assert.ok(gated.explanation.risks.some(r => r.startsWith('requires-credentials')))
})

test('every candidate has an explanation', () => {
  const results = engine.search('protein interactions of TP53', { limit: 10 })
  assert.ok(results.every(r => r.explanation.reasons.length > 0))
})

test('explainIntent returns intent/species/entities', () => {
  const info = engine.explainIntent('Find protein structure of human TP53')
  assert.equal(info.intent, 'known_structure_retrieval')
  assert.ok(info.species.includes('human'))
  assert.ok(info.entities.includes('TP53'))
})
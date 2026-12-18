import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Catalog } from '../lib/registry/catalog.js'
import { routeTask, discover } from '../lib/router/discovery.js'

const index = JSON.parse(readFileSync(fileURLToPath(new URL('../data/catalog-index.json', import.meta.url)), 'utf8'))
const catalog = new Catalog(index)

test('routeTask identifies multiple domains for EGFR task', () => {
  const routed = routeTask('find protein structures and drug targets for human EGFR')
  const domains = routed.map(r => r.domain)
  assert.ok(domains.includes('proteomics'))
  assert.ok(domains.includes('drug_target'))
})

test('routeTask identifies genomics for variant task', () => {
  const routed = routeTask('is this BRCA1 variant pathogenic in the genome')
  assert.ok(routed.some(r => r.domain === 'genomics'))
})

test('discover returns candidates within routed domains', () => {
  const result = discover(catalog, 'protein structure of human TP53', { limit: 8 })
  assert.ok(result.candidates.length > 0)
  assert.ok(result.domains.length > 0)
  assert.ok(result.candidates.every(t => t.name))
})

test('discover falls back to global search when no domain match', () => {
  const result = discover(catalog, 'xyzzy', { limit: 5 })
  assert.equal(result.fallback, true)
})

test('discover respects explicit domain override', () => {
  const result = discover(catalog, 'cell atlas', { domains: ['single_cell'], limit: 10 })
  assert.deepEqual(result.domains, ['single_cell'])
  assert.ok(result.candidates.every(t => t.domains.includes('single_cell')))
})
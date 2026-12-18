import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Catalog } from '../lib/registry/catalog.js'

const index = JSON.parse(readFileSync(fileURLToPath(new URL('../data/catalog-index.json', import.meta.url)), 'utf8'))
const catalog = new Catalog(index)

test('catalog loads full ToolUniverse directory', () => {
  assert.equal(catalog.total, 3179)
  assert.ok(catalog.version)
})

test('tool lookup and multi-label domains', () => {
  const tool = catalog.get('UniProt_get_entry_by_accession')
  assert.ok(tool, 'UniProt tool present')
  assert.ok(tool.domains.includes('proteomics'))
})

test('keyword search ranks relevant tools', () => {
  const result = catalog.search('protein structure', { limit: 10 })
  assert.ok(result.total > 0)
  assert.ok(result.tools.some(t => t.domains.includes('proteomics')))
})

test('domain filter restricts results', () => {
  const result = catalog.search('', { domains: ['single_cell'], limit: 50 })
  assert.ok(result.total > 0)
  assert.ok(result.tools.every(t => t.domains.includes('single_cell')))
})

test('stats report real coverage and gated counts', () => {
  const stats = catalog.stats()
  assert.equal(stats.total, 3179)
  assert.ok(stats.coverage > 0.8, `coverage ${stats.coverage}`)
  assert.equal(stats.gated, 213)
  assert.ok(stats.unclassified > 0)
})

test('search pagination and limit bounds', () => {
  const page1 = catalog.search('', { limit: 5, offset: 0 })
  const page2 = catalog.search('', { limit: 5, offset: 5 })
  assert.equal(page1.tools.length, 5)
  assert.notDeepEqual(page1.tools.map(t => t.name), page2.tools.map(t => t.name))
})
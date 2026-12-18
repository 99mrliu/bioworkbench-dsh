import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { normalizeParameters } from '../lib/adapter/schema.js'

test('promotes per-property required boolean to top-level array', () => {
  const input = { type: 'object', properties: { accession: { type: 'string', required: true }, compact: { type: 'boolean', required: false } } }
  const out = normalizeParameters(input)
  assert.deepEqual(out.required, ['accession'])
  assert.equal(out.properties.accession.required, undefined)
  assert.equal(out.properties.compact.required, undefined)
})

test('real UniProt schema becomes valid JSON Schema', () => {
  const schemas = JSON.parse(readFileSync(fileURLToPath(new URL('../data/catalog-schemas.json', import.meta.url)), 'utf8'))
  const raw = schemas['UniProt_get_entry_by_accession'].parameter
  const out = normalizeParameters(raw)
  assert.equal(out.type, 'object')
  assert.ok(Array.isArray(out.required))
  assert.ok(out.required.includes('accession'))
  for (const prop of Object.values(out.properties)) {
    assert.notEqual(prop.required, true, 'no boolean required remains')
  }
})

test('handles missing/invalid input gracefully', () => {
  assert.equal(normalizeParameters(null).type, 'object')
  assert.equal(normalizeParameters(undefined).type, 'object')
  assert.equal(normalizeParameters({}).type, 'object')
})

test('preserves existing top-level required array and nested objects', () => {
  const input = { type: 'object', required: ['a'], properties: { a: { type: 'string' }, b: { type: 'object', properties: { c: { type: 'string', required: true } } } } }
  const out = normalizeParameters(input)
  assert.deepEqual(out.required, ['a'])
  assert.deepEqual(out.properties.b.required, ['c'])
})
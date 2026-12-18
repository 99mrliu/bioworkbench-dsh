import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Catalog } from '../lib/registry/catalog.js'
import { ToolLoader, ActivityLog } from '../lib/runtime/loader.js'
import { discover } from '../lib/router/discovery.js'
import { normalizeParameters } from '../lib/adapter/schema.js'

const index = JSON.parse(readFileSync(fileURLToPath(new URL('../data/catalog-index.json', import.meta.url)), 'utf8'))
const schemas = JSON.parse(readFileSync(fileURLToPath(new URL('../data/catalog-schemas.json', import.meta.url)), 'utf8'))
const catalog = new Catalog(index)
const TOOL = 'UniProt_get_entry_by_accession'

function agent(sessionId = 's1') {
  const reg = new Map()
  return { session: { id: sessionId }, ctx: { tools: {
    register(t) { if (reg.has(t.name)) throw new Error('duplicate'); reg.set(t.name, t); return () => reg.delete(t.name) },
    get: n => reg.get(n), getAll: () => [...reg.values()],
  } }, reg }
}
const exec = (a) => ({ callId: 'c', agent: a, signal: new AbortController().signal })

test('MCP unavailable: execute fails gracefully and records error', async () => {
  const activity = new ActivityLog()
  const adapter = { getState: () => 'error', async getToolInfo() { throw new Error('down') }, async executeTool() { throw new Error('backend unavailable') } }
  const loader = new ToolLoader(adapter, catalog, schemas, activity)
  const a = agent()
  await loader.load(a, [TOOL]) // schema falls back to bundled
  const res = await a.reg.get(TOOL).execute({ accession: 'P04637' }, exec(a))
  const parsed = JSON.parse(res.text)
  assert.equal(parsed.ok, false)
  assert.match(parsed.error.message, /backend unavailable/)
  assert.equal(activity.list()[0].status, 'error')
})

test('upstream error result is surfaced, not thrown', async () => {
  const activity = new ActivityLog()
  const adapter = { getState: () => 'connected', async getToolInfo(n) { return [{ name: n, parameter: schemas[n].parameter }] }, async executeTool() { return { ok: false, value: { status: 'error', error: 'invalid accession' }, raw: '{}', isError: false } } }
  const loader = new ToolLoader(adapter, catalog, schemas, activity)
  const a = agent()
  await loader.load(a, [TOOL])
  const res = await a.reg.get(TOOL).execute({ accession: 'BAD' }, exec(a))
  assert.match(res.text, /invalid accession/)
  assert.equal(activity.list()[0].status, 'error')
})

test('no matching tool: discover falls back, search returns zero', () => {
  const r = discover(catalog, 'zzzznomatchxyz', { limit: 5 })
  assert.equal(r.fallback, true)
  assert.equal(catalog.search('zzzznomatchxyz').total, 0)
})

test('invalid parameter schema is normalized to valid JSON Schema', () => {
  const out = normalizeParameters({ type: 'object', properties: { x: { type: 'string', required: true } } })
  assert.deepEqual(out.required, ['x'])
  assert.equal(out.properties.x.required, undefined)
})

test('duplicate load is idempotent (no throw)', async () => {
  const loader = new ToolLoader({ getState: () => 'connected', async getToolInfo(n) { return [{ name: n, parameter: schemas[n].parameter }] }, async executeTool() { return { ok: true, value: {}, raw: '{}', isError: false } } }, catalog, schemas, new ActivityLog())
  const a = agent()
  await loader.load(a, [TOOL])
  const second = await loader.load(a, [TOOL])
  assert.deepEqual(second.skipped, [TOOL])
  assert.equal(loader.loadedCount('s1'), 1)
})

test('session isolation: tools do not leak across sessions', async () => {
  const loader = new ToolLoader({ getState: () => 'connected', async getToolInfo(n) { return [{ name: n, parameter: schemas[n].parameter }] }, async executeTool() { return { ok: true, value: {}, raw: '{}', isError: false } } }, catalog, schemas, new ActivityLog())
  const a = agent('sA'); const b = agent('sB')
  await loader.load(a, [TOOL])
  assert.equal(loader.loadedCount('sA'), 1)
  assert.equal(loader.loadedCount('sB'), 0)
  assert.ok(!b.reg.has(TOOL))
})

test('unload and cleanup release registrations', async () => {
  const loader = new ToolLoader({ getState: () => 'connected', async getToolInfo(n) { return [{ name: n, parameter: schemas[n].parameter }] }, async executeTool() { return { ok: true, value: {}, raw: '{}', isError: false } } }, catalog, schemas, new ActivityLog())
  const a = agent()
  await loader.load(a, [TOOL])
  loader.unload(a, [TOOL])
  assert.equal(a.reg.size, 0)
  await loader.load(a, [TOOL])
  loader.cleanupSession('s1')
  assert.equal(a.reg.size, 0)
})

test('restart recovery: catalog rebuilds identically from bundled index', () => {
  const c1 = new Catalog(index); const c2 = new Catalog(index)
  assert.deepEqual(c1.stats(), c2.stats())
  assert.equal(c2.get(TOOL).name, TOOL)
})

test('load budget enforced', async () => {
  const loader = new ToolLoader({ getState: () => 'connected', async getToolInfo(n) { return [{ name: n, parameter: schemas[n]?.parameter ?? { type: 'object', properties: {} } }] }, async executeTool() { return { ok: true, value: {}, raw: '{}', isError: false } } }, catalog, schemas, new ActivityLog(), { maxLoadedPerSession: 1, maxResultChars: 40000 })
  const a = agent()
  const r = await loader.load(a, [TOOL, 'PubMed_search_articles'])
  assert.equal(r.loaded.length, 1)
  assert.match(r.failed[0].reason, /budget/)
})

test('unknown tool fails gracefully without crashing', async () => {
  const loader = new ToolLoader({ getState: () => 'connected', async getToolInfo() { return [] }, async executeTool() { return { ok: true, value: {}, raw: '{}', isError: false } } }, catalog, schemas, new ActivityLog())
  const a = agent()
  const r = await loader.load(a, ['DefinitelyNotATool'])
  assert.equal(r.failed.length, 1)
  assert.equal(r.loaded.length, 0)
})
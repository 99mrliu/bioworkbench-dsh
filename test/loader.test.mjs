import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Catalog } from '../lib/registry/catalog.js'
import { ToolLoader, ActivityLog } from '../lib/runtime/loader.js'

const index = JSON.parse(readFileSync(fileURLToPath(new URL('../data/catalog-index.json', import.meta.url)), 'utf8'))
const schemas = JSON.parse(readFileSync(fileURLToPath(new URL('../data/catalog-schemas.json', import.meta.url)), 'utf8'))
const catalog = new Catalog(index)

function mockAdapter(connected = true) {
  return {
    getState: () => connected ? 'connected' : 'disconnected',
    async getToolInfo(name) { return [{ name, parameter: schemas[name]?.parameter ?? { type: 'object', properties: {} } }] },
    async executeTool(name, args) { return { ok: true, value: { echoed: name, args }, raw: '{}', isError: false } },
  }
}

function fakeAgent(sessionId = 's1') {
  const registered = new Map()
  const agent = {
    session: { id: sessionId },
    ctx: {
      tools: {
        register(tool) {
          if (registered.has(tool.name)) throw new Error(`tool "${tool.name}" already registered`)
          registered.set(tool.name, tool)
          return () => registered.delete(tool.name)
        },
        get: (name) => registered.get(name),
        getAll: () => [...registered.values()],
      },
    },
  }
  return { agent, registered }
}

test('load registers agent-scoped proxy tools', async () => {
  const activity = new ActivityLog()
  const loader = new ToolLoader(mockAdapter(), catalog, schemas, activity)
  const { agent, registered } = fakeAgent()
  const outcome = await loader.load(agent, ['UniProt_get_entry_by_accession'])
  assert.deepEqual(outcome.loaded, ['UniProt_get_entry_by_accession'])
  assert.ok(registered.has('UniProt_get_entry_by_accession'))
  assert.equal(loader.loadedCount('s1'), 1)
})

test('load is idempotent', async () => {
  const loader = new ToolLoader(mockAdapter(), catalog, schemas, new ActivityLog())
  const { agent } = fakeAgent()
  await loader.load(agent, ['UniProt_get_entry_by_accession'])
  const second = await loader.load(agent, ['UniProt_get_entry_by_accession'])
  assert.deepEqual(second.skipped, ['UniProt_get_entry_by_accession'])
  assert.equal(loader.loadedCount('s1'), 1)
})

test('load respects per-session budget', async () => {
  const loader = new ToolLoader(mockAdapter(), catalog, schemas, new ActivityLog(), { maxLoadedPerSession: 1, maxResultChars: 40000 })
  const { agent } = fakeAgent()
  const outcome = await loader.load(agent, ['UniProt_get_entry_by_accession', 'PubMed_search_articles'])
  assert.equal(outcome.loaded.length, 1)
  assert.equal(outcome.failed.length, 1)
  assert.match(outcome.failed[0].reason, /budget/)
})

test('load respects per-session schema token budget', async () => {
  // 把 token 预算压到仅够一个工具，第二个应被 schema token 预算拒绝
  const loader = new ToolLoader(mockAdapter(), catalog, schemas, new ActivityLog(), { maxLoadedPerSession: 40, maxSchemaTokensPerSession: 1, maxResultChars: 40000 })
  const { agent } = fakeAgent()
  const outcome = await loader.load(agent, ['UniProt_get_entry_by_accession', 'PubMed_search_articles'])
  assert.equal(outcome.loaded.length, 0)
  assert.ok(outcome.failed.every(f => /schema token budget/.test(f.reason)))
  assert.equal(loader.schemaTokensUsed('s1'), 0)
})

test('schema token usage accumulates per loaded tool', async () => {
  const loader = new ToolLoader(mockAdapter(), catalog, schemas, new ActivityLog())
  const { agent } = fakeAgent()
  await loader.load(agent, ['UniProt_get_entry_by_accession'])
  const used = loader.schemaTokensUsed('s1')
  assert.ok(used > 0)
  assert.equal(loader.schemaTokensUsed('sB'), 0)
})

test('sessions are isolated', async () => {
  const loader = new ToolLoader(mockAdapter(), catalog, schemas, new ActivityLog())
  const a = fakeAgent('sA')
  const b = fakeAgent('sB')
  await loader.load(a.agent, ['UniProt_get_entry_by_accession'])
  assert.equal(loader.loadedCount('sA'), 1)
  assert.equal(loader.loadedCount('sB'), 0)
  assert.ok(!b.registered.has('UniProt_get_entry_by_accession'))
})

test('unload removes registration and calls disposer', async () => {
  const loader = new ToolLoader(mockAdapter(), catalog, schemas, new ActivityLog())
  const { agent, registered } = fakeAgent()
  await loader.load(agent, ['UniProt_get_entry_by_accession'])
  const result = loader.unload(agent, ['UniProt_get_entry_by_accession'])
  assert.deepEqual(result.removed, ['UniProt_get_entry_by_accession'])
  assert.ok(!registered.has('UniProt_get_entry_by_accession'))
  assert.equal(loader.loadedCount('s1'), 0)
})

test('proxy execute calls backend and records activity', async () => {
  const activity = new ActivityLog()
  const loader = new ToolLoader(mockAdapter(), catalog, schemas, activity)
  const { agent, registered } = fakeAgent()
  await loader.load(agent, ['UniProt_get_entry_by_accession'])
  const tool = registered.get('UniProt_get_entry_by_accession')
  const exec = { callId: 'c1', agent, signal: new AbortController().signal }
  const result = await tool.execute({ accession: 'P04637' }, exec)
  const parsed = JSON.parse(result.text)
  assert.equal(parsed.echoed, 'UniProt_get_entry_by_accession')
  assert.equal(activity.count, 1)
  assert.equal(activity.list()[0].status, 'ok')
  assert.equal(activity.list()[0].originalName, 'UniProt_get_entry_by_accession')
})

test('schema falls back to bundled catalog when backend offline', async () => {
  const loader = new ToolLoader(mockAdapter(false), catalog, schemas, new ActivityLog())
  const { agent, registered } = fakeAgent()
  const outcome = await loader.load(agent, ['UniProt_get_entry_by_accession'])
  assert.deepEqual(outcome.loaded, ['UniProt_get_entry_by_accession'])
  assert.ok(registered.get('UniProt_get_entry_by_accession').parameters.properties)
})

test('unknown tool fails gracefully', async () => {
  const loader = new ToolLoader(mockAdapter(), catalog, schemas, new ActivityLog())
  const { agent } = fakeAgent()
  const outcome = await loader.load(agent, ['NoSuchTool_xyz'])
  assert.equal(outcome.failed.length, 1)
  assert.match(outcome.failed[0].reason, /not in catalog/)
})

test('cleanupSession releases all disposers', async () => {
  const loader = new ToolLoader(mockAdapter(), catalog, schemas, new ActivityLog())
  const { agent, registered } = fakeAgent()
  await loader.load(agent, ['UniProt_get_entry_by_accession', 'PubMed_search_articles'])
  loader.cleanupSession('s1')
  assert.equal(registered.size, 0)
  assert.equal(loader.loadedCount('s1'), 0)
})
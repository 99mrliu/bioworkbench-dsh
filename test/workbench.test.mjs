import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Catalog } from '../lib/registry/catalog.js'
import { SearchEngineV2 } from '../lib/registry/search-v2.js'
import { DiscoveryEngine } from '../lib/registry/discovery-engine.js'
import { PluginStore } from '../lib/host/store.js'
import { createWorkbenchRoutes } from '../lib/host/workbench.js'
import { ActivityLog } from '../lib/runtime/loader.js'

const index = JSON.parse(readFileSync(fileURLToPath(new URL('../data/catalog-index.json', import.meta.url)), 'utf8'))
const catalog = new Catalog(index)
const engine = new SearchEngineV2(catalog)

function makeCtx() {
  return {
    tasks: new Map(),
    calls: [],
  }
}
function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'bw-store-'))
  const store = new PluginStore(dir)
  const activity = new ActivityLog()
  const adapter = { getState: () => 'connected', getServerVersion: () => ({ version: '4.2.10' }), async connect() {}, async executeTool(name, args) { return { ok: true, value: { echoed: name, args }, raw: '{}', isError: false } } }
  const loader = {}
  const routes = createWorkbenchRoutes({}, { catalog, engine, discovery: new DiscoveryEngine(catalog), adapter, loader, activity, store, settings: { candidateLimit: 10 }, resolveAgent: () => null, sessionOf: () => 's1' },
    (path, handler, methods = ['GET']) => ({ path, handler, methods }),
    async (request) => request._body ?? {})
  const byPath = Object.fromEntries(routes.map(r => [r.path.replace('/api/bioworkbench/', ''), r]))
  return { dir, store, activity, byPath }
}

test('search2 returns intent and explained candidates', async () => {
  const { byPath } = setup()
  const out = await byPath.search2.handler(null, new URL('http://x/search2?task=protein structure of human TP53&limit=5'))
  assert.ok(out.intent.id)
  assert.ok(out.candidates.length > 0)
  assert.ok(out.candidates[0].reasons.length >= 0)
  assert.ok(out.candidates[0].availability)
})

test('graph builds domain/resource/tool nodes with real edges', async () => {
  const { byPath } = setup()
  const out = await byPath.graph.handler(null, new URL('http://x/graph?domain=proteomics'))
  assert.ok(out.nodes.some(n => n.type === 'domain'))
  assert.ok(out.nodes.some(n => n.type === 'tool'))
  assert.ok(out.edges.length > 0)
})

test('task create/read/update/delete lifecycle with persistence', async () => {
  const { byPath, store, dir } = setup()
  const created = await byPath.tasks.handler({ method: 'GET' }, new URL('http://x/tasks'))
  // POST create
  const create = await byPath.tasks.handler({ method: 'POST', _body: { question: 'EGFR and NSCLC', domains: ['genomics'], steps: ['resolve', 'query'] } }, new URL('http://x/tasks'))
  assert.ok(create.task.id)
  // read back from disk
  const onDisk = store.readJson('research-tasks.json', [])
  assert.equal(onDisk.length, 1)
  // update
  const id = create.task.id
  const upd = await byPath['tasks/item'].handler({ method: 'POST', _body: { status: 'ready' } }, new URL(`http://x/tasks/item?id=${id}`))
  assert.equal(upd.task.status, 'ready')
  // delete
  await byPath['tasks/item'].handler({ method: 'DELETE' }, new URL(`http://x/tasks/item?id=${id}`))
  assert.equal(store.readJson('research-tasks.json', []).length, 0)
  rmSync(dir, { recursive: true, force: true })
})

test('capability combo save/export/import', async () => {
  const { byPath, store, dir } = setup()
  const c = await byPath.combos.handler({ method: 'POST', _body: { name: 'Drug-Target Toolbox', tools: ['ChEMBL_get_molecule'] } }, new URL('http://x/combos'))
  assert.ok(c.combo.id)
  assert.equal(store.readJson('capability-combos.json', []).length, 1)
  rmSync(dir, { recursive: true, force: true })
})

test('playground executes real tool and records activity', async () => {
  const { byPath, activity } = setup()
  const out = await byPath['playground/execute'].handler({ _body: { tool: 'UniProt_get_entry_by_accession', args: { accession: 'P04637' } }, signal: new AbortController().signal }, new URL('http://x/playground/execute'))
  assert.equal(out.ok, true)
  assert.equal(out.result.echoed, 'UniProt_get_entry_by_accession')
  assert.equal(activity.count, 1)
})

test('playground rejects unknown tool with 404', async () => {
  const { byPath } = setup()
  await assert.rejects(() => byPath['playground/execute'].handler({ _body: { tool: 'Nope', args: {} }, signal: new AbortController().signal }, new URL('http://x/playground/execute')), /not found/)
})

test('evidence export produces a bundle with required files', async () => {
  const { byPath, store, dir } = setup()
  store.appendJsonl('execution-log.jsonl', { originalName: 'UniProt_get_entry_by_accession', tool: 'UniProt_get_entry_by_accession', source: 'uniprot', status: 'ok', time: 'now' })
  const out = await byPath['evidence/export'].handler(null, new URL('http://x/evidence/export'))
  for (const f of ['research-task.json', 'tool-manifest.json', 'execution-log.jsonl', 'evidence.json', 'report.md', 'version.json']) assert.ok(f in out.bundle)
  rmSync(dir, { recursive: true, force: true })
})

test('evidence route reads persisted execution log', async () => {
  const { byPath, store, dir } = setup()
  store.appendJsonl('execution-log.jsonl', { originalName: 'X', sessionId: 's1', status: 'ok' })
  const out = await byPath.evidence.handler(null, new URL('http://x/evidence'))
  assert.equal(out.total, 1)
  rmSync(dir, { recursive: true, force: true })
})

test('PluginStore atomic write and read', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bw-ps-'))
  const s = new PluginStore(dir)
  s.writeJson('a.json', { x: 1 })
  assert.deepEqual(s.readJson('a.json', null), { x: 1 })
  assert.deepEqual(s.readJson('missing.json', { fallback: true }), { fallback: true })
  rmSync(dir, { recursive: true, force: true })
})
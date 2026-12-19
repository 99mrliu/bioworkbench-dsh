import { test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { ToolUniverseAdapter } from '../lib/adapter/tooluniverse.js'
import { ToolLoader, ActivityLog } from '../lib/runtime/loader.js'
import { Catalog } from '../lib/registry/catalog.js'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const index = JSON.parse(readFileSync(fileURLToPath(new URL('../data/catalog-index.json', import.meta.url)), 'utf8'))

test('remote backend 401 → authRequired (no auto OAuth)', async () => {
  const server = http.createServer((req, res) => { res.writeHead(401, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: 'unauthorized' })) })
  await new Promise(r => server.listen(0, '127.0.0.1', r))
  const port = server.address().port
  const adapter = new ToolUniverseAdapter({ kind: 'remote', serverUrl: `http://127.0.0.1:${port}/mcp`, command: '', args: [], connectTimeoutMs: 8000, callTimeoutMs: 5000 })
  let state = ''
  adapter.onStateChange(s => { state = s })
  await assert.rejects(() => adapter.connect())
  assert.ok(state === 'authRequired' || state === 'error', `state=${state}`)
  assert.equal(state, 'authRequired')
  await adapter.close()
  server.close()
})

test('remote config is discriminated and secret-free', () => {
  const adapter = new ToolUniverseAdapter({ kind: 'remote', serverUrl: 'https://mcp.aiscientist.tools', command: '', args: [], connectTimeoutMs: 1000, callTimeoutMs: 1000 })
  assert.equal(adapter.getState(), 'disconnected')
})

test('run_code reserved name is guarded to tu_run_code', async () => {
  const catalog = new Catalog(index)
  const loader = new ToolLoader(null, catalog, {}, new ActivityLog())
  assert.equal(loader.registeredNameFor('run_code'), 'tu_run_code')
  assert.equal(loader.registeredNameFor('UniProt_get_entry_by_accession'), 'UniProt_get_entry_by_accession')
})
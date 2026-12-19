import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  SemanticRetriever,
  cosineSimilarity,
  rankByCosine,
} from '../lib/registry/semantic.js'

const indexPath = fileURLToPath(new URL('../data/embeddings/index.json', import.meta.url))
const vectorPath = fileURLToPath(new URL('../data/embeddings/index.bin', import.meta.url))
const assetsExist = existsSync(indexPath) && existsSync(vectorPath)

test('cosine search ranks Float32 vectors and handles zero vectors', () => {
  const index = {
    dimensions: 2,
    entries: [{ name: 'x' }, { name: 'y' }, { name: 'near-x' }],
    vectors: new Float32Array([1, 0, 0, 1, 0.8, 0.2]),
  }
  const query = new Float32Array([1, 0])
  assert.equal(cosineSimilarity(query, new Float32Array([1, 0])), 1)
  assert.equal(cosineSimilarity(query, new Float32Array([0, 0])), 0)
  const hits = rankByCosine(query, index, 2)
  assert.deepEqual(hits.map(hit => hit.name), ['x', 'near-x'])
  assert.ok(Math.abs(hits[1].score - (0.8 / Math.sqrt(0.68))) < 1e-6)
})

test('semantic retrieval degrades to empty results for a missing index', async () => {
  const retriever = new SemanticRetriever({
    indexPath: fileURLToPath(new URL('./definitely-no-semantic-index.json', import.meta.url)),
    allowRemoteModels: false,
  })
  assert.deepEqual(await retriever.search('查找文献'), [])
  assert.match(retriever.lastError ?? '', /index|ENOENT|not found|load/i)
})

test('real local index embeds a Chinese query and returns finite scores', {
  skip: assetsExist ? false : 'semantic index or vectors are not built',
}, async t => {
  const retriever = new SemanticRetriever({ indexPath, allowRemoteModels: false })
  const results = await retriever.search('查找文献', { limit: 10 })
  if (results.length === 0 && retriever.lastError) {
    t.skip(`local model unavailable: ${retriever.lastError}`)
    return
  }
  assert.equal(results.length, 10)
  assert.ok(results.every(hit => hit.name && Number.isFinite(hit.score)))
  assert.ok(results.every((hit, i) => i === 0 || results[i - 1].score >= hit.score))
})

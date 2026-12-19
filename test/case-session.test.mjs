import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectEvents, redact, safeError } from '../scripts/case-session.mjs'

const question = 'TP53 dossier'
const header = { type: 'request/header', data: { header: { config: { provider: 'stepfun', model: 'step-5', reasoningEffort: 'high' } } } }
const message = (text = 'answer', usage = { inputTokens: 5, outputTokens: 2, cacheReadTokens: 7, totalTokens: 14 }) => ({ type: 'assistant/message', data: { message: { source: { provider: 'stepfun', model: 'step-5' }, content: [{ type: 'text', text }] }, usage } })
const end = { type: 'turn/end', data: { reason: { kind: 'completed' } } }
const base = () => [{ type: 'user/message', data: { content: [{ type: 'text', text: question }] } }, header, message(), end]

test('binds question and main model and counts only the first completed turn', () => {
  const events = [...base(), message('later', { inputTokens: 100, outputTokens: 100, cacheReadTokens: 100, totalTokens: 300 })]
  const result = inspectEvents(events, question)
  assert.equal(result.answer, 'answer')
  assert.equal(result.totalTokens, 14)
  assert.equal(result.postFirstTurnAssistantMessages, 1)
  assert.equal(result.reasoningHigh, true)
  assert.throws(() => inspectEvents(events, 'other'), /question/i)
})

test('requires matching main-model high request for ok status inputs', () => {
  const events = base()
  events[1].data.header.config.reasoningEffort = 'medium'
  const result = inspectEvents(events, question)
  assert.equal(result.reasoningHigh, false)
  assert.equal(result.models.join(), 'stepfun/step-5')
})

test('fails closed on missing or duplicate tool results and structured errors', () => {
  const call = (callId, name = 'HGNC_fetch_gene_by_symbol') => ({ type: 'tool/call', data: { callId, name, arguments: '{}' } })
  const result = (callId, body, isError = false) => ({ type: 'tool/result', data: { message: { toolCallId: callId, isError, content: [{ text: body }] } } })
  const events = [base()[0], header, call('a'), call('b'), call('c'), call(null), call('d'), result('a', '{"error":"bad"}'), result('b', '{"ok":true}'), result('b', '{"ok":true}'), result('c', '{"ok":true}'), result('c', '{"ok":true}'), message(), end]
  const inspected = inspectEvents(events, question)
  assert.equal(inspected.successfulScientificCalls, 0)
  assert.equal(inspected.failedScientificCalls, 1)
  assert.equal(inspected.unknownScientificCalls, 4)
  assert.deepEqual(inspected.trace.map(t => t.matchStatus), ['matched', 'duplicate-result', 'duplicate-result', 'missing-call-id', 'missing-result'])
})

test('marks missing token fields null and preserves real zero', () => {
  const missing = base()
  delete missing[2].data.usage.cacheReadTokens
  assert.equal(inspectEvents(missing, question).cacheReadTokens, null)
  const zero = base()
  zero[2].data.usage.cacheReadTokens = 0
  assert.equal(inspectEvents(zero, question).cacheReadTokens, 0)
})

test('redacts credentials in URLs, objects, errors and tool output', () => {
  const value = { url: 'http://127.0.0.1/?token=secret', api_key: 'secret', text: 'Bearer abcdefghijk sk-abcdefghijk' }
  const safe = redact(value)
  assert.equal(safe.url, 'http://127.0.0.1/?token=[redacted]')
  assert.equal(safe.api_key, '[redacted]')
  assert.equal(safe.text.includes('abcdefghijk'), false)
  assert.equal(safeError(new Error('failed http://host/?token=secret')).includes('secret'), false)
})

test('redacts stringified JSON credential variants inside tool results before truncation', () => {
  const secrets = { access_token: 'access-secret', refresh_token: 'refresh-secret', sessionToken: 'session-secret', 'x-api-key': 'x-secret', clientSecret: 'client-secret' }
  const raw = JSON.stringify({ ...secrets, prefix: 'x'.repeat(249990) })
  const events = [base()[0], header,
    { type: 'tool/call', data: { callId: 'secret', name: 'HGNC_fetch_gene_by_symbol', arguments: '{}' } },
    { type: 'tool/result', data: { message: { toolCallId: 'secret', isError: false, content: [{ text: raw }] } } },
    message(), end]
  const result = inspectEvents(events, question).trace[0].result
  assert.equal(result.length <= 250000, true)
  for (const secret of Object.values(secrets)) assert.equal(result.includes(secret), false)
})

test('fails closed for nested and non-boolean structured error forms', () => {
  const payloads = ['{"status":"ERROR"}', '{"success":"false"}', '{"ok":false}', '{"data":{"success":false}}', '[{"error":"bad"}]', '{"data":{"success":true}}']
  const events = [base()[0], header]
  payloads.forEach((payload, index) => {
    events.push({ type: 'tool/call', data: { callId: `c${index}`, name: 'HGNC_fetch_gene_by_symbol', arguments: '{}' } })
    events.push({ type: 'tool/result', data: { message: { toolCallId: `c${index}`, isError: false, content: [{ text: payload }] } } })
  })
  events.push(message(), end)
  const result = inspectEvents(events, question)
  assert.equal(result.failedScientificCalls, 5)
  assert.equal(result.successfulScientificCalls, 1)
  assert.deepEqual(result.trace.map(t => t.success), [false, false, false, false, false, true])
})

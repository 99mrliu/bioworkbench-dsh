import test from 'node:test'
import assert from 'node:assert/strict'
import { mergeRecords, summarizeGroup, sessionUsage } from '../scripts/analyze-step5-v4.mjs'

const tasks = [
  { task_id: 'v4-gv-01', domain: 'gene_variant', difficulty: 'easy', question: 'task question', completion_criteria: 'task criteria' },
]
const verified = [
  { id: 'v4-gv-01', group: 'native', session: 'a', models: 'stepfun/step-5', high: true, complete: true, seconds: 10, calls: 3, search: true, exec: 2, ok: 1, tools: 'HGNC_fetch_gene_by_symbol', quota: '', tokens: 100, question: 'task question', criteria: 'task criteria', answer: 'answer A' },
  { id: 'v4-gv-01', group: 'bioworkbench', session: 'b', models: 'stepfun/step-5', high: true, complete: true, seconds: 20, calls: 4, search: true, exec: 1, ok: 1, tools: 'HGNC_fetch_gene_by_symbol', quota: 'web_search', tokens: 50, question: 'task question', criteria: 'task criteria', answer: 'answer B' },
]
const reviews = [
  { task_id: 'v4-gv-01', group: 'native', relevantToolHit: true, answerStatus: 'partial', taskSuccess: false, evidenceComplete: true, failureType: 'missing_required_result' },
  { task_id: 'v4-gv-01', group: 'bioworkbench', relevantToolHit: true, answerStatus: 'correct', taskSuccess: true, evidenceComplete: true, failureType: 'none' },
]

test('merges verified execution with independent scientific review', () => {
  const rows = mergeRecords(verified, reviews, tasks)
  assert.equal(rows.length, 2)
  assert.equal(rows[0].taskSuccess, false)
  assert.equal(rows[1].taskSuccess, true)
  assert.equal(rows[1].answer, 'answer B')
})

test('summarizes execution and answer success as separate metrics', () => {
  const rows = mergeRecords(verified, reviews, tasks)
  const native = summarizeGroup(rows.filter(r => r.group === 'native'))
  const bioworkbench = summarizeGroup(rows.filter(r => r.group === 'bioworkbench'))
  assert.equal(native.execSuccessRate, 1)
  assert.equal(native.taskSuccessRate, 0)
  assert.equal(native.evidenceRate, 1)
  assert.equal(native.medianSeconds, 10)
  assert.equal(bioworkbench.taskSuccessRate, 1)
  assert.equal(bioworkbench.webSearchQuotaRate, 1)
  assert.equal(bioworkbench.meanTokens, 50)
  assert.equal(bioworkbench.cacheWriteTokens, null)
})

test('rejects missing or inconsistent scientific reviews', () => {
  assert.throws(() => mergeRecords(verified, reviews.slice(1), tasks), /review/i)
  assert.throws(() => mergeRecords(verified, [{ ...reviews[0], taskSuccess: true, answerStatus: 'partial' }, reviews[1]], tasks), /taskSuccess/i)
})

test('rejects reused sessions across tasks or groups', () => {
  const reused = [verified[0], { ...verified[1], session: 'a' }]
  assert.throws(() => mergeRecords(reused, reviews, tasks), /unique session/i)
})

test('reports partial token coverage instead of a complete sum', () => {
  const rows = mergeRecords(verified, reviews, tasks).map((row, index) => ({ ...row, cacheReadTokens: index === 0 ? 10 : null }))
  const summary = summarizeGroup(rows)
  assert.equal(summary.cacheReadTokens, null)
  assert.equal(summary.tokenCoverage.cacheReadTokens.knownCount, 1)
  assert.equal(summary.tokenCoverage.cacheReadTokens.partialSum, 10)
})

const question = 'TP53 question'
const usageEvents = () => [
  { type: 'user/message', data: { content: [{ type: 'text', text: question }] } },
  { type: 'request/header', data: { header: { config: { provider: 'stepfun', model: 'step-5', reasoningEffort: 'high' } } } },
  { type: 'assistant/message', data: { message: { source: { provider: 'stepfun', model: 'step-5' }, content: [{ type: 'text', text: 'answer' }] }, usage: { inputTokens: 5, outputTokens: 2, cacheReadTokens: 7, totalTokens: 14 } } },
  { type: 'turn/end', data: { reason: { kind: 'completed' } } },
  { type: 'assistant/message', data: { message: { source: { provider: 'stepfun', model: 'step-5' }, content: [{ type: 'text', text: 'later' }] }, usage: { inputTokens: 100, outputTokens: 100, cacheReadTokens: 100, totalTokens: 300 } } },
]

test('validates the task binding and counts only the completed first turn', () => {
  const result = sessionUsage(usageEvents(), question)
  assert.equal(result.totalTokens, 14)
  assert.equal(result.inputTokens, 5)
  assert.equal(result.postFirstTurnAssistantMessages, 1)
  assert.throws(() => sessionUsage(usageEvents(), 'other question'), /question/i)
  const notHigh = usageEvents()
  notHigh[1].data.header.config.reasoningEffort = 'medium'
  assert.throws(() => sessionUsage(notHigh, question), /high/i)
})

test('keeps missing cache fields null while preserving real zero', () => {
  const missing = usageEvents().slice(0, 4)
  delete missing[2].data.usage.cacheReadTokens
  assert.equal(sessionUsage(missing, question).cacheReadTokens, null)
  const zero = usageEvents().slice(0, 4)
  zero[2].data.usage.cacheReadTokens = 0
  assert.equal(sessionUsage(zero, question).cacheReadTokens, 0)
})

test('binds verified questions and criteria to the benchmark task', () => {
  assert.throws(() => mergeRecords([verified[0], { ...verified[1], question: 'wrong' }], reviews, tasks), /question/i)
  assert.throws(() => mergeRecords([verified[0], { ...verified[1], criteria: 'wrong' }], reviews, tasks), /criteria/i)
  assert.equal(mergeRecords(verified, reviews, tasks)[0].question, tasks[0].question)
})

test('rejects non-boolean review fields and invalid answer status', () => {
  const stringFalse = [{ ...reviews[0], taskSuccess: 'false', evidenceComplete: 'false' }, reviews[1]]
  assert.throws(() => mergeRecords(verified, stringFalse, tasks), /boolean/i)
  const invalidStatus = [{ ...reviews[0], answerStatus: 'yes' }, reviews[1]]
  assert.throws(() => mergeRecords(verified, invalidStatus, tasks), /answerStatus/i)
})

test('returns the exact original answer for review binding', () => {
  assert.equal(sessionUsage(usageEvents(), question).answer, 'answer')
})

import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join, basename, dirname } from 'node:path'
import { homedir } from 'node:os'
import { zstdDecompressSync } from 'node:zlib'
import { pathToFileURL } from 'node:url'

const rate = (rows, predicate) => +(rows.filter(predicate).length / Math.max(1, rows.length)).toFixed(3)
const median = values => {
  const sorted = values.slice().sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length ? (sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2) : 0
}

export function mergeRecords(verified, reviews, tasks) {
  const taskMap = new Map(tasks.map(t => [t.task_id, t]))
  const reviewMap = new Map(reviews.map(r => [`${r.group}:${r.task_id}`, r]))
  if (reviewMap.size !== reviews.length) throw new Error('duplicate review records')
  const sessionIds = verified.map(v => v.session)
  if (sessionIds.some(id => !id) || new Set(sessionIds).size !== sessionIds.length) throw new Error('expected unique session IDs for every A/B record')
  const rows = verified.map(v => {
    const key = `${v.group}:${v.id}`
    const review = reviewMap.get(key)
    if (!review) throw new Error(`missing review: ${key}`)
    for (const field of ['taskSuccess', 'evidenceComplete', 'relevantToolHit']) if (typeof review[field] !== 'boolean') throw new Error(`review field must be boolean: ${key}:${field}`)
    if (!['correct', 'partial', 'incorrect', 'unverifiable'].includes(review.answerStatus)) throw new Error(`invalid answerStatus: ${key}`)
    if (review.taskSuccess !== (review.answerStatus === 'correct' && review.evidenceComplete === true)) throw new Error(`invalid taskSuccess: ${key}`)
    const task = taskMap.get(v.id)
    if (!task) throw new Error(`unknown task: ${v.id}`)
    if (v.question !== task.question) throw new Error(`benchmark question mismatch: ${key}`)
    if (v.criteria !== task.completion_criteria) throw new Error(`benchmark criteria mismatch: ${key}`)
    return {
      task_id: v.id, group: v.group, domain: task.domain, difficulty: task.difficulty,
      session: v.session, models: v.models, high: v.high, complete: v.complete,
      seconds: v.seconds, calls: v.calls, retrievalSuccess: v.search,
      scientificExecutionCalls: v.exec, successfulScientificCalls: v.ok,
      executedTools: v.tools ? v.tools.split('|') : [], webSearchQuota: v.quota === 'web_search',
      totalTokens: v.tokens, inputTokens: v.inputTokens ?? null, outputTokens: v.outputTokens ?? null,
      cacheReadTokens: v.cacheReadTokens ?? null, cacheWriteTokens: v.cacheWriteTokens ?? null,
      question: task.question, completionCriteria: task.completion_criteria, answer: v.answer,
      relevantToolHit: review.relevantToolHit, answerStatus: review.answerStatus,
      taskSuccess: review.taskSuccess, evidenceComplete: review.evidenceComplete,
      accuracyNotes: review.accuracyNotes, evidenceNotes: review.evidenceNotes,
      failureType: review.failureType, reviewConfidence: review.reviewConfidence,
    }
  })
  const expected = new Set(verified.map(v => `${v.group}:${v.id}`))
  for (const key of reviewMap.keys()) if (!expected.has(key)) throw new Error(`unexpected review: ${key}`)
  return rows
}

export function summarizeGroup(rows) {
  const sum = key => rows.reduce((total, row) => total + (Number(row[key]) || 0), 0)
  const tokenKeys = ['totalTokens', 'inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens']
  const tokenCoverage = Object.fromEntries(tokenKeys.map(key => {
    const knownCount = rows.filter(row => row[key] != null).length
    return [key, { knownCount, totalCount: rows.length, partialSum: sum(key) }]
  }))
  const completeToken = key => tokenCoverage[key].knownCount === rows.length ? tokenCoverage[key].partialSum : null
  const reconcilable = ['totalTokens', 'inputTokens', 'outputTokens', 'cacheReadTokens'].every(key => completeToken(key) != null)
  return {
    tasks: rows.length,
    completedAnswerRate: rate(rows, r => r.complete && r.models === 'stepfun/step-5' && r.high),
    anyToolCallRate: rate(rows, r => r.calls > 0),
    retrievalSuccessRate: rate(rows, r => r.retrievalSuccess),
    relevantToolHitRate: rate(rows, r => r.relevantToolHit === true),
    scientificExecutionRate: rate(rows, r => r.scientificExecutionCalls > 0),
    execSuccessRate: rate(rows, r => r.successfulScientificCalls > 0),
    answerCorrectRate: rate(rows, r => r.answerStatus === 'correct'),
    answerPartialRate: rate(rows, r => r.answerStatus === 'partial'),
    taskSuccessRate: rate(rows, r => r.taskSuccess === true),
    evidenceRate: rate(rows, r => r.evidenceComplete === true),
    medianSeconds: median(rows.map(r => r.seconds)),
    over180Count: rows.filter(r => r.seconds > 180).length,
    webSearchQuotaRate: rate(rows, r => r.webSearchQuota),
    totalCalls: sum('calls'),
    scientificExecutionCalls: sum('scientificExecutionCalls'),
    successfulScientificCalls: sum('successfulScientificCalls'),
    totalTokens: completeToken('totalTokens'),
    meanTokens: completeToken('totalTokens') == null ? null : Math.round(completeToken('totalTokens') / Math.max(1, rows.length)),
    inputTokens: completeToken('inputTokens'),
    outputTokens: completeToken('outputTokens'),
    cacheReadTokens: completeToken('cacheReadTokens'),
    cacheWriteTokens: completeToken('cacheWriteTokens'),
    tokenCoverage,
    totalMinusInputOutputCacheRead: reconcilable ? completeToken('totalTokens') - completeToken('inputTokens') - completeToken('outputTokens') - completeToken('cacheReadTokens') : null,
  }
}

function decode(path) {
  const buffer = readFileSync(path)
  const offsets = []
  for (let i = 0; i + 4 <= buffer.length; i++) if (buffer[i] === 0x28 && buffer[i + 1] === 0xb5 && buffer[i + 2] === 0x2f && buffer[i + 3] === 0xfd) offsets.push(i)
  const events = []
  for (let i = 0; i < offsets.length; i++) {
    try {
      const text = zstdDecompressSync(buffer.subarray(offsets[i], offsets[i + 1] ?? buffer.length)).toString('utf8')
      for (const line of text.split('\n').filter(Boolean)) events.push(JSON.parse(line))
    } catch {}
  }
  return events
}
function sessionMap(dir, map = new Map()) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) sessionMap(path, map)
    else if (entry.name === 'session.v4.jsonl.zstd') {
      const id = basename(dirname(path))
      if (map.has(id) && map.get(id) !== path) throw new Error(`duplicate session path: ${id}`)
      map.set(id, path)
    }
  }
  return map
}
export function sessionUsage(allEvents, expectedQuestion) {
  const endIndex = allEvents.findIndex(e => e.type === 'turn/end')
  if (endIndex < 0 || allEvents[endIndex].data?.reason?.kind !== 'completed') throw new Error('session did not complete')
  const events = allEvents.slice(0, endIndex + 1)
  const question = events.find(e => e.type === 'user/message')?.data?.content?.find(c => c.type === 'text')?.text
  if (question !== expectedQuestion) throw new Error('session question does not match task')
  const mainHigh = events.some(e => {
    const config = e.type === 'request/header' ? e.data?.header?.config : null
    return config?.provider === 'stepfun' && config?.model === 'step-5' && config?.reasoningEffort === 'high'
  })
  if (!mainHigh) throw new Error('step-5 high request not found')
  const messages = events.filter(e => e.type === 'assistant/message')
  const models = [...new Set(messages.map(e => `${e.data?.message?.source?.provider ?? ''}/${e.data?.message?.source?.model ?? ''}`))]
  if (!messages.length || models.join() !== 'stepfun/step-5') throw new Error('unexpected assistant model')
  const answer = messages.at(-1)?.data?.message?.content?.filter(c => c.type === 'text').map(c => c.text).join('\n') ?? ''
  if (!answer.trim()) throw new Error('empty final answer')
  const sum = key => messages.every(e => e.data?.usage?.[key] != null) ? messages.reduce((total, e) => total + Number(e.data.usage[key]), 0) : null
  return {
    answer,
    inputTokens: sum('inputTokens'),
    outputTokens: sum('outputTokens'),
    cacheReadTokens: sum('cacheReadTokens'),
    cacheWriteTokens: sum('cacheWriteTokens'),
    totalTokens: sum('totalTokens'),
    postFirstTurnAssistantMessages: allEvents.slice(endIndex + 1).filter(e => e.type === 'assistant/message').length,
  }
}
function usage(path, question) {
  return sessionUsage(decode(path), question)
}
function csvCell(value) {
  const text = Array.isArray(value) ? value.join('|') : String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

async function main() {
  const root = new URL('../', import.meta.url).pathname
  const outDir = root + 'artifacts/v4-step5/'
  const verified = JSON.parse(readFileSync(outDir + 'verified.json', 'utf8'))
  const tasks = readFileSync(root + 'benchmark/v4/tasks.jsonl', 'utf8').trim().split('\n').map(JSON.parse)
  const reviewFiles = readdirSync(outDir).filter(name => /^review-.*\.json$/.test(name))
  const reviews = reviewFiles.flatMap(name => JSON.parse(readFileSync(outDir + name, 'utf8')).records)
  const rows = mergeRecords(verified, reviews, tasks)
  if (rows.length !== 120 || new Set(rows.map(r => `${r.group}:${r.task_id}`)).size !== 120) throw new Error('expected 120 unique reviewed A/B records')
  const sessions = sessionMap(process.env.DSH_SESSIONS_ROOT || join(homedir(), '.dsh', 'sessions'))
  const sessionPaths = new Set()
  for (const row of rows) {
    const path = sessions.get(row.session)
    if (!path) throw new Error(`missing raw session: ${row.session}`)
    if (sessionPaths.has(path)) throw new Error(`reused session path: ${path}`)
    sessionPaths.add(path)
    const facts = usage(path, row.question)
    if (facts.answer !== row.answer) throw new Error(`audited answer mismatch: ${row.group}:${row.task_id}`)
    if (facts.totalTokens !== row.totalTokens) throw new Error(`audited token total mismatch: ${row.group}:${row.task_id}`)
    Object.assign(row, facts)
    row.cacheReadTokensKnown = row.cacheReadTokens != null
    row.sessionPath = path
  }
  const groups = Object.fromEntries(['native', 'bioworkbench'].map(group => [group, summarizeGroup(rows.filter(r => r.group === group))]))
  const byDomain = {}
  for (const domain of [...new Set(rows.map(r => r.domain))]) byDomain[domain] = Object.fromEntries(['native', 'bioworkbench'].map(group => [group, summarizeGroup(rows.filter(r => r.group === group && r.domain === domain))]))
  const summary = { generatedAt: new Date().toISOString(), models: [...new Set(rows.map(r => r.models))], reasoningEffort: 'high', turnScope: 'first turn; completed required', reviewFiles, groups, byDomain }
  writeFileSync(outDir + 'results.jsonl', rows.map(r => JSON.stringify(r)).join('\n') + '\n')
  const columns = ['task_id','group','domain','difficulty','session','seconds','calls','retrievalSuccess','scientificExecutionCalls','successfulScientificCalls','executedTools','relevantToolHit','answerStatus','taskSuccess','evidenceComplete','failureType','inputTokens','outputTokens','cacheReadTokens','cacheReadTokensKnown','cacheWriteTokens','totalTokens','postFirstTurnAssistantMessages','webSearchQuota','accuracyNotes','evidenceNotes']
  writeFileSync(outDir + 'results.csv', columns.join(',') + '\n' + rows.map(r => columns.map(c => csvCell(r[c])).join(',')).join('\n') + '\n')
  writeFileSync(outDir + 'summary.json', JSON.stringify(summary, null, 2))
  const metricLabels = { completedAnswerRate:'Step-5 High 完成回答率', anyToolCallRate:'主动工具调用率', retrievalSuccessRate:'检索发现率', relevantToolHitRate:'相关工具选择率', scientificExecutionRate:'专用工具执行率', execSuccessRate:'专用工具正常返回率', answerCorrectRate:'科研回答完全正确率', answerPartialRate:'部分正确率', taskSuccessRate:'最终科研任务完成率', evidenceRate:'证据完整率', medianSeconds:'耗时中位数（秒）', over180Count:'超过180秒任务数', totalCalls:'总工具调用次数', scientificExecutionCalls:'专用数据库调用次数', successfulScientificCalls:'专用数据库正常返回次数', inputTokens:'输入 Token', outputTokens:'输出 Token', cacheReadTokens:'缓存读取 Token（完整值；缺失=null）', cacheWriteTokens:'缓存写入 Token（未上报=null）', totalTokens:'总 Token（含缓存口径）', totalMinusInputOutputCacheRead:'Token 勾稽差异（字段完整时）', webSearchQuotaRate:'web_search 402 任务占比' }
  let report = '# BioWorkbench v0.4 Step-5 High A/B 实验报告\n\n本报告由 `scripts/analyze-step5-v4.mjs` 从原始会话复核数据与六领域独立评分生成。执行成功、回答正确与最终任务完成严格分开；任务完成要求回答完全满足标准且证据完整。\n\n| 指标 | A 组 原生 ToolUniverse | B 组 BioWorkbench |\n|---|---:|---:|\n'
  for (const [key, label] of Object.entries(metricLabels)) report += `| ${label} | ${groups.native[key]} | ${groups.bioworkbench[key]} |\n`
  report += `| 缓存读取部分和（已知会话） | ${groups.native.tokenCoverage.cacheReadTokens.partialSum} | ${groups.bioworkbench.tokenCoverage.cacheReadTokens.partialSum} |\n`
  report += `| 缓存读取完整会话数 | ${groups.native.tokenCoverage.cacheReadTokens.knownCount}/60 | ${groups.bioworkbench.tokenCoverage.cacheReadTokens.knownCount}/60 |\n`
  report += '\n## 口径与限制\n\n- 每组 60 个独立会话，任务输入相同；原始日志确认主模型均为 `stepfun/step-5`、High。\n- `execSuccessRate` 只表示至少一个专用数据库工具正常返回，不代表科研答案正确。\n- `taskSuccessRate` 来自逐题科研评审，要求 `answerStatus=correct` 且证据完整；部分正确不计成功。\n- 每个 session ID/path 均唯一，且原始首条问题、Step-5 High 请求、assistant 模型、完成状态与任务逐条匹配；只统计首个 turn 并要求其 completed，首 turn 后的消息不纳入。\n- Token 全部从同一原始 turn 的 assistant usage 重算，并与 verified 总量逐条核对。任一必要字段缺失时完整总量为 null，同时给出 knownCount/partialSum；真实 0 与未上报严格区分。字段完整时校验 total=input+output+cacheRead，勾稽差异单列。\n- `web_search` 的 DeepSeek 402 单独记录，主模型并未因此中断；不得将其误判为主模型配额失败。\n- 本轮每组首轮全量一次，代表性重复实验单独报告；不能据此声称统计显著或因果优势。\n- 六领域评审为基于任务标准、实际工具结果和公开来源的结构化复核，低置信度或无法核验项不计完全正确。\n'
  writeFileSync(outDir + 'REPORT.md', report)
  console.log(JSON.stringify(groups, null, 2))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()

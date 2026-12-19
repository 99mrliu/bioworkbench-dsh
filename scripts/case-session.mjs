const scientificName = name => /^[A-Za-z0-9]+_/.test(name) && !/^bioworkbench_|^web_|^read_|^write_|^shell_|^file_|^list_|^search_|^run_|^update_|^request_|^mcp__|^todo_/.test(name)
const textContent = content => typeof content === 'string' ? content : (content ?? []).map(c => c.text ?? '').join('\n')

function redactString(value) {
  return value
    .replace(/([?&](?:token|api[_-]?key|apikey|key|access[_-]?token|authorization)=)[^\s&]+/gi, '$1[redacted]')
    .replace(/\bBearer\s+(?!\[redacted\])[A-Za-z0-9._~+\/-]{6,}/gi, 'Bearer [redacted]')
    .replace(/\bsk-[A-Za-z0-9_-]{6,}/g, '[redacted]')
    .replace(/("(?:token|api[_-]?key|apikey|x-api-key|authorization|secret|password|credentials?|sessionToken|accessToken|refreshToken|idToken|authToken|access_token|refresh_token|id_token|clientSecret|client_secret)"\s*:\s*")[^"]*/gi, '$1[redacted]')
    .replace(/(\b(?:api[_-]?key|access[_-]?token|authorization|secret|password)\s*[=:]\s*)(?!\[redacted\])[^\s,;&]+/gi, '$1[redacted]')
}

export function redact(value) {
  if (typeof value === 'string') return redactString(value)
  if (Array.isArray(value)) return value.map(redact)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, /^(?:token|api[_-]?key|apikey|x-api-key|authorization|secret|password|credentials?|sessionToken|accessToken|refreshToken|idToken|authToken|access_token|refresh_token|id_token|clientSecret|client_secret|.*_(?:token|key|secret|password))$/i.test(key) ? '[redacted]' : redact(item)]))
  return value
}

export function safeError(error) {
  return redactString(String(error)).slice(0, 300)
}

function structuredFailureValue(value, depth = 0) {
  if (depth > 8 || value == null) return false
  if (Array.isArray(value)) return value.some(item => structuredFailureValue(item, depth + 1))
  if (typeof value !== 'object') return false
  const status = Number(value.http_status ?? value.status_code ?? value.statusCode ?? value.status)
  const falseFlag = flag => flag === false || (typeof flag === 'string' && flag.toLowerCase() === 'false')
  if (value.error || (Array.isArray(value.errors) ? value.errors.length : value.errors)) return true
  if (falseFlag(value.success) || falseFlag(value.ok)) return true
  if (typeof value.status === 'string' && ['error', 'failed', 'failure'].includes(value.status.toLowerCase())) return true
  if (Number.isFinite(status) && status >= 400) return true
  return ['data', 'result', 'response', 'payload', 'body'].some(key => structuredFailureValue(value[key], depth + 1))
}

function structuredFailure(raw) {
  try { return structuredFailureValue(JSON.parse(raw)) } catch {}
  return /^(Error:|Error executing|Tool execution failed)|HTTP\s+(?:4\d\d|5\d\d)|Insufficient Balance/i.test(raw)
}

function tokenSums(messages) {
  const sum = key => messages.length && messages.every(e => e.data?.usage?.[key] != null) ? messages.reduce((total, e) => total + Number(e.data.usage[key]), 0) : null
  return {
    inputTokens: sum('inputTokens'),
    outputTokens: sum('outputTokens'),
    cacheReadTokens: sum('cacheReadTokens'),
    cacheWriteTokens: sum('cacheWriteTokens'),
    totalTokens: sum('totalTokens'),
  }
}

export function inspectEvents(allEvents, expectedQuestion) {
  const endIndex = allEvents.findIndex(e => e.type === 'turn/end')
  const events = endIndex >= 0 ? allEvents.slice(0, endIndex + 1) : allEvents
  const question = events.find(e => e.type === 'user/message')?.data?.content?.find(c => c.type === 'text')?.text ?? ''
  if (question !== expectedQuestion) throw new Error('session question does not match case')
  const calls = events.filter(e => e.type === 'tool/call')
  const results = events.filter(e => e.type === 'tool/result')
  const callIdCounts = new Map()
  for (const call of calls) {
    const id = call.data?.callId
    if (id) callIdCounts.set(id, (callIdCounts.get(id) ?? 0) + 1)
  }
  const trace = calls.map((event, index) => {
    const data = event.data ?? {}
    const callId = data.callId ?? null
    const name = data.name ?? data.call?.name ?? ''
    const matches = callId ? results.filter(r => r.data?.message?.toolCallId === callId) : []
    const matchStatus = !callId ? 'missing-call-id' : callIdCounts.get(callId) > 1 ? 'duplicate-call-id' : matches.length === 1 ? 'matched' : matches.length ? 'duplicate-result' : 'missing-result'
    const result = matchStatus === 'matched' ? matches[0] : null
    const raw = result ? textContent(result.data?.message?.content) : ''
    const safeRaw = redactString(raw)
    let args = data.arguments ?? data.call?.arguments ?? ''
    try { args = typeof args === 'string' ? JSON.parse(args) : args } catch {}
    const scientific = scientificName(name)
    let success = null
    if (scientific && matchStatus === 'matched') success = Boolean(raw) && !result.data?.message?.isError && !structuredFailure(raw)
    return {
      index: index + 1,
      observedAt: event.time ? new Date(event.time).toISOString() : null,
      callId,
      name,
      arguments: args,
      scientific,
      matchStatus,
      isError: result ? Boolean(result.data?.message?.isError) : null,
      success,
      result: safeRaw.length > 250000 ? safeRaw.slice(0, 250000) : safeRaw,
      resultTruncated: safeRaw.length > 250000,
    }
  })
  const messages = events.filter(e => e.type === 'assistant/message')
  const mainHigh = events.some(e => {
    const config = e.type === 'request/header' ? e.data?.header?.config : null
    return config?.provider === 'stepfun' && config?.model === 'step-5' && config?.reasoningEffort === 'high'
  })
  const scientific = trace.filter(t => t.scientific)
  const result = {
    end: endIndex >= 0 ? events[endIndex].data?.reason?.kind ?? null : null,
    answer: textContent(messages.at(-1)?.data?.message?.content),
    models: [...new Set(messages.map(e => `${e.data?.message?.source?.provider ?? ''}/${e.data?.message?.source?.model ?? ''}`))],
    reasoningHigh: mainHigh,
    discoveryUsed: trace.some(t => /bioworkbench_(find_tools|status)/.test(t.name)),
    dynamicLoadUsed: trace.some(t => /^bioworkbench_(load|unload)/.test(t.name)),
    executedTools: [...new Set(scientific.map(t => t.name))],
    scientificToolCalls: scientific.length,
    successfulScientificCalls: scientific.filter(t => t.success === true).length,
    failedScientificCalls: scientific.filter(t => t.success === false).length,
    unknownScientificCalls: scientific.filter(t => t.success == null).length,
    postFirstTurnAssistantMessages: endIndex >= 0 ? allEvents.slice(endIndex + 1).filter(e => e.type === 'assistant/message').length : 0,
    trace,
    ...tokenSums(messages),
  }
  return redact(result)
}

// Phase B3: 读取真实 DSH 会话日志，测量真实 Token 消耗（非序列化字节估算）。
// 用法: node scripts/measure-tokens.mjs [sessionDirPath]
// 无参数时扫描最近会话，找含 bioworkbench 工具调用者。
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { zstdDecompressSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const SESSIONS_ROOT = process.env.HOME + '/.dsh/sessions'
const outDir = new URL('../artifacts/', import.meta.url).pathname

function readSessionLog(dir) {
  const file = join(dir, 'session.v4.jsonl.zstd')
  if (!existsSync(file)) return null
  const buf = readFileSync(file)
  // 会话日志为多帧 zstd；Node 单帧解码只读 header，需按帧边界切片逐帧解码。
  const offs = []
  for (let i = 0; i + 4 <= buf.length; i++) if (buf[i] === 0x28 && buf[i+1] === 0xb5 && buf[i+2] === 0x2f && buf[i+3] === 0xfd) offs.push(i)
  let text = ''
  for (let k = 0; k < offs.length; k++) {
    const start = offs[k]; const end = k + 1 < offs.length ? offs[k+1] : buf.length
    try { text += zstdDecompressSync(buf.slice(start, end)).toString('utf8') } catch { /* false magic inside data */ }
  }
  return text.split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
}

function* walkSessions(root) {
  for (const proj of readdirSync(root, { withFileTypes: true })) {
    if (!proj.isDirectory()) continue
    const pdir = join(root, proj.name)
    for (const sess of readdirSync(pdir, { withFileTypes: true })) {
      if (sess.isDirectory()) yield join(pdir, sess.name)
    }
  }
}

function measure(dir, events) {
  const m = { sessionDir: dir, sessionId: dir.split('/').pop(), requestHeaders: [], assistantUsage: [], toolCalls: [], systemMessages: 0, toolResults: 0 }
  for (const ev of events) {
    const d = ev.data ?? {}
    if (ev.type === 'request/header') {
      const tools = d.header?.tools ?? []
      m.requestHeaders.push({ seq: ev.seq, reason: d.reason, toolCount: tools.length, toolsJsonBytes: Buffer.byteLength(JSON.stringify(tools), 'utf8') })
    } else if (ev.type === 'request/context') {
      m.contextWindow = d.contextWindow
      m.provider = d.provider; m.model = d.model
    } else if (ev.type === 'assistant/message' || ev.type === 'assistant/attempt') {
      if (d.usage) m.assistantUsage.push({ seq: ev.seq, turn: d.turn, step: d.step, ...d.usage })
    } else if (ev.type === 'tool/call') {
      m.toolCalls.push({ seq: ev.seq, name: d.name })
    } else if (ev.type === 'tool/result') {
      m.toolResults++
    } else if (ev.type === 'system/message') {
      m.systemMessages++
    }
  }
  const sum = (k) => m.assistantUsage.reduce((a, u) => a + (u[k] ?? 0), 0)
  m.totals = { inputTokens: sum('inputTokens'), outputTokens: sum('outputTokens'), totalTokens: sum('totalTokens'), cacheReadTokens: sum('cacheReadTokens'), cacheWriteTokens: sum('cacheWriteTokens'), reasoningTokens: sum('reasoningTokens') }
  m.assistantCallCount = m.assistantUsage.length
  m.bioworkbenchToolsUsed = [...new Set(m.toolCalls.filter(c => /bioworkbench|UniProt|PubMed|ChEMBL|Reactome|Monarch|ARCHS4|AFND/i.test(c.name)).map(c => c.name))]
  return m
}

let targetDir = process.argv[2]
let events = null
if (!targetDir) {
  // 找最近含 bioworkbench 工具调用的会话
  const dirs = [...walkSessions(SESSIONS_ROOT)].filter(d => existsSync(join(d, 'session.v4.jsonl.zstd'))).sort((a, b) => statSync(join(b, 'session.v4.jsonl.zstd')).mtimeMs - statSync(join(a, 'session.v4.jsonl.zstd')).mtimeMs)
  for (const dir of dirs.slice(0, 120)) {
    const evs = readSessionLog(dir)
    if (!evs) continue
    if (evs.some(e => e.type === 'tool/call' && /bioworkbench/i.test(e.data?.name ?? ''))) { targetDir = dir; events = evs; break }
  }
} else {
  events = readSessionLog(targetDir)
}
if (!events) { console.error('no session with bioworkbench tool calls found'); process.exit(1) }

const m = measure(targetDir, events)
// projcache 组件分解
const proj = process.env.HOME + `/ .dsh/storages/session_projcache/sessions/${m.sessionId}.json`.replace('/ ', '/')
if (existsSync(proj)) {
  try {
    const pc = JSON.parse(readFileSync(proj, 'utf8'))
    const rows = pc.record?.rows ?? {}
    m.contextBreakdown = pc.record?.contextBreakdown ?? pc.contextBreakdown ?? null
    m.tokenMeasurement = pc.record?.tokenMeasurement ?? null
  } catch {}
}
writeFileSync(outDir + 'token-measurement.json', JSON.stringify(m, null, 2))
console.log(JSON.stringify({ sessionId: m.sessionId, model: m.model, totals: m.totals, assistantCallCount: m.assistantCallCount, requestHeaders: m.requestHeaders, bioworkbenchToolsUsed: m.bioworkbenchToolsUsed, contextBreakdown: m.contextBreakdown }, null, 2))
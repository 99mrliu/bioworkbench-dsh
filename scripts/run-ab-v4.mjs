// v0.4 A/B 真实 Agent 对照驱动器：A=原生 ToolUniverse Compact MCP（bw-v4-native），B=BioWorkbench v0.3（bw-v4）。
// 每任务独立会话，发送自然语言问题（不指定插件），读多帧 zstd 会话日志地面真相。
// 用法: node scripts/run-ab-v4.mjs <group:native|bioworkbench> <url-with-token> [--only=ids] [--limit=N] [--timeout-sec=180]
import puppeteer from 'puppeteer-core'
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { zstdDecompressSync } from 'node:zlib'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { captureRightWorkbench } from './capture-workbench.mjs'

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const group = process.argv[2]
const url = process.argv[3]
if (!group || !url) { console.error('usage: node scripts/run-ab-v4.mjs <group> <url> [--only] [--limit] [--timeout-sec]'); process.exit(2) }
const root = new URL('../', import.meta.url).pathname
const outDir = root + `artifacts/v4/${group}/`
mkdirSync(outDir, { recursive: true })
const only = (process.argv.find(a => a.startsWith('--only='))?.split('=')[1] ?? '').split(',').filter(Boolean)
const limit = Number(process.argv.find(a => a.startsWith('--limit='))?.split('=')[1] ?? 0)
const timeoutSec = Number(process.argv.find(a => a.startsWith('--timeout-sec='))?.split('=')[1] ?? 180)
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

const SESSIONS_ROOT = join(homedir(), '.dsh', 'sessions')
function listSessionLogs(dir) {
  const out = []; let entries = []
  try { entries = readdirSync(dir, { withFileTypes: true }) } catch { return out }
  for (const e of entries) { const p = join(dir, e.name); if (e.isDirectory()) out.push(...listSessionLogs(p)); else if (e.name === 'session.v4.jsonl.zstd') { try { out.push({ path: p, mtime: statSync(p).mtimeMs }) } catch {} } }
  return out
}
function decodeZstdJsonl(path) {
  const buf = readFileSync(path); const offs = []
  for (let i = 0; i + 4 <= buf.length; i++) if (buf[i] === 0x28 && buf[i + 1] === 0xb5 && buf[i + 2] === 0x2f && buf[i + 3] === 0xfd) offs.push(i)
  const lines = []
  for (let k = 0; k < offs.length; k++) { const s = offs[k], e = k + 1 < offs.length ? offs[k + 1] : buf.length; try { lines.push(...zstdDecompressSync(buf.subarray(s, e)).toString('utf8').split('\n').filter(Boolean)) } catch {} }
  return lines
}
const isDiscovery = (n) => /find_tools|grep_tools|list_tools|bioworkbench_find_tools|bioworkbench_status/.test(n)
const isLoader = (n) => /^bioworkbench_(load|unload)/.test(n) || n === 'skill'
function analyzeSession(sinceMs, question) {
  const logs = listSessionLogs(SESSIONS_ROOT).filter(l => l.mtime >= sinceMs - 5000).sort((a, b) => b.mtime - a.mtime)
  for (const log of logs.slice(0, 6)) {
    const lines = decodeZstdJsonl(log.path)
    if (question && !lines.some(l => l.includes(question.slice(0, 20)))) continue
    const calls = []; const results = []; let usage = null
    for (const l of lines) {
      let e; try { e = JSON.parse(l) } catch { continue }
      const t = e.type ?? ''; const d = e.data ?? {}
      if (t.includes('tool/call')) {
        const name = d.call?.name ?? d.name ?? ''
        let real = name
        const argStr = d.call?.arguments ?? d.arguments
        if (argStr) { try { const a = typeof argStr === 'string' ? JSON.parse(argStr) : argStr; if (a?.tool_name) real = a.tool_name; else if (a?.name && /execute_tool/.test(name)) real = a.name } catch {} }
        calls.push({ name, real })
      }
      if (t.includes('tool/result')) { const isErr = d.result?.isError ?? d.isError ?? false; results.push({ name: d.result?.name ?? d.name ?? '', isError: Boolean(isErr) }) }
      const u = d.usage ?? d.tokenUsage ?? (e.usage)
      if (u) usage = u
    }
    if (!calls.length) continue
    const quotaExceeded = lines.some(l => /Insufficient Balance|"QUOTA"|status":402/.test(l))
    return {
      sessionPath: log.path,
      quotaExceeded,
      usedAnyTool: calls.length > 0,
      discoveryUsed: calls.some(c => isDiscovery(c.name)),
      discoveryCalls: [...new Set(calls.filter(c => isDiscovery(c.name)).map(c => c.name))],
      executedTools: [...new Set(calls.filter(c => c.real && !isDiscovery(c.name) && !isLoader(c.name)).map(c => c.real))],
      toolResultOk: results.filter(r => !r.isError).length,
      toolResultError: results.filter(r => r.isError).length,
      usage,
    }
  }
  return null
}
// 可追溯标识符（PMID/UniProt/PDB/GSE/Ensembl/ChEMBL/Reactome/DOI/HGNC 等）
const EVIDENCE_RE = /PMID:?\s*\d{5,8}|\bP\d{5}\b|\b[0-9][A-Z0-9]{3}\b|GSE\d{3,6}|ENSG\d{6,}|CHEMBL\d+|HGNC:\d+|R-[A-Z]{2}-\d+|10\.\d{4,9}\/|\bE-[A-Z]+-\d+\b/i
function anchorOf(task) {
  const m = (task.expected_result + ' ' + task.verification).match(/\bP\d{5}\b|ENSG\d{6,}|GSE\d{3,6}|CHEMBL\d+|hsa\d{5}|1TUP|34265849|rs334/i)
  return m ? m[0] : null
}

let tasks = readFileSync(root + 'benchmark/v4/tasks.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l))
if (only.length) tasks = tasks.filter(t => only.includes(t.task_id))
if (limit > 0) tasks = tasks.slice(0, limit)

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--window-size=1440,900'] })
const summary = { group, generatedAt: new Date().toISOString(), url, total: tasks.length, results: [] }

for (const task of tasks) {
  const report = { task_id: task.task_id, domain: task.domain, difficulty: task.difficulty, group }
  const taskStart = Date.now()
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  const bodyText = () => page.evaluate(() => document.body.innerText)
  const clickText = (t) => page.evaluate((x) => { const el = [...document.querySelectorAll('button')].find(e => (e.textContent || '').includes(x) || (e.getAttribute('aria-label') || '').includes(x)); if (el) { el.click(); return true } return false }, t)
  try {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 })
    await sleep(4000)
    await clickText('继续'); await sleep(800)
    await page.evaluate(() => { const b = document.querySelector('[contenteditable="true"], textarea'); if (b) b.focus() })
    await page.keyboard.type(task.question, { delay: 1 })
    await sleep(400)
    await clickText('发送消息')
    let text = ''
    const deadline = Date.now() + timeoutSec * 1000
    while (Date.now() < deadline) {
      await sleep(2500)
      text = await bodyText()
      const running = await page.evaluate(() => [...document.querySelectorAll('button')].some(b => /停止|Stop/.test(b.textContent || '')))
      if (!running && text.length > 40 && !/深度求索中|运行中|思考中/.test(text)) break
    }
    report.durationSec = Math.round((Date.now() - taskStart) / 1000)
    const analysis = analyzeSession(taskStart, task.question)
    if (analysis) {
      report.sessionPath = analysis.sessionPath
      report.quotaExceeded = analysis.quotaExceeded ?? false
      report.usedAnyTool = analysis.usedAnyTool
      report.discoveryUsed = analysis.discoveryUsed
      report.discoveryCalls = analysis.discoveryCalls
      report.executedTools = analysis.executedTools
      report.toolResultOk = analysis.toolResultOk
      report.toolResultError = analysis.toolResultError
      report.usage = analysis.usage ?? null
    } else {
      report.usedAnyTool = false; report.discoveryUsed = false; report.executedTools = []
    }
    // 相关工具命中（relevant_tools 或其前缀出现在执行的工具名中）
    const rel = task.relevant_tools ?? []
    const hitTools = rel.filter(rt => (report.executedTools ?? []).some(ex => ex.toLowerCase() === rt.toLowerCase() || ex.toLowerCase().includes(rt.toLowerCase().split('_')[0].toLowerCase())))
    report.relevantToolHit = hitTools.length > 0
    report.hitTools = hitTools
    // 证据：最终回答含可追溯标识符
    report.evidenceInAnswer = EVIDENCE_RE.test(text)
    const anchor = anchorOf(task)
    report.anchor = anchor
    report.anchorHit = anchor ? text.includes(anchor) : null
    report.hasError = /处理失败|INVALID_|execution_failed|错误:/i.test(text)
    report.needsCredentials = /credential|api.?key|unauthorized|401/i.test(text)
    // 三层判定
    report.retrievalSuccess = Boolean(report.discoveryUsed)
    report.execSuccess = (report.toolResultOk ?? 0) > 0
    report.taskSuccess = Boolean(report.execSuccess && report.evidenceInAnswer)
    if (report.quotaExceeded) report.status = 'quota-exceeded'
    else if (report.needsCredentials) report.status = 'needs-credentials'
    else if (report.taskSuccess) report.status = 'ok'
    else if (report.execSuccess && !report.evidenceInAnswer) report.status = 'exec-ok-no-evidence'
    else if (report.discoveryUsed && !report.execSuccess) report.status = 'exec-failed'
    else if (!report.discoveryUsed && report.usedAnyTool) report.status = 'no-discovery'
    else if (!report.usedAnyTool) report.status = 'no-tool-called'
    else report.status = 'no-evidence'
    report.responseChars = text.length
    await captureRightWorkbench(page, outDir + task.task_id + '.png')
    writeFileSync(outDir + task.task_id + '.txt', text)
    console.log(`${task.task_id} [${report.status}] discovery=${report.discoveryUsed} exec=${report.toolResultOk ?? 0} relHit=${report.relevantToolHit} evid=${report.evidenceInAnswer} anchor=${report.anchorHit}`)
  } catch (e) {
    report.status = 'driver-error'; report.error = String(e).slice(0, 300)
    console.error(`${task.task_id} driver-error`, String(e).slice(0, 120))
  } finally {
    writeFileSync(outDir + task.task_id + '.json', JSON.stringify(report, null, 2))
    summary.results.push(report)
    await page.close()
  }
}

const n = Math.max(1, summary.results.length)
const rate = (f) => +(summary.results.filter(f).length / n).toFixed(3)
summary.metrics = {
  anyToolCallRate: rate(r => r.usedAnyTool),
  retrievalSuccessRate: rate(r => r.retrievalSuccess),
  relevantToolHitRate: rate(r => r.relevantToolHit),
  execSuccessRate: rate(r => r.execSuccess),
  taskSuccessRate: rate(r => r.taskSuccess),
  evidenceRate: rate(r => r.evidenceInAnswer),
  anchorHitRate: rate(r => r.anchorHit === true),
}
const byStatus = {}
for (const r of summary.results) byStatus[r.status] = (byStatus[r.status] ?? 0) + 1
summary.byStatus = byStatus
writeFileSync(outDir + 'summary.json', JSON.stringify(summary, null, 2))
// 逐任务 JSONL + CSV
writeFileSync(outDir + 'results.jsonl', summary.results.map(r => JSON.stringify(r)).join('\n') + '\n')
const csvHead = 'task_id,domain,difficulty,status,usedAnyTool,retrievalSuccess,relevantToolHit,execSuccess,taskSuccess,evidenceInAnswer,anchorHit,toolResultOk,toolResultError,durationSec\n'
writeFileSync(outDir + 'results.csv', csvHead + summary.results.map(r => [r.task_id, r.domain, r.difficulty, r.status, r.usedAnyTool, r.retrievalSuccess, r.relevantToolHit, r.execSuccess, r.taskSuccess, r.evidenceInAnswer, r.anchorHit, r.toolResultOk ?? 0, r.toolResultError ?? 0, r.durationSec ?? ''].join(',')).join('\n') + '\n')
console.log('DONE', group, JSON.stringify(summary.metrics), JSON.stringify(byStatus))
await browser.close()

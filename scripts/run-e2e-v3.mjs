// Phase 6: 真实 DeepSeek Harness Agent 端到端科研任务（驱动真实 Web UI 的 Agent 循环，非直接函数调用）。
// 用法: node scripts/run-e2e-v3.mjs <dsh-web-url> [--only=e2e-01,e2e-02] [--limit=N] [--timeout-sec=180]
// 每个任务开一个全新会话，发送自然语言科研任务，等待 Agent 完成，记录：是否主动用插件、加载/执行了哪些工具、证据信号、状态。
import puppeteer from 'puppeteer-core'
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { zstdDecompressSync } from 'node:zlib'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { captureRightWorkbench } from './capture-workbench.mjs'

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const url = process.argv[2]
if (!url) { console.error('usage: node scripts/run-e2e-v3.mjs <dsh-web-url> [--only=ids] [--limit=N] [--timeout-sec=180]'); process.exit(2) }
const root = new URL('../', import.meta.url).pathname
const outDir = root + 'artifacts/e2e-v3/'
mkdirSync(outDir, { recursive: true })
const only = (process.argv.find(a => a.startsWith('--only='))?.split('=')[1] ?? '').split(',').filter(Boolean)
const limit = Number(process.argv.find(a => a.startsWith('--limit='))?.split('=')[1] ?? 0)
const timeoutSec = Number(process.argv.find(a => a.startsWith('--timeout-sec='))?.split('=')[1] ?? 180)
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

// 从真实会话日志（多帧 zstd）解析 Agent 的地面真相行为：skill 触发、find/load、真实工具执行与结果。
const SESSIONS_ROOT = join(homedir(), '.dsh', 'sessions')
function listSessionLogs(dir) {
  const out = []
  let entries = []
  try { entries = readdirSync(dir, { withFileTypes: true }) } catch { return out }
  for (const e of entries) {
    const p = join(dir, e.name)
    if (e.isDirectory()) out.push(...listSessionLogs(p))
    else if (e.name === 'session.v4.jsonl.zstd') { try { out.push({ path: p, mtime: statSync(p).mtimeMs }) } catch {} }
  }
  return out
}
function decodeZstdJsonl(path) {
  const buf = readFileSync(path)
  const offs = []
  for (let i = 0; i + 4 <= buf.length; i++) if (buf[i] === 0x28 && buf[i + 1] === 0xb5 && buf[i + 2] === 0x2f && buf[i + 3] === 0xfd) offs.push(i)
  const lines = []
  for (let k = 0; k < offs.length; k++) { const s = offs[k], e = k + 1 < offs.length ? offs[k + 1] : buf.length; try { lines.push(...zstdDecompressSync(buf.subarray(s, e)).toString('utf8').split('\n').filter(Boolean)) } catch {} }
  return lines
}
function analyzeSession(sinceMs, question) {
  const logs = listSessionLogs(SESSIONS_ROOT).filter(l => l.mtime >= sinceMs - 5000).sort((a, b) => b.mtime - a.mtime)
  for (const log of logs.slice(0, 6)) {
    const lines = decodeZstdJsonl(log.path)
    if (question && !lines.some(l => l.includes(question.slice(0, 20)))) continue
    const calls = []; const results = []
    for (const l of lines) {
      let e; try { e = JSON.parse(l) } catch { continue }
      const t = e.type ?? ''; const d = e.data ?? {}
      if (t.includes('tool/call')) calls.push(d.call?.name ?? d.name ?? '')
      if (t.includes('tool/result')) { const isErr = d.result?.isError ?? d.isError ?? (/error|失败|failed/i.test(JSON.stringify(d).slice(0, 200)) && !/\"ok\":true/.test(d)); results.push({ name: d.result?.name ?? d.name ?? '', isError: Boolean(isErr) }) }
    }
    if (!calls.length) continue
    return {
      sessionPath: log.path,
      skillTriggered: calls.some(c => c === 'skill'),
      usedStatus: calls.includes('bioworkbench_status'),
      usedFindTools: calls.includes('bioworkbench_find_tools'),
      usedLoadTools: calls.includes('bioworkbench_load_tools'),
      usedPlugin: calls.some(c => /^bioworkbench_/.test(c)),
      executedTools: [...new Set(calls.filter(c => c && !/^bioworkbench_/.test(c) && c !== 'skill'))],
      toolResultOk: results.filter(r => !r.isError).length,
      toolResultError: results.filter(r => r.isError).length,
    }
  }
  return null
}

let tasks = JSON.parse(readFileSync(root + 'benchmark/e2e-tasks.json', 'utf8'))
if (only.length) tasks = tasks.filter(t => only.includes(t.id))
if (limit > 0) tasks = tasks.slice(0, limit)

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--window-size=1440,900'] })
const summary = { generatedAt: new Date().toISOString(), url, total: tasks.length, results: [] }

for (const task of tasks) {
  const report = { id: task.id, category: task.category, lang: task.lang, question: task.question, expectDomains: task.expectDomains, evidenceSignal: task.evidenceSignal, minSteps: task.minSteps }
  const taskStart = Date.now()
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  page.on('pageerror', e => { report.pageError = String(e).slice(0, 200) })
  const bodyText = () => page.evaluate(() => document.body.innerText)
  const clickText = (t) => page.evaluate((x) => { const el = [...document.querySelectorAll('button')].find(e => (e.textContent || '').includes(x) || (e.getAttribute('aria-label') || '').includes(x)); if (el) { el.click(); return true } return false }, t)
  try {
    // 新会话：进入 URL（DSH Web 默认开新会话）后发送任务
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 })
    await sleep(4000)
    await clickText('继续')
    await sleep(800)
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
    // 地面真相：读该任务的会话日志，解析 skill/find/load/真实工具执行与结果（不靠 UI 文本猜）。
    const analysis = analyzeSession(taskStart, task.question)
    if (analysis) {
      report.sessionPath = analysis.sessionPath
      report.skillTriggered = analysis.skillTriggered
      report.usedStatus = analysis.usedStatus
      report.usedPlugin = analysis.usedPlugin
      report.usedFindTools = analysis.usedFindTools
      report.usedLoadTools = analysis.usedLoadTools
      report.executedTools = analysis.executedTools
      report.toolResultOk = analysis.toolResultOk
      report.toolResultError = analysis.toolResultError
    } else {
      report.usedPlugin = /bioworkbench/i.test(text)
      report.usedFindTools = text.includes('bioworkbench_find_tools')
      report.usedLoadTools = text.includes('bioworkbench_load_tools')
    }
    report.evidenceFound = task.evidenceSignal ? new RegExp(task.evidenceSignal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(text) : false
    report.hasError = /处理失败|INVALID_|INVALID |execution_failed|错误:/i.test(text)
    report.emptyOrNoResult = /没有.*结果|0 个候选|no results|未找到/i.test(text)
    // 状态判定（真实成功 / 需凭据 / 外部或执行失败 / 未用插件 / 无证据 / 未验证）
    if (report.hasError && /credential|api.?key|unauthorized|401/i.test(text)) report.status = 'needs-credentials'
    else if (analysis && analysis.usedPlugin && analysis.executedTools.length > 0 && analysis.toolResultOk > 0) report.status = 'ok'
    else if (report.evidenceFound && report.usedPlugin) report.status = 'ok'
    else if (report.hasError || (analysis && analysis.toolResultError > 0)) report.status = 'external-or-exec-failure'
    else if (analysis && !analysis.usedPlugin) report.status = 'plugin-not-used'
    else report.status = 'no-evidence'
    report.responseChars = text.length
    await captureRightWorkbench(page, outDir + task.id + '.png')
    writeFileSync(outDir + task.id + '.txt', text)
    console.log(`${task.id} [${report.status}] plugin=${report.usedPlugin} find=${report.usedFindTools} load=${report.usedLoadTools} evidence=${report.evidenceFound}`)
  } catch (e) {
    report.status = 'driver-error'; report.error = String(e).slice(0, 300)
    console.error(`${task.id} driver-error`, String(e).slice(0, 120))
  } finally {
    writeFileSync(outDir + task.id + '.json', JSON.stringify(report, null, 2))
    summary.results.push(report)
    await page.close()
  }
}

const byStatus = {}
for (const r of summary.results) byStatus[r.status] = (byStatus[r.status] ?? 0) + 1
summary.byStatus = byStatus
summary.okCount = summary.results.filter(r => r.status === 'ok').length
summary.pluginUseRate = +(summary.results.filter(r => r.usedPlugin).length / Math.max(1, summary.results.length)).toFixed(3)
writeFileSync(outDir + 'summary.json', JSON.stringify(summary, null, 2))
console.log('DONE', JSON.stringify(byStatus), 'ok=' + summary.okCount + '/' + summary.total, 'pluginUseRate=' + summary.pluginUseRate)
await browser.close()

// DSH_LOG=<launch-log> node scripts/run-cases-v4.mjs [--only=case-id] [--timeout-sec=900]
import puppeteer from 'puppeteer-core'
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { zstdDecompressSync } from 'node:zlib'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { inspectEvents, safeError } from './case-session.mjs'
import { captureRightWorkbench } from './capture-workbench.mjs'

const root = new URL('../', import.meta.url).pathname
const outDir = root + 'artifacts/v4-cases/raw/'
mkdirSync(outDir, { recursive: true })
const logPath = process.env.DSH_LOG
const url = process.env.DSH_URL || (logPath ? readFileSync(logPath, 'utf8').match(/http:\/\/127[^\s]+token=[\w-]+/)?.[0] : null)
if (!url) throw new Error('DSH_URL or a readable DSH_LOG with a session URL is required')
const only = (process.argv.find(a => a.startsWith('--only='))?.split('=')[1] ?? '').split(',').filter(Boolean)
const timeoutSec = Number(process.argv.find(a => a.startsWith('--timeout-sec='))?.split('=')[1] ?? 900)
let cases = readFileSync(root + 'benchmark/v4/cases.jsonl', 'utf8').trim().split('\n').map(JSON.parse)
if (only.length) cases = cases.filter(c => only.includes(c.case_id))
const done = new Set()
const sleep = ms => new Promise(r => setTimeout(r, ms))

function listLogs(dir) {
  const out = []
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) out.push(...listLogs(p))
    else if (e.name === 'session.v4.jsonl.zstd') out.push({ path: p, mtime: statSync(p).mtimeMs })
  }
  return out
}
function decode(path) {
  const buf = readFileSync(path)
  const offsets = []
  for (let i = 0; i + 4 <= buf.length; i++) if (buf[i] === 0x28 && buf[i + 1] === 0xb5 && buf[i + 2] === 0x2f && buf[i + 3] === 0xfd) offsets.push(i)
  const events = []
  for (let i = 0; i < offsets.length; i++) {
    try {
      const text = zstdDecompressSync(buf.subarray(offsets[i], offsets[i + 1] ?? buf.length)).toString('utf8')
      for (const line of text.split('\n').filter(Boolean)) events.push(JSON.parse(line))
    } catch {}
  }
  return events
}
function firstQuestion(events) {
  return events.find(e => e.type === 'user/message')?.data?.content?.find(c => c.type === 'text')?.text ?? ''
}
function inspect(path, question) {
  return { sessionPath: path, observedAt: new Date().toISOString(), ...inspectEvents(decode(path), question) }
}
function findSession(question, sinceMs) {
  const candidates = listLogs(join(homedir(), '.dsh', 'sessions')).filter(l => l.mtime >= sinceMs - 5000 && !done.has(l.path)).sort((a, b) => b.mtime - a.mtime)
  for (const candidate of candidates) {
    try {
      if (firstQuestion(decode(candidate.path)) !== question) continue
      const result = inspect(candidate.path, question)
      if (result.discoveryUsed || result.end) return result
    } catch {}
  }
  return null
}

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--no-sandbox', '--window-size=1440,900'] })
const queue = cases.slice()
const summary = { generatedAt: new Date().toISOString(), total: cases.length, results: [] }
async function worker() {
  while (queue.length) {
    const item = queue.shift()
    const started = Date.now()
    const context = await browser.createBrowserContext()
    const page = await context.newPage()
    await page.setViewport({ width: 1440, height: 900 })
    const clickText = text => page.evaluate(x => {
      const el = [...document.querySelectorAll('button')].find(e => (e.textContent || '').includes(x) || (e.getAttribute('aria-label') || '').includes(x))
      if (el) { el.click(); return true }
      return false
    }, text)
    let report = { case_id: item.case_id, title: item.title, startedAt: new Date(started).toISOString() }
    try {
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 })
      await sleep(4000)
      await clickText('继续')
      await sleep(800)
      const newSessionClicked = await clickText('新建会话')
      if (newSessionClicked) await sleep(1000)
      const freshText = await page.evaluate(() => document.body.innerText)
      if (!newSessionClicked && !freshText.includes('探索未至之境')) throw new Error('fresh session unavailable')
      await page.waitForSelector('[contenteditable="true"], textarea', { visible: true, timeout: 15000 })
      await page.focus('[contenteditable="true"], textarea')
      if (!(await page.evaluate(() => document.body.innerText)).includes('step-5')) throw new Error('model mismatch')
      await page.keyboard.sendCharacter(item.question)
      await page.waitForFunction(() => [...document.querySelectorAll('button')].some(e => e.ariaLabel === '发送消息' && !e.disabled), { timeout: 15000 })
      if (!await clickText('发送消息')) throw new Error('send action unavailable')
      let analysis = null
      const deadline = Date.now() + timeoutSec * 1000
      while (Date.now() < deadline) {
        await sleep(2000)
        analysis = findSession(item.question, started)
        if (analysis?.end) break
      }
      if (!analysis) throw new Error('session not found or timed out')
      done.add(analysis.sessionPath)
      report = { ...report, ...analysis, durationSec: Math.round((Date.now() - started) / 1000) }
      report.status = report.end === 'completed' && report.models.join() === 'stepfun/step-5' && report.reasoningHigh && report.answer.trim() && report.discoveryUsed && report.dynamicLoadUsed && report.successfulScientificCalls > 0 && report.unknownScientificCalls === 0 ? 'ok' : 'incomplete'
      writeFileSync(outDir + item.case_id + '.md', report.answer)
      writeFileSync(outDir + item.case_id + '.evidence.json', JSON.stringify({ case_id: item.case_id, sessionPath: report.sessionPath, generatedAt: report.observedAt, toolVersion: 'ToolUniverse v4.2.10 / BioWorkbench v0.3.0', trace: report.trace }, null, 2))
      await captureRightWorkbench(page, outDir + item.case_id + '.png')
      console.log(item.case_id, report.status, 'calls=' + report.scientificToolCalls, 'tools=' + report.executedTools.join('|'))
    } catch (error) {
      report.status = 'driver-error'
      report.error = safeError(error)
      console.error(item.case_id, report.error)
    } finally {
      writeFileSync(outDir + item.case_id + '.json', JSON.stringify(report, null, 2))
      summary.results.push({ ...report, trace: undefined, answer: undefined })
      await context.close()
    }
  }
}
await Promise.all(Array.from({ length: Math.min(2, cases.length) }, worker))
const sessionPaths = summary.results.map(r => r.sessionPath).filter(Boolean)
if (sessionPaths.length !== summary.results.length || new Set(sessionPaths).size !== sessionPaths.length) throw new Error('case sessions are missing or not unique')
summary.models = [...new Set(summary.results.flatMap(r => r.models ?? []))]
summary.reasoningEffort = summary.results.every(r => r.reasoningHigh) ? 'high' : null
summary.turnScope = 'first turn; completed required'
summary.tokenCoverage = Object.fromEntries(['totalTokens', 'inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens'].map(key => {
  const knownCount = summary.results.filter(r => r[key] != null).length
  const partialSum = summary.results.reduce((sum, r) => sum + (Number(r[key]) || 0), 0)
  return [key, { knownCount, totalCount: summary.results.length, partialSum, value: knownCount === summary.results.length ? partialSum : null }]
}))
writeFileSync(outDir + 'summary.json', JSON.stringify(summary, null, 2))
await browser.close()
console.log('DONE', JSON.stringify(summary.results.map(r => ({ case_id: r.case_id, status: r.status }))))

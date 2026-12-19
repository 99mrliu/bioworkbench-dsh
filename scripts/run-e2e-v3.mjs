// Phase 6: 真实 DeepSeek Harness Agent 端到端科研任务（驱动真实 Web UI 的 Agent 循环，非直接函数调用）。
// 用法: node scripts/run-e2e-v3.mjs <dsh-web-url> [--only=e2e-01,e2e-02] [--limit=N] [--timeout-sec=180]
// 每个任务开一个全新会话，发送自然语言科研任务，等待 Agent 完成，记录：是否主动用插件、加载/执行了哪些工具、证据信号、状态。
import puppeteer from 'puppeteer-core'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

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

let tasks = JSON.parse(readFileSync(root + 'benchmark/e2e-tasks.json', 'utf8'))
if (only.length) tasks = tasks.filter(t => only.includes(t.id))
if (limit > 0) tasks = tasks.slice(0, limit)

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--window-size=1440,900'] })
const summary = { generatedAt: new Date().toISOString(), url, total: tasks.length, results: [] }

for (const task of tasks) {
  const report = { id: task.id, category: task.category, lang: task.lang, question: task.question, expectDomains: task.expectDomains, evidenceSignal: task.evidenceSignal, minSteps: task.minSteps }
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
    report.usedPlugin = /bioworkbench/i.test(text)
    report.usedFindTools = text.includes('bioworkbench_find_tools')
    report.usedLoadTools = text.includes('bioworkbench_load_tools')
    // 解析被动态加载并执行的真实工具名（原生工具名出现在工具调用卡片里）
    const toolCalls = await page.evaluate(() => [...document.querySelectorAll('[class*="tool"], [data-tool]')].map(e => e.getAttribute('data-tool') || e.textContent || '').filter(Boolean).slice(0, 60))
    report.toolCallHints = toolCalls.filter(t => !/bioworkbench/i.test(t)).slice(0, 10)
    report.evidenceFound = task.evidenceSignal ? new RegExp(task.evidenceSignal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(text) : false
    report.hasError = /处理失败|INVALID_|INVALID |execution_failed|错误:/i.test(text)
    report.emptyOrNoResult = /没有.*结果|0 个候选|no results|未找到/i.test(text)
    // 状态判定：真实成功 / 外部失败 / 需凭据 / 未验证
    if (report.hasError && /credential|api.?key|unauthorized|401/i.test(text)) report.status = 'needs-credentials'
    else if (report.evidenceFound && report.usedPlugin) report.status = 'ok'
    else if (report.hasError) report.status = 'external-or-exec-failure'
    else if (!report.usedPlugin) report.status = 'plugin-not-used'
    else report.status = 'no-evidence'
    report.responseChars = text.length
    await page.screenshot({ path: outDir + task.id + '.png', fullPage: true })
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

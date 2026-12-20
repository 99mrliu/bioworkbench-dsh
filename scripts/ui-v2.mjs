// BioWorkbench v0.2 live UI verification and screenshot matrix.
// Usage: node scripts/ui-v2.mjs [token-url] [--probe]
import puppeteer from 'puppeteer-core'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { captureRightWorkbench } from './capture-workbench.mjs'

const ROOT = new URL('../', import.meta.url).pathname
const OUT = `${ROOT}artifacts/screenshots/v02/`
mkdirSync(OUT, { recursive: true })
const probe = process.argv.includes('--probe')
const token = readFileSync('/tmp/bw-token.txt', 'utf8').trim()
const url = process.argv.find(arg => arg.startsWith('http')) || `http://127.0.0.1:3099/?token=${encodeURIComponent(token)}`
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--no-sandbox', '--window-size=1440,1000'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 })
const report = { steps: [], consoleErrors: [], pageErrors: [], inducedConsoleErrors: [], screenshots: [], layouts: [], interactions: {} }
let inducing = false
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const log = text => { report.steps.push(text); console.log(text) }
page.on('console', message => { if (message.type() === 'error') { const item = message.text().slice(0, 1000); (inducing ? report.inducedConsoleErrors : report.consoleErrors).push(item); console.error('CONSOLE', item.slice(0, 300)) } })
page.on('pageerror', error => { report.pageErrors.push(String(error).slice(0, 1000)); console.error('PAGEERROR', String(error).slice(0, 300)) })
const clickText = (text, selector = 'button') => page.evaluate((needle, sel) => {
  const elements = [...document.querySelectorAll(sel)].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 })
  const element = elements.find(el => (el.textContent || '').trim() === needle) || elements.find(el => (el.textContent || '').includes(needle) || (el.getAttribute('aria-label') || '').includes(needle) || (el.getAttribute('title') || '').includes(needle))
  if (!element) return false
  element.click(); return true
}, text, selector)
const setInput = async (selector, value) => page.evaluate((sel, next) => {
  const input = document.querySelector(sel)
  if (!input) return false
  const prototype = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(prototype, 'value').set.call(input, next)
  input.dispatchEvent(new Event('input', { bubbles: true }))
  return true
}, selector, value)
const shot = async name => { await captureRightWorkbench(page, `${OUT}${name}.png`); report.screenshots.push(`${name}.png`); log(`screenshot ${name}.png`) }
const scrollTo = async (selector, last = false) => { await page.evaluate((sel, useLast) => { const items = [...document.querySelectorAll(sel)]; const element = useLast ? items.at(-1) : items[0]; element?.scrollIntoView({ block: 'center', behavior: 'instant' }) }, selector, last); await sleep(250) }
const nav = async view => {
  const found = await page.evaluate(key => { const button = document.querySelector(`.bw [data-bw-nav="${key}"]`); if (!button) return false; button.click(); return true }, view)
  if (!found) throw new Error(`Navigation not found: ${view}`)
  await page.waitForSelector(`.bw [data-view="${view}"]`, { timeout: 15000 })
  await sleep(900)
}
const audit = async (view, scenario) => {
  const metrics = await page.evaluate(() => {
    const root = document.querySelector('.bw')
    const shell = root?.querySelector('.bw-shell')
    const content = root?.querySelector('.bw-content')
    const current = root?.querySelector('[data-view]')
    if (!root || !shell || !content) return null
    return { width: Math.round(root.getBoundingClientRect().width), shellClient: shell.clientWidth, shellScroll: shell.scrollWidth, contentClient: content.clientWidth, contentScroll: content.scrollWidth, view: current?.getAttribute('data-view'), height: Math.round(root.getBoundingClientRect().height), textLength: current?.innerText.length || 0 }
  })
  if (metrics) report.layouts.push({ view, scenario, ...metrics, overflow: metrics.shellScroll > metrics.shellClient + 2 || metrics.contentScroll > metrics.contentClient + 2 })
}

try {
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(2800)
  if (await clickText('继续')) { log('dismissed continue dialog'); await sleep(1000) }
  await clickText('打开右侧边栏') || await clickText('Open right sidebar')
  await sleep(600)
  log(`BioWorkbench tab clicked: ${await clickText('BioWorkbench')}`)
  await page.waitForSelector('.bw', { timeout: 20000 })
  await sleep(1200)
  if (probe) await shot('probe-sidebar')
  log(`Full workbench clicked: ${await clickText('完整工作台') || await clickText('Full workbench')}`)
  await sleep(1400)
  await page.waitForSelector('.bw [data-view="dashboard"]')
  if (probe) {
    await shot('probe-main')
    report.layouts = await page.evaluate(() => [...document.querySelectorAll('.bw')].map(el => ({ width: el.clientWidth, scrollWidth: el.scrollWidth, height: el.clientHeight })))
    throw new Error('PROBE_COMPLETE')
  }

  // Real discovery and agent-scoped load.
  await setInput('.bw [aria-label="研究问题"]', 'Find literature for EGFR in lung cancer')
  await clickText('发现研究工具')
  await page.waitForFunction(() => document.querySelector('.bw [data-view="dashboard"]')?.innerText.includes('个可解释候选'), { timeout: 30000 })
  await sleep(500)
  await shot('flow-dashboard-discovery-light-wide')
  report.interactions.discovery = true
  const loaded = await page.evaluate(() => { const list = [...document.querySelectorAll('.bw [data-view="dashboard"] .bw-list .bw-tool')]; const button = list[0]?.querySelector('.bw-primary'); if (!button) return false; button.click(); return true })
  if (loaded) { await sleep(3500); await shot('flow-agent-load-outcome'); report.interactions.agentLoad = true }

  // Create a real research task from a template.
  await nav('studio')
  await clickText('任务模板')
  await sleep(700)
  await clickText('从模板创建')
  await page.waitForSelector('.bw form .bw-form', { timeout: 10000 }).catch(() => {})
  await clickText('保存研究任务')
  await sleep(1300)
  report.interactions.taskCreated = await page.evaluate(() => document.querySelector('.bw [data-view="studio"]')?.innerText.includes('保存修改'))
  await shot('flow-studio-real-task')
  await clickText('准备并发送给当前 Agent')
  await sleep(500)
  report.interactions.composerDraftInserted = await page.evaluate(() => document.querySelector('.bw [data-view="studio"]')?.innerText.includes('尚未发送'))
  await scrollTo('.bw [data-view="studio"] .bw-card.bw-form')
  await shot('flow-studio-composer-draft')

  // Execute a real PubMed call with validated form inputs.
  await nav('playground')
  await setInput('.bw [aria-label="实验台工具搜索"]', 'PubMed_search_articles')
  await sleep(1000)
  const picked = await page.evaluate(() => { const item = [...document.querySelectorAll('.bw-picker-item')].find(el => el.innerText.includes('PubMed_search_articles')); if (!item) return false; item.click(); return true })
  if (!picked) throw new Error('PubMed_search_articles not found in Playground picker')
  await page.waitForSelector('#bw-field-query', { timeout: 20000 })
  await setInput('#bw-field-query', 'EGFR lung cancer')
  await setInput('#bw-field-limit', '5')
  await page.evaluate(() => { const label = [...document.querySelectorAll('.bw label')].find(el => el.innerText.includes('我确认执行真实外部工具调用')); label?.querySelector('input')?.click() })
  await shot('flow-playground-form-before-execution')
  await clickText('执行真实调用')
  await page.waitForSelector('[data-execution-result]', { timeout: 120000 })
  await sleep(800)
  report.interactions.realExecution = await page.evaluate(() => document.querySelector('[data-execution-result]')?.getAttribute('data-execution-result'))
  await page.evaluate(() => document.querySelector('[data-execution-result]')?.scrollIntoView({ block: 'start', behavior: 'instant' }))
  await sleep(250)
  await shot('flow-playground-real-execution')
  const taskSelected = await page.evaluate(() => { const select = document.querySelector('.bw [aria-label="加入研究任务"]'); if (!select || select.options.length < 2) return false; select.value = select.options[1].value; select.dispatchEvent(new Event('change', { bubbles: true })); return true })
  if (taskSelected) { await sleep(200); await clickText('加入任务'); await sleep(700); report.interactions.executionAddedToTask = true }

  // Collapse the host navigation through its own UI for honest narrow-panel captures.
  for (const label of ['收起侧边栏', '折叠侧边栏', '收起导航', 'Collapse sidebar', 'Toggle sidebar']) { if (await clickText(label)) { log(`host navigation collapsed with ${label}`); break } }
  const scenarios = [
    { name: 'wide-light', width: 1440, height: 1000, theme: 'light' },
    { name: 'wide-dark', width: 1440, height: 1000, theme: 'dark' },
    { name: 'narrow360-light', width: 360, height: 900, theme: 'light' },
    { name: 'narrow360-dark', width: 360, height: 900, theme: 'dark' },
    { name: 'narrow480-light', width: 480, height: 900, theme: 'light' },
    { name: 'narrow480-dark', width: 480, height: 900, theme: 'dark' },
  ]
  const views = ['dashboard', 'capabilities', 'graph', 'toolbox', 'playground', 'studio', 'evidence', 'benchmark', 'settings']
  for (const scenario of scenarios) {
    await page.setViewport({ width: scenario.width, height: scenario.height, deviceScaleFactor: 1 })
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: scenario.theme }])
    for (const view of views) {
      await nav(view)
      await audit(view, scenario.name)
      await shot(`${view}-${scenario.name}`)
    }
  }

  // Real empty result state.
  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 })
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }])
  await nav('graph')
  await page.evaluate(() => { const select = document.querySelector('.bw [aria-label="图谱领域筛选"]'); if (select) { select.value = 'proteomics'; select.dispatchEvent(new Event('change', { bubbles: true })) } })
  await sleep(1200)
  await shot('graph-proteomics-expanded-light-wide')
  await nav('capabilities')
  await clickText('详情')
  await page.waitForSelector('.bw-drawer', { timeout: 10000 })
  await sleep(400)
  await shot('capability-schema-drawer-light-wide')
  await clickText('关闭详情')
  await setInput('.bw [aria-label="搜索能力"]', 'no_such_biomedical_capability_zzz_91827')
  await clickText('检索')
  await sleep(1400)
  await scrollTo('.bw-cap-results > .bw-state', true)
  await shot('state-capabilities-empty-light-wide')
  await clickText('清除检索')
  await sleep(900)

  // Real delayed-loading state; no fake timer or mock data in the client.
  await page.setRequestInterception(true)
  const delayHandler = async request => { if (request.url().includes('/api/bioworkbench/tools?')) { await sleep(2400) } await request.continue() }
  page.on('request', delayHandler)
  await clickText('刷新当前工作台')
  await sleep(250)
  await scrollTo('.bw-cap-results > .bw-state', true)
  await shot('state-capabilities-loading-light-wide')
  await sleep(2800)
  page.off('request', delayHandler)
  await page.setRequestInterception(false)

  // Induced transport failure, visibly separated from main-flow console metrics.
  inducing = true
  await page.setRequestInterception(true)
  const failureHandler = request => request.url().includes('/api/bioworkbench/tools?') ? request.respond({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Induced UI audit transport failure' }) }) : request.continue()
  page.on('request', failureHandler)
  await clickText('刷新当前工作台')
  await sleep(900)
  await scrollTo('.bw-cap-results > .bw-state', true)
  await shot('state-capabilities-error-light-wide')
  page.off('request', failureHandler)
  await page.setRequestInterception(false)
  inducing = false
  await clickText('重试')
  await sleep(800)
  report.interactions.errorRetryRestored = await page.evaluate(() => Boolean(document.querySelector('.bw [data-tool]')))
} catch (error) {
  if (error.message === 'PROBE_COMPLETE') log('probe completed')
  else { report.fatal = String(error); console.error(error); await shot('ui-v2-error').catch(() => {}) }
} finally {
  report.summary = { screenshotCount: report.screenshots.length, mainConsoleErrors: report.consoleErrors.length, pageErrors: report.pageErrors.length, inducedConsoleErrors: report.inducedConsoleErrors.length, overflowStates: report.layouts.filter(item => item.overflow).length }
  writeFileSync(`${OUT}ui-v2-report.json`, JSON.stringify(report, null, 2))
  console.log('SUMMARY', JSON.stringify(report.summary))
  await browser.close()
}

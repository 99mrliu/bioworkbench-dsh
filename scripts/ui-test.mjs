// Phase E: 无头 Chrome 驱动 DSH Web UI，验证 BioWorkbench 操作台并截图。
// 用法: node scripts/ui-test.mjs "<web-url-with-token>"
import puppeteer from 'puppeteer-core'
import { mkdirSync, writeFileSync } from 'node:fs'
import { captureRightWorkbench } from './capture-workbench.mjs'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const url = process.argv[2]
const outDir = new URL('../artifacts/screenshots/', import.meta.url).pathname
mkdirSync(outDir, { recursive: true })
const report = { steps: [], errors: [] }
const log = (m) => { report.steps.push(m); console.log(m) }

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--window-size=1440,900'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
page.on('console', msg => { if (msg.type() === 'error') report.errors.push(msg.text().slice(0, 200)) })
page.on('pageerror', err => report.errors.push(String(err).slice(0, 200)))

const clickByText = (text, tag = 'button') => page.evaluate((t, tg) => {
  const els = [...document.querySelectorAll(tg)]
  const el = els.find(e => (e.textContent || '').trim().includes(t) || (e.getAttribute('aria-label') || '').includes(t))
  if (el) { el.click(); return true }
  return false
}, text, tag)
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
const shot = async (name) => { await captureRightWorkbench(page, outDir + name); log('screenshot ' + name) }
const bodyText = () => page.evaluate(() => document.body.innerText)

try {
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(4000)
  log('loaded ' + page.url())

  if (await clickByText('继续')) { log('dismissed preview dialog'); await sleep(1500) }

  // open right sidebar
  let opened = await clickByText('打开右侧边栏')
  if (!opened) opened = await clickByText('Open right sidebar')
  log('open right sidebar: ' + opened)
  await sleep(2000)

  // click BioWorkbench tab
  let tabClicked = await clickByText('BioWorkbench')
  log('click BioWorkbench tab: ' + tabClicked)
  await sleep(2500)
  const txt = await bodyText()
  report.bioworkbenchVisible = txt.includes('BioWorkbench') && (txt.includes('工具目录') || txt.includes('Catalog tools'))
  log('BioWorkbench panel visible: ' + report.bioworkbenchVisible)
  await shot('01-overview.png')

  // overview stats present?
  report.overviewHasStats = /3179|3,179/.test(txt)
  log('overview shows catalog total: ' + report.overviewHasStats)

  // Domains tab
  await clickByText('领域') || await clickByText('Domains')
  await sleep(1500)
  await shot('02-domains.png')
  // search interaction
  const searched = await page.evaluate(() => {
    const input = document.querySelector('.bw input[placeholder*="搜索"], .bw input[placeholder*="Search"]')
    if (!input) return false
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    setter.call(input, 'protein structure')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  })
  log('explorer search typed: ' + searched)
  await sleep(1800)
  await shot('03-domains-search.png')
  report.explorerSearchWorks = (await bodyText()).includes('UniProt') || (await bodyText()).includes('匹配')

  // Toolbox tab
  await clickByText('工具箱') || await clickByText('Toolbox')
  await sleep(1500)
  await shot('04-toolbox.png')
  const discovered = await page.evaluate(() => {
    const input = document.querySelector('.bw input[placeholder*="科研任务"], .bw input[placeholder*="research task"]')
    if (!input) return false
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    setter.call(input, 'protein structure of human TP53')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  })
  if (discovered) { await clickByText('发现工具') || await clickByText('Discover'); await sleep(2000) }
  await shot('05-toolbox-discover.png')
  report.toolboxDiscoverWorks = (await bodyText()).includes('路由领域') || (await bodyText()).includes('Routed')

  // Activity tab
  await clickByText('活动') || await clickByText('Activity')
  await sleep(1200)
  await shot('06-activity.png')

  // Settings tab
  await clickByText('设置') || await clickByText('Settings')
  await sleep(1200)
  await shot('07-settings.png')
  report.settingsVisible = (await bodyText()).includes('后端命令') || (await bodyText()).includes('Backend command')

  // dark mode screenshot
  await page.evaluate(() => { document.documentElement.style.colorScheme = 'dark'; document.documentElement.classList.add('dark') })
  await clickByText('概览') || await clickByText('Overview')
  await sleep(1200)
  await shot('08-overview-dark.png')

  log('DONE')
} catch (err) {
  report.errors.push(String(err).slice(0, 300))
  console.error('UI TEST ERROR:', err)
  await shot('error-state.png').catch(() => {})
} finally {
  writeFileSync(new URL('../artifacts/ui-test-report.json', import.meta.url).pathname, JSON.stringify(report, null, 2))
  await browser.close()
}
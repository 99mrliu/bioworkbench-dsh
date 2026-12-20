// 主代理独立复核：打开 v0.2 工作台，逐视图检查真实内容/0 控制台错误/无横向溢出，并截图。
// 用法: node scripts/verify-v02.mjs "<web-url-with-token>"
import puppeteer from 'puppeteer-core'
import { writeFileSync, mkdirSync } from 'node:fs'
import { captureRightWorkbench } from './capture-workbench.mjs'
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const url = process.argv[2]
const outDir = new URL('../artifacts/screenshots/verify/', import.meta.url).pathname
mkdirSync(outDir, { recursive: true })
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
const report = { views: [], consoleErrors: [], pageErrors: [] }

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--window-size=1440,900'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
page.on('console', m => { if (m.type() === 'error') report.consoleErrors.push(m.text().slice(0, 150)) })
page.on('pageerror', e => report.pageErrors.push(String(e).slice(0, 150)))
const clickByText = (t) => page.evaluate((x) => { const el = [...document.querySelectorAll('button, [role="tab"], a')].find(e => (e.textContent || '').trim().includes(x) || (e.getAttribute('aria-label') || '').includes(x)); if (el) { el.click(); return true } return false }, t)
const bodyText = () => page.evaluate(() => document.body.innerText)
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2)

try {
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(4500)
  await clickByText('继续'); await sleep(1000)
  await clickByText('打开右侧边栏'); await sleep(1500)
  await clickByText('BioWorkbench'); await sleep(2000)
  await clickByText('完整工作台') || await clickByText('Full workbench'); await sleep(2500)
  const txt0 = await bodyText()
  report.workbenchOpened = /BioWorkbench|工作台|Dashboard/i.test(txt0)
  report.hasRealStats = /3179|3,179|2818|2,818/.test(txt0)
  await captureRightWorkbench(page, outDir + 'verify-dashboard.png')

  for (const view of ['dashboard', 'capabilities', 'graph', 'toolbox', 'playground', 'studio', 'evidence', 'benchmark', 'settings']) {
    const clicked = await page.evaluate((key) => { const b = document.querySelector(`.bw [data-bw-nav="${key}"]`); if (!b) return false; b.click(); return true }, view)
    await sleep(2000)
    const txt = await bodyText()
    const of = await overflow()
    report.views.push({ view, clicked, contentLen: txt.length, overflow: of })
    await captureRightWorkbench(page, outDir + `verify-${view}.png`)
  }
  report.zeroOverflow = report.views.every(v => !v.overflow)
  report.allViewsClicked = report.views.every(v => v.clicked)
  report.cleanConsole = report.consoleErrors.length === 0 && report.pageErrors.length === 0
  console.log(JSON.stringify(report, null, 2))
} catch (e) { report.fatal = String(e).slice(0, 300); console.error(e) } finally {
  writeFileSync(new URL('../artifacts/verify-v02-report.json', import.meta.url).pathname, JSON.stringify(report, null, 2))
  await browser.close()
}
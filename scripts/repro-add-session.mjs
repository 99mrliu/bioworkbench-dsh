// 复现"加入会话"无反馈问题：能力生态页点加入会话，捕获通知可见性/加载响应/注册结果/控制台错误。
import puppeteer from 'puppeteer-core'
import { writeFileSync } from 'node:fs'
import { captureRightWorkbench } from './capture-workbench.mjs'
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const url = process.argv[2]
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
const report = { steps: [], consoleErrors: [] }
const log = m => { report.steps.push(m); console.log(m) }

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--window-size=1440,900'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
page.on('console', m => { if (m.type() === 'error') report.consoleErrors.push(m.text().slice(0, 200)) })
page.on('pageerror', e => report.consoleErrors.push(String(e).slice(0, 200)))

let loadResponse = null
page.on('response', async (res) => { if (res.url().includes('/api/bioworkbench/load')) { loadResponse = { status: res.status(), body: (await res.text().catch(() => '')).slice(0, 400) } } })

const clickText = (t) => page.evaluate((x) => { const el = [...document.querySelectorAll('button')].find(e => (e.textContent || '').trim().includes(x) || (e.getAttribute('aria-label') || '').includes(x)); if (el) { el.click(); return true } return false }, t)
const bodyText = () => page.evaluate(() => document.body.innerText)

try {
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(4500)
  await clickText('继续'); await sleep(1000)
  // 建 live agent
  await clickText('新建会话'); await sleep(1200)
  await page.evaluate(() => { const b = document.querySelector('[contenteditable="true"], textarea'); if (b) b.focus() })
  await page.keyboard.type('hi', { delay: 20 }); await sleep(300)
  await clickText('发送消息'); 
  // 等 live agent
  let sid = null
  for (let i = 0; i < 30; i++) { await sleep(1500); const a = await page.evaluate(async () => { const r = await fetch('/api/bioworkbench/agents', { credentials: 'same-origin', headers: { 'x-bioworkbench': '1' } }); return (await r.json()).sessions ?? [] }); if (a.length) { sid = a[0]; break } }
  log('live agent session: ' + sid)
  await sleep(2000)

  // 开工作台
  await clickText('打开右侧边栏'); await sleep(1200)
  await clickText('BioWorkbench'); await sleep(1500)
  await clickText('完整工作台') || await clickText('Full workbench'); await sleep(2500)

  // 进能力生态
  await page.evaluate(() => { const b = document.querySelector('.bw [data-bw-nav="capabilities"]'); if (b) b.click() }); await sleep(2000)
  const before = await bodyText()
  log('capabilities content length: ' + before.length)

  // 点第一个工具卡的"加入会话"
  const clicked = await page.evaluate(() => {
    const card = document.querySelector('.bw [data-tool]')
    const btn = card?.querySelector('.bw-primary')
    if (btn) { btn.scrollIntoView(); btn.click(); return btn.textContent }
    return null
  })
  log('clicked 加入会话: ' + clicked)
  await sleep(2500)

  // 捕获通知
  const noticeInfo = await page.evaluate(() => {
    const notices = [...document.querySelectorAll('.bw-notice, .bw-state')].map(n => ({ text: n.innerText.slice(0, 300), inView: n.getBoundingClientRect().top >= 0 && n.getBoundingClientRect().top < window.innerHeight, role: n.getAttribute('role') }))
    return notices
  })
  report.notices = noticeInfo
  log('notices: ' + JSON.stringify(noticeInfo))
  const toast = await page.evaluate(() => {
    const el = document.querySelector('.bw-toast')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { text: el.innerText.slice(0, 200), inView: r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth && r.width > 0, rect: { top: Math.round(r.top), left: Math.round(r.left), width: Math.round(r.width) } }
  })
  report.toast = toast
  log('FLOATING TOAST: ' + JSON.stringify(toast))
  report.loadResponse = loadResponse
  log('load response: ' + JSON.stringify(loadResponse))

  // 是否注册成功
  const loaded = await page.evaluate(async (s) => { const r = await fetch(`/api/bioworkbench/loaded?session=${s}`, { credentials: 'same-origin', headers: { 'x-bioworkbench': '1' } }); return await r.json() }, sid)
  report.loadedTools = loaded.tools?.map(t => t.originalName)
  log('loaded in session: ' + JSON.stringify(report.loadedTools))

  await captureRightWorkbench(page, new URL('../artifacts/repro-add-session.png', import.meta.url).pathname)
  log('DONE')
} catch (e) { report.error = String(e).slice(0, 300); console.error(e) } finally {
  writeFileSync(new URL('../artifacts/repro-add-session.json', import.meta.url).pathname, JSON.stringify(report, null, 2))
  await browser.close()
}
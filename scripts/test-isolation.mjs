// Phase B / Gate 2: 真实两会话工具加载隔离验证。真实创建两个 live agent 会话。
// 用法: node scripts/test-isolation.mjs "<web-url-with-token>"
import puppeteer from 'puppeteer-core'
import { writeFileSync } from 'node:fs'
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const url = process.argv[2]
const outDir = new URL('../artifacts/', import.meta.url).pathname
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
const report = { steps: [], errors: [] }
const log = (m) => { report.steps.push(m); console.log(m) }
const TOOL = 'UniProt_get_entry_by_accession'

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--window-size=1440,900'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
page.on('pageerror', e => report.errors.push(String(e).slice(0, 200)))

// 经浏览器认证会话调插件 API
async function api(endpoint, options = {}) {
  return page.evaluate(async (ep, opts) => {
    const r = await fetch('/api/bioworkbench/' + ep, { ...opts, credentials: 'same-origin', headers: { 'x-bioworkbench': '1', ...(opts.body ? { 'content-type': 'application/json' } : {}) } })
    const text = await r.text()
    let data; try { data = JSON.parse(text) } catch { data = text }
    return { status: r.status, data }
  }, endpoint, options)
}
const agentsNow = async () => (await api('agents')).data.sessions ?? []

async function clickByText(text) {
  return page.evaluate((t) => {
    const el = [...document.querySelectorAll('button')].find(e => (e.textContent || '').trim().includes(t) || (e.getAttribute('aria-label') || '').includes(t))
    if (el) { el.click(); return true } return false
  }, text)
}
async function newSessionWithAgent(baseline) {
  for (let attempt = 0; attempt < 2; attempt++) {
    await clickByText('新建会话'); await sleep(1500)
    await page.evaluate(() => { const b = document.querySelector('[contenteditable="true"], textarea'); if (b) b.focus() })
    await sleep(400)
    await page.keyboard.type('hi', { delay: 30 })
    await sleep(400)
    const typed = await page.evaluate(() => { const b = document.querySelector('[contenteditable="true"], textarea'); return b ? (b.innerText || b.value || '') : '' })
    if (!typed.trim()) { log('composer empty, retry session create'); continue }
    await clickByText('发送消息') || await clickByText('Send')
    for (let i = 0; i < 40; i++) {
      await sleep(1500)
      const now = await agentsNow()
      const fresh = now.filter(id => !baseline.includes(id))
      if (fresh.length) return { id: fresh[0], all: now }
    }
  }
  return { id: null, all: await agentsNow() }
}

try {
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(4000)
  await clickByText('继续'); await sleep(1000)
  const baseline = await agentsNow()
  log('baseline live agents: ' + baseline.length)

  const A = await newSessionWithAgent(baseline)
  log('session A: ' + A.id)
  const B = await newSessionWithAgent([...baseline, A.id].filter(Boolean))
  log('session B: ' + B.id)
  report.sessionA = A.id; report.sessionB = B.id

  if (!A.id || !B.id) throw new Error('未能创建两个 live agent 会话')

  // 加载工具到 A
  const load = await api('load', { method: 'POST', body: JSON.stringify({ session: A.id, tools: [TOOL] }) })
  log('load A: ' + JSON.stringify(load.data).slice(0, 200))
  report.loadStatus = load.status

  const checkA = await api(`scope-check?session=${A.id}&tool=${TOOL}`)
  const checkB = await api(`scope-check?session=${B.id}&tool=${TOOL}`)
  report.A_visible = checkA.data.visible
  report.B_visible = checkB.data.visible
  report.B_loaded = checkB.data.loaded
  log(`A.visible=${checkA.data.visible} B.visible=${checkB.data.visible} B.loaded=${JSON.stringify(checkB.data.loaded)}`)

  // 越权：不存在的会话
  const bad = await api('load', { method: 'POST', body: JSON.stringify({ session: 'nonexistent-session-xyz', tools: [TOOL] }) })
  report.bogusSessionStatus = bad.status
  log('bogus session load status: ' + bad.status)

  // A 卸载不影响 B
  const unload = await api('unload', { method: 'POST', body: JSON.stringify({ session: A.id, tools: [TOOL] }) })
  const afterA = await api(`scope-check?session=${A.id}&tool=${TOOL}`)
  const afterB = await api(`scope-check?session=${B.id}&tool=${TOOL}`)
  report.afterUnload_A_visible = afterA.data.visible
  report.afterUnload_B_visible = afterB.data.visible
  log(`after unload: A.visible=${afterA.data.visible} B.visible=${afterB.data.visible}`)

  report.isolationPass = report.A_visible === true && report.B_visible === false && report.bogusSessionStatus === 409 && report.afterUnload_A_visible === false
  log('ISOLATION PASS: ' + report.isolationPass)
} catch (err) {
  report.errors.push(String(err).slice(0, 300)); console.error('ERR', err)
} finally {
  writeFileSync(outDir + 'isolation-report.json', JSON.stringify(report, null, 2))
  await browser.close()
}
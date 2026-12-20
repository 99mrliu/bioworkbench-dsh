// Phase F / Gate 5: 真实模型端到端——自然语言任务触发 find_tools→load_tools→动态注入工具被调用→真实 ToolUniverse 结果。
// 用法: node scripts/e2e-model.mjs "<web-url-with-token>"
import puppeteer from 'puppeteer-core'
import { writeFileSync } from 'node:fs'
import { captureRightWorkbench } from './capture-workbench.mjs'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const url = process.argv[2]
const outDir = new URL('../artifacts/', import.meta.url).pathname
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
const report = { steps: [], errors: [] }
const log = (m) => { report.steps.push(m); console.log(m) }

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--window-size=1440,900'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
page.on('pageerror', err => report.errors.push(String(err).slice(0, 200)))
const clickByText = (text) => page.evaluate((t) => {
  const el = [...document.querySelectorAll('button')].find(e => (e.textContent || '').trim().includes(t) || (e.getAttribute('aria-label') || '').includes(t))
  if (el) { el.click(); return true } return false
}, text)
const bodyText = () => page.evaluate(() => document.body.innerText)

const TASK = 'Please use the bioworkbench_find_tools tool with task "query UniProt protein entry by accession" to discover a tool, then use bioworkbench_load_tools to load the UniProt_get_entry_by_accession tool, then call that loaded tool with accession P04637. Finally tell me the recommended protein name of P04637.'

try {
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(4000)
  await clickByText('继续'); await sleep(1200)

  // focus composer and type task
  await page.evaluate(() => {
    const box = document.querySelector('[contenteditable="true"], textarea')
    if (box) box.focus()
  })
  await sleep(500)
  await page.keyboard.type(TASK, { delay: 2 })
  await sleep(800)
  log('typed task')
  const sent = await clickByText('发送消息') || await clickByText('Send')
  log('clicked send: ' + sent)
  await captureRightWorkbench(page, outDir + 'e2e-01-sent.png')

  // poll for completion: protein name appears or tool evidence
  let finalText = ''
  let done = false
  for (let i = 0; i < 60; i++) {
    await sleep(3000)
    finalText = await bodyText()
    const hasResult = / Cellular tumor antigen p53|Tumor protein p53|P53_HUMAN|recommended name/i.test(finalText)
    const stopGone = !(await page.evaluate(() => [...document.querySelectorAll('button')].some(b => /停止|Stop/.test(b.textContent || ''))))
    if (hasResult && stopGone) { done = true; break }
    if (i % 5 === 0) log(`waiting… ${i * 3}s, text len ${finalText.length}`)
  }
  report.completed = done
  report.usedFindTools = finalText.includes('bioworkbench_find_tools')
  report.usedLoadTools = finalText.includes('bioworkbench_load_tools')
  report.usedUniProtTool = finalText.includes('UniProt_get_entry_by_accession')
  report.hasProteinName = /Cellular tumor antigen p53|Tumor protein p53|P53_HUMAN/i.test(finalText)
  log(`find_tools=${report.usedFindTools} load_tools=${report.usedLoadTools} uniprot=${report.usedUniProtTool} proteinName=${report.hasProteinName}`)
  await captureRightWorkbench(page, outDir + 'e2e-02-result.png')
  writeFileSync(outDir + 'e2e-conversation.txt', finalText)
  log('DONE completed=' + done)
} catch (err) {
  report.errors.push(String(err).slice(0, 300))
  console.error('E2E ERROR:', err)
  await captureRightWorkbench(page, outDir + 'e2e-error.png').catch(() => {})
} finally {
  writeFileSync(outDir + 'e2e-report.json', JSON.stringify(report, null, 2))
  await browser.close()
}
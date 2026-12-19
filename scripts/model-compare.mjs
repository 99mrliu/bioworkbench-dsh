// Phase G3 / Gate 11: 真实模型对照实验框架。隔离新会话跑研究任务，读真实会话日志测 token/工具/完成率。
// 用法: node scripts/model-compare.mjs "<web-url-with-token>" "<modeLabel>" [taskIndex...]
// 说明：A 全量超上下文（仅静态测量）；B compact / C on-demand 需各自原生 MCP profile（见 acceptance 限制）。
// 本脚本对挂载了 BioWorkbench 的 profile（D=v0.1 / E=v0.2）跑真实任务并测量。
import puppeteer from 'puppeteer-core'
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { zstdDecompressSync } from 'node:zlib'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const url = process.argv[2]
const mode = process.argv[3] ?? 'E-v0.2'
const outDir = new URL('../artifacts/', import.meta.url).pathname
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

const TASKS = [
  'Find the UniProt entry and recommended protein name for human TP53 (P04637).',
  'Search PubMed for 2 recent papers on CRISPR in cancer and give their PMIDs.',
  'Get the ChEMBL compound record for aspirin (CHEMBL25) and its molecular formula.',
  'Retrieve the known PDB assembly info for structure 1TUP (p53-DNA complex).',
]

function decodeSession(dir) {
  const f = join(dir, 'session.v4.jsonl.zstd')
  if (!existsSync(f)) return null
  const buf = readFileSync(f)
  const offs = []; for (let i = 0; i + 4 <= buf.length; i++) if (buf[i] === 0x28 && buf[i+1] === 0xb5 && buf[i+2] === 0x2f && buf[i+3] === 0xfd) offs.push(i)
  let text = ''
  for (let k = 0; k < offs.length; k++) { try { text += zstdDecompressSync(buf.slice(offs[k], k + 1 < offs.length ? offs[k+1] : buf.length)).toString('utf8') } catch {} }
  return text.split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--window-size=1440,900'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
const clickByText = (t) => page.evaluate((x) => { const el = [...document.querySelectorAll('button')].find(e => (e.textContent || '').includes(x) || (e.getAttribute('aria-label') || '').includes(x)); if (el) { el.click(); return true } return false }, t)
const bodyText = () => page.evaluate(() => document.body.innerText)
const liveAgents = async () => page.evaluate(async () => { const r = await fetch('/api/bioworkbench/agents', { credentials: 'same-origin', headers: { 'x-bioworkbench': '1' } }); return (await r.json()).sessions ?? [] })

const results = []
try {
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(4000)
  await clickByText('继续'); await sleep(800)

  for (const idx of (process.argv.slice(4).length ? process.argv.slice(4).map(Number) : [0, 1, 2, 3])) {
    const task = TASKS[idx]
    const baseline = await liveAgents()
    await clickByText('新建会话'); await sleep(1200)
    await page.evaluate(() => { const b = document.querySelector('[contenteditable="true"], textarea'); if (b) b.focus() })
    await page.keyboard.type(task, { delay: 2 })
    await sleep(400)
    await clickByText('发送消息') || await clickByText('Send')
    const t0 = Date.now()
    let done = false
    let text = ''
    for (let i = 0; i < 60; i++) {
      await sleep(2500)
      text = await bodyText()
      const stopGone = !(await page.evaluate(() => [...document.querySelectorAll('button')].some(b => /停止|Stop/.test(b.textContent || ''))))
      const hasError = /处理失败|INVALID|failed/i.test(text)
      if ((stopGone && /已完成|完成|Cellular tumor antigen|pmid|PMID|molecular formula|assembly/i.test(text)) || hasError) { done = true; break }
    }
    const durationMs = Date.now() - t0
    // 找新会话 id 并读真实日志
    const now = await liveAgents()
    const fresh = now.filter(id => !baseline.includes(id))
    const sid = fresh[0]
    let usage = null, toolNames = [], toolCallCount = 0
    if (sid) {
      const root = process.env.HOME + '/.dsh/sessions'
      for (const proj of readdirSync(root)) {
        const dir = join(root, proj, sid)
        if (existsSync(join(dir, 'session.v4.jsonl.zstd'))) {
          // 等 flush
          await sleep(3000)
          const evs = decodeSession(dir) ?? []
          const usageRows = evs.filter(e => e.data?.usage).map(e => e.data.usage)
          usage = usageRows.reduce((a, u) => ({ inputTokens: a.inputTokens + (u.inputTokens ?? 0), outputTokens: a.outputTokens + (u.outputTokens ?? 0), totalTokens: a.totalTokens + (u.totalTokens ?? 0), cacheReadTokens: a.cacheReadTokens + (u.cacheReadTokens ?? 0) }), { inputTokens: 0, outputTokens: 0, totalTokens: 0, cacheReadTokens: 0 })
          toolNames = [...new Set(evs.filter(e => e.type === 'tool/call').map(e => e.data?.name).filter(Boolean))]
          toolCallCount = evs.filter(e => e.type === 'tool/call').length
          break
        }
      }
    }
    const hasError = /处理失败|INVALID/i.test(text)
    results.push({ mode, taskIndex: idx, task, sessionId: sid, completed: done && !hasError, hasError, durationMs, realTokenUsage: usage, toolCallCount, bioworkbenchTools: toolNames.filter(n => /bioworkbench|UniProt|PubMed|ChEMBL|assembly|get_/.test(n)) })
    console.log(`[${mode}] task ${idx}: completed=${!hasError} dur=${durationMs}ms tools=${toolCallCount} tokens=${usage?.totalTokens ?? 'n/a'}`)
    writeFileSync(outDir + 'model-comparison.json', JSON.stringify({ mode, results, generatedAt: new Date().toISOString() }, null, 2))
  }
} catch (e) { console.error('ERR', e.message) } finally { await browser.close() }
console.log('DONE', results.length, 'tasks')
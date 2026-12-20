import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
const p=process.argv[2],url=fs.readFileSync(p+'.log','utf8').match(/http:\/\/127[^\s]+token=[\w-]+/)[0]
const chrome=process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const b=await puppeteer.launch({executablePath:chrome})
const page=await b.newPage()
await page.goto(url);const sleep=ms=>new Promise(r=>setTimeout(r,ms))
await sleep(4200)
const click=t=>page.evaluate(t=>[...document.querySelectorAll('button')].find(e=>(e.textContent+' '+e.getAttribute('aria-label')).includes(t))?.click(),t)
await click('继续');await sleep(900)
const clickText = (text, selector = 'button') => page.evaluate((needle, sel) => {
  const elements = [...document.querySelectorAll(sel)].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 })
  const element = elements.find(el => (el.textContent || '').trim() === needle) || elements.find(el => (el.textContent || '').includes(needle) || (el.getAttribute('aria-label') || '').includes(needle) || (el.getAttribute('title') || '').includes(needle))
  if (!element) return false
  element.click(); return true
}, text, selector)
await clickText('打开右侧边栏');await sleep(800);console.log(await clickText('BioWorkbench'));await sleep(1500);await clickText('完整工作台');await sleep(1100);await page.waitForSelector('[data-bw-nav="settings"]');await page.click('[data-bw-nav="settings"]');await sleep(1200)
console.log(await page.evaluate(()=>document.querySelector('.bw-settings-grid').innerText.slice(0,220)))
console.log(await clickText('连接','.bw-settings-grid button'))
await sleep(16000);console.log(await page.evaluate(()=>document.querySelector('.bw-settings-grid').innerText.slice(0,360)));await b.close()

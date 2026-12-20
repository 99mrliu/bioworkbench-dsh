import {readFileSync} from 'node:fs'
import {zstdDecompressSync} from 'node:zlib'
function decodeZstdJsonl(path) {
  const buf = readFileSync(path); const offs = []
  for (let i = 0; i + 4 <= buf.length; i++) if (buf[i] === 0x28 && buf[i + 1] === 0xb5 && buf[i + 2] === 0x2f && buf[i + 3] === 0xfd) offs.push(i)
  const lines = []
  for (let k = 0; k < offs.length; k++) { const s = offs[k], e = k + 1 < offs.length ? offs[k + 1] : buf.length; try { lines.push(...zstdDecompressSync(buf.subarray(s, e)).toString('utf8').split('\n').filter(Boolean)) } catch {} }
  return lines
}
import {readdirSync,statSync} from 'node:fs'
import {join} from 'node:path'
const root=process.env.SESSION_ROOT || process.env.HOME+'/.dsh/sessions/--Users-'+process.env.USER+'-Desktop-example-workspace--'
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
const temp=process.env.RUN_DIR, smoke=process.argv.includes('--smoke')
const tasks=smoke?[{task_id:'smoke',question:'查一下人类白蛋白的 UniProt 登录号和序列长度，附记录来源。'}]:readFileSync('tasks.jsonl','utf8').trim().split('\n').map(JSON.parse)
const sleep=n=>new Promise(r=>setTimeout(r,n))
const b=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
function find(t,start,group){
for(const dir of readdirSync(root)){
const p=join(root,dir,'session.v4.jsonl.zstd')
if(!(statSync(p,{throwIfNoEntry:false})?.mtimeMs>=start))continue
const es=decodeZstdJsonl(p).map(JSON.parse)
if(es.find(e=>e.type==='user/message')?.data.content[0].text!==t.question||es.find(e=>e.type==='turn/start')?.time<start)continue
const h=es.find(e=>e.type==='request/header')?.data.header
if(!h||!h.tools.some(x=>x.name.startsWith(group==='A'?'mcp__tooluniverse':'bioworkbench')))continue
return {dir,es}}
}
async function run(t,g){
const id=g+t.task_id,f=temp+'/'+id+'.json'
if(fs.existsSync(f))return
const port=g==='A'?3107:3108,url=readFileSync(temp+'/'+port+'.log','utf8').match(/http:\/\/127[^\s]+token=[\w-]+/)[0]
for(let attempt=0;attempt<3;attempt++){
const ctx=await b.createBrowserContext(),page=await ctx.newPage(),start=Date.now()
let sent=false
try{
await page.setViewport({width:1400,height:920})
await page.goto(url);await sleep(4300)
const click=t=>page.evaluate(t=>[...document.querySelectorAll('button')].find(e=>e.ariaLabel===t||e.textContent===t)?.click(),t)
await click('继续');await sleep(950);await click('新建会话');await sleep(1300)
if(!await page.evaluate(()=>document.body.innerText.includes('探索未至之境')&&document.body.innerText.includes('step-5')&&document.body.innerText.includes('High')))throw Error('fresh')
await page.focus('[contenteditable=true],textarea');await page.keyboard.type(t.question,{delay:5});await sleep(600)
await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(e=>e.ariaLabel==='发送消息'&&!e.disabled),{timeout:5000})
sent=true;await click('发送消息')
let log
while(Date.now()-start<300000){
await sleep(2500);log=find(t,start,g)
if(log?.es.some(e=>e.type==='turn/end'))break
if(!log&&Date.now()-start>40000)break
}
const row={id,start,session:log?.dir,end:log?.es.find(e=>e.type==='turn/end')?.data.reason.kind||'timeout',stop:Date.now()}
fs.writeFileSync(f,JSON.stringify(row));console.log(id,row.end,row.session)
await page.screenshot({path:temp+'/'+id+'.png'});return
}catch(e){console.log(id,e.name,sent);if(sent||attempt===2){if(!fs.existsSync(f))fs.writeFileSync(f,JSON.stringify({id,start,end:'driver-error',stop:Date.now()}));return}}
finally{await ctx.close()}
}}
let i=0
async function worker(){while(i<tasks.length){let j=i++;await Promise.all((j%2?['B','A']:['A','B']).map(g=>run(tasks[j],g)))}}
await Promise.all(Array.from({length:3},worker));await b.close()

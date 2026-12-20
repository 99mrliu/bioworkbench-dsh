import fs from 'node:fs'
import {events} from './logs.mjs'
const tmp=process.env.RUN_DIR, tasks=fs.readFileSync('tasks.jsonl','utf8').trim().split('\n').map(JSON.parse)
const clean=s=>s.replaceAll(process.env.HOME,'~').replace(/\/var\/folders\/[^/]+\/[^/]+\/T\//g,'$TMP/').replace(/(Bearer\s+|(?:api[_-]?key|authorization|access[_-]?token|token|password|secret)\b[\\'"\s:=]+)([\w./+%-]{8,})/gi,'$1[redacted]').replace(/sk-[a-z0-9_-]{18,}/gi,'[redacted]').replace(/[\w.+-]+@[\w.-]+\.[a-z]+/gi,'[email]')
const parse=s=>{try{return JSON.parse(s)}catch{return s}}
const save=(p,d)=>fs.writeFileSync(p,clean(JSON.stringify(d,null,1)))
fs.mkdirSync('traces',{recursive:true})
const names=t=>t.map(x=>x.name), bytes=t=>Buffer.byteLength(JSON.stringify(t))
for(const g of ['A','B']){
const dir='results/group-'+g.toLowerCase();fs.mkdirSync(dir,{recursive:true})
for(const t of [...tasks,{task_id:'smoke',question:'查一下人类白蛋白的 UniProt 登录号和序列长度，附记录来源。'}]){
const id=g+t.task_id,path=tmp+'/'+id+'.json'
if(!fs.existsSync(path))continue
const r=JSON.parse(fs.readFileSync(path))
if(!r.session){console.log(id,r.end);continue}
const all=events(r),cut=all.findIndex(e=>e.type==='turn/end'),es=cut<0?all:all.slice(0,cut+1),ev=n=>es.filter(e=>e.type===n),headers=ev('request/header').map(e=>e.data.header),first=headers[0].tools,initial=new Set(names(first)),prefix=g==='A'?'mcp__tooluniverse__':'bioworkbench_'
const q=ev('user/message')[0].data.content[0].text
const msgs=ev('assistant/message')
if(q!==t.question||ev('turn/start').length!==1||headers.some(h=>h.config.model!=='step-5'||h.config.provider!=='stepfun'||h.config.reasoningEffort!=='high')||msgs.some(m=>m.data.message.source.model!=='step-5')||first.filter(x=>x.name.startsWith(prefix)).length!==5)throw Error(id+' audit')
const loads=new Set(),calls=[],usage={}
for(const e of msgs)for(const [k,v] of Object.entries(e.data.usage||{}))if(typeof v==='number')usage[k]=(usage[k]||0)+v
for(const e of ev('tool/call')){
const d=e.data,n=d.name,a=parse(d.arguments),res=ev('tool/result').find(x=>x.data.message.toolCallId===d.callId)?.data.message
const text=res?.content.map(c=>c.text||'').join('\n')||'',v=parse(text)
if(n==='bioworkbench_load_tools')for(const x of v?.loaded||[])loads.add(x)
const discover=n.startsWith(prefix)&&/(find|grep|list)_tools$/.test(n)
const actual=n==='mcp__tooluniverse__execute_tool'?a?.tool_name||a?.name||'unknown':g==='B'&&loads.has(n)?n:null
const count=discover?(Array.isArray(v)?v.length:v?.candidates?.length??v?.tools?.length??null):0
const status=!res?'no-result':res.isError||v?.error||v?.success===false||/error|fail/i.test(v?.status||'')||/^Error[: ]/.test(text)?'error':!text||/^\[\]$/.test(text)||v?.data===null||Array.isArray(v?.data)&&!v.data.length?'empty':'returned'
calls.push({seq:e.seq,step:d.step,time:e.time,name:n,args:a,entry:n.startsWith(prefix)||n==='skill'&&/tooluniverse|bioworkbench/i.test(d.arguments),discover,count,actual,status,result:n==='skill'?'[bundled skill]':text})
}
const dyn=headers.map(h=>h.tools.filter(x=>!initial.has(x.name)))
const final=msgs.at(-1)?.data.message.content.filter(c=>c.type==='text').map(c=>c.text).join('\n')||''
const result={...r,question:q,answer:final,model:headers[0].config,seconds:((ev('turn/end')[0]?.time||r.stop)-ev('turn/start')[0].time)/1000,usage,initial:first.length,initialBytes:bytes(first),entryBytes:bytes(first.filter(x=>x.name.startsWith(prefix))),peakBytes:Math.max(...dyn.map(d=>d.length?bytes(d):0)),peak:Math.max(...dyn.map(d=>d.length)),loaded:[...loads],entry:calls.some(c=>c.entry),discoveries:calls.filter(c=>c.discover).length,candidates:calls.some(c=>c.count===null)?null:calls.reduce((s,c)=>s+c.count,0),tools:[...new Set(calls.map(c=>c.actual).filter(Boolean))],calls:calls.map(({result,args,...c})=>c)}
save(dir+'/'+id+'.json',result);save('traces/'+id+'.json',{session:r.session,headers:headers.map(h=>names(h.tools)),usage:msgs.map(e=>e.data.usage),calls})
}
}

import fs from 'node:fs'
import {events} from './logs.mjs'
const dir=process.env.RUN_DIR
const b=JSON.parse(fs.readFileSync(dir+'/B30.json'))
const a=JSON.parse(fs.readFileSync(dir+'/B29.json'))
const es=events({...a,stop:b.stop})
if(b.session||es.filter(e=>e.type==='turn/start').length!==2||!es.some(e=>e.type==='user/message'&&e.data.content[0].text?.startsWith('Read the handwritten')))throw Error('no proven collision')
fs.writeFileSync('results/excluded.json',JSON.stringify({invalid:b,session:a.session,reason:'B30 delivered as second turn of B29. No valid first turn. Submit separately.',messages:es.filter(e=>e.type==='assistant/message').slice(-1)[0].data.message.content.filter(c=>c.type==='text')},null,2))
fs.renameSync(dir+'/B30.json',dir+'/excluded.json')
await import('./run.mjs')

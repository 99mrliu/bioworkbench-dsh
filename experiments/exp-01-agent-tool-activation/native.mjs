import fs from 'node:fs'
export const inject=['skills']
export function apply(ctx){
 const root=process.env.TU+'/plugin/skills/'
 for(const dir of fs.readdirSync(root)){
 const path=root+dir+'/'
 if(!fs.existsSync(path+'SKILL.md'))continue
 const s=fs.readFileSync(path+'SKILL.md','utf8'),m=s.match(/^---\r?\n([\s\S]*?)\r?\n---/)
 if(!m)continue
 const name=m[1].match(/^name:\s*(.*)$/m)?.[1].trim().replace(/['"]/g,'')||dir
 const description=m[1].match(/^description:[ \t]*([\s\S]*?)(?=\n\w[\w-]*:|$)/m)?.[1].trim().replace(/^['"]|['"]$/g,'')||dir
 ctx.effect(()=>ctx.skills.register({name,description,content:s.slice(m[0].length).trim(),resourceBase:{kind:'directory',path},provider:'tooluniverse',source:'bundled'}),'tu:'+name)
 }}

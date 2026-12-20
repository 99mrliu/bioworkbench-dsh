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
export function events(r){return decodeZstdJsonl(join(root,r.session,'session.v4.jsonl.zstd')).map(JSON.parse).filter(e=>!e.time||e.time<=r.stop)}

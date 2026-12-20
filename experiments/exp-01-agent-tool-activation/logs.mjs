import { readFileSync, readdirSync, statSync } from 'node:fs'
import { zstdDecompressSync } from 'node:zlib'
import { join, basename, dirname } from 'node:path'

export const SESSION_ROOT = process.env.SESSION_ROOT || join(process.env.HOME || '', '.dsh', 'sessions')

function decodeZstdJsonl(path) {
  const buf = readFileSync(path); const offs = []
  for (let i = 0; i + 4 <= buf.length; i++) if (buf[i] === 0x28 && buf[i + 1] === 0xb5 && buf[i + 2] === 0x2f && buf[i + 3] === 0xfd) offs.push(i)
  const lines = []
  for (let k = 0; k < offs.length; k++) { const s = offs[k], e = k + 1 < offs.length ? offs[k + 1] : buf.length; try { lines.push(...zstdDecompressSync(buf.subarray(s, e)).toString('utf8').split('\n').filter(Boolean)) } catch {} }
  return lines
}

export function listSessionFiles(root = SESSION_ROOT) {
  const out = []
  function walk(dir) {
    let entries = []
    try { entries = readdirSync(dir, { withFileTypes: true }) } catch { return }
    for (const entry of entries) {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (entry.name === 'session.v4.jsonl.zstd') {
        try { out.push({ dir: basename(dirname(path)), workspace: basename(dirname(dirname(path))), path, mtime: statSync(path).mtimeMs }) } catch {}
      }
    }
  }
  walk(root)
  return out
}

const paths = new Map()
export function events(r) {
  let path = paths.get(r.session)
  if (!path) {
    const match = listSessionFiles().find(item => item.dir === r.session)
    if (!match) throw new Error(`session not found under SESSION_ROOT: ${r.session}`)
    path = match.path
    paths.set(r.session, path)
  }
  return decodeZstdJsonl(path).map(JSON.parse).filter(e => !e.time || e.time <= r.stop)
}

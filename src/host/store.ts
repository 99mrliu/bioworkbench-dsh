import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'

/** 轻量本地持久化（宿主 ~/.dsh/bioworkbench/），不引入数据库服务。 */
export class PluginStore {
  readonly dir: string
  constructor(dir?: string) {
    this.dir = dir ?? join(homedir(), '.dsh', 'bioworkbench')
    mkdirSync(this.dir, { recursive: true })
  }

  private file(name: string): string { return join(this.dir, name) }

  readJson<T>(name: string, fallback: T): T {
    const f = this.file(name)
    if (!existsSync(f)) return fallback
    try { return JSON.parse(readFileSync(f, 'utf8')) as T } catch { return fallback }
  }

  // 原子写：先写临时文件再 rename，避免半截数据。
  writeJson(name: string, value: unknown): void {
    const f = this.file(name)
    const tmp = f + '.tmp'
    writeFileSync(tmp, JSON.stringify(value, null, 2), 'utf8')
    renameSync(tmp, f)
  }

  appendJsonl(name: string, value: unknown): void {
    appendFileSync(this.file(name), JSON.stringify(value) + '\n', 'utf8')
  }

  readJsonl<T>(name: string, limit = 1000): T[] {
    const f = this.file(name)
    if (!existsSync(f)) return []
    return readFileSync(f, 'utf8').split('\n').filter(Boolean).slice(-limit).map(l => { try { return JSON.parse(l) as T } catch { return null } }).filter(Boolean) as T[]
  }
}
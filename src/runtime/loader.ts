import type { ToolDefinition, ToolRunContext, AgentHandle, Disposable, JsonSchemaNode } from '../host/dsh-host.js'
import type { Catalog } from '../registry/catalog.js'
import type { ToolUniverseAdapter } from '../adapter/tooluniverse.js'
import { normalizeParameters } from '../adapter/schema.js'

export interface SchemaRecord {
  parameter?: Record<string, unknown>
  return_schema?: Record<string, unknown>
  test_examples?: unknown
}

export interface LoadedTool {
  registeredName: string
  originalName: string
  domains: string[]
  category: string | null
  loadedAt: string
  schemaTokens: number
  disposer: Disposable
}

export interface ActivityEntry {
  id: number
  time: string
  tool: string
  originalName: string
  source: string
  sessionId: string
  status: 'ok' | 'error'
  durationMs: number
  error?: string
  argsPreview: string
  resultPreview: string
}

export interface LoadOutcome {
  loaded: string[]
  skipped: string[]
  failed: { name: string; reason: string }[]
}

export interface LoaderConfig {
  maxLoadedPerSession: number
  maxSchemaTokensPerSession: number
  maxResultChars: number
  logging: boolean
}

export const defaultLoaderConfig: LoaderConfig = { maxLoadedPerSession: 40, maxSchemaTokensPerSession: 30_000, maxResultChars: 40_000, logging: true }

/** 估算单个工具 schema 注入模型上下文所耗 token（与 tokenMeter 启发式一致：≈字符数/4 + 常数）。 */
function estimateSchemaTokens(tool: { name: string; description: string; parameters: unknown }): number {
  return Math.ceil(JSON.stringify({ name: tool.name, description: tool.description, parameters: tool.parameters }).length / 4) + 8
}

const NAME_RE = /^[A-Za-z0-9_-]{1,64}$/

function preview(value: unknown, max = 400): string {
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  return text.length > max ? text.slice(0, max) + '…' : text
}

/** 活动日志：真实工具调用记录（环形缓冲）。 */
export class ActivityLog {
  private entries: ActivityEntry[] = []
  private nextId = 1
  constructor(private capacity = 500) {}
  record(entry: Omit<ActivityEntry, 'id'>): ActivityEntry {
    const full = { id: this.nextId++, ...entry }
    this.entries.push(full)
    if (this.entries.length > this.capacity) this.entries.shift()
    return full
  }
  list(limit = 100): ActivityEntry[] { return this.entries.slice(-limit).reverse() }
  clear(): void { this.entries = [] }
  get count(): number { return this.entries.length }
}

/** L4 第三级：把选中的 ToolUniverse 工具按需注册到当前 Agent 的 scope，代理执行到后端。 */
export class ToolLoader {
  private sessions = new Map<string, Map<string, LoadedTool>>()
  constructor(
    private adapter: ToolUniverseAdapter,
    private catalog: Catalog,
    private schemas: Record<string, SchemaRecord>,
    private activity: ActivityLog,
    config: Partial<LoaderConfig> = {},
  ) {
    this.config = { ...defaultLoaderConfig, ...config }
  }

  private config: LoaderConfig

  private sessionMap(sessionId: string): Map<string, LoadedTool> {
    let map = this.sessions.get(sessionId)
    if (!map) { map = new Map(); this.sessions.set(sessionId, map) }
    return map
  }

  listLoaded(sessionId: string): LoadedTool[] {
    return [...(this.sessions.get(sessionId)?.values() ?? [])]
  }

  loadedCount(sessionId: string): number { return this.sessions.get(sessionId)?.size ?? 0 }

  /** 当前会话已加载工具占用的 schema token 累计（用于预算可视化与上限）。 */
  schemaTokensUsed(sessionId: string): number {
    return [...(this.sessions.get(sessionId)?.values() ?? [])].reduce((a, t) => a + t.schemaTokens, 0)
  }

  updateConfig(partial: Partial<LoaderConfig>): void {
    Object.assign(this.config, partial)
  }

  registeredNameFor(originalName: string): string {
    const base = NAME_RE.test(originalName) ? originalName : `tu_${originalName.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 56)}`
    // run_code 为 PTC 保留名，避免占用导致 UNKNOWN_TOOL 冲突。
    return base === 'run_code' ? 'tu_run_code' : base
  }

  private async resolveSchema(originalName: string): Promise<SchemaRecord | null> {
    if (this.adapter.getState() === 'connected') {
      try {
        const infos = await this.adapter.getToolInfo(originalName, 'full')
        const info = infos.find(i => i.name === originalName) ?? infos[0]
        if (info?.parameter) return { parameter: info.parameter, return_schema: info.return_schema }
      } catch { /* fall back to bundled */ }
    }
    return this.schemas[originalName] ?? null
  }

  private buildTool(originalName: string, registeredName: string, schema: SchemaRecord): ToolDefinition {
    const meta = this.catalog.get(originalName)
    const description = (meta?.description ?? `ToolUniverse tool ${originalName}`).slice(0, 1024)
    const parameters: JsonSchemaNode = normalizeParameters(schema.parameter)
    const source = meta?.category ?? 'tooluniverse'
    const adapter = this.adapter
    const activity = this.activity
    const config = this.config
    const maxChars = this.config.maxResultChars
    return {
      name: registeredName,
      description: `[BioWorkbench · ${source}] ${description}`,
      parameters,
      output: {
        schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false },
        render: (_args, value) => [{ type: 'text', text: String(value?.text ?? '') }],
      },
      timeoutMs: (meta?.timeout ? meta.timeout * 1000 : 60_000),
      async execute(args: Record<string, unknown>, exec: ToolRunContext) {
        const sessionId = exec.agent?.session?.id ?? 'global'
        const started = Date.now()
        try {
          const outcome = await adapter.executeTool(originalName, args ?? {}, exec.signal)
          const durationMs = Date.now() - started
          let text = typeof outcome.value === 'string' ? outcome.value : JSON.stringify(outcome.value)
          if (text.length > maxChars) text = text.slice(0, maxChars) + `\n…[truncated ${text.length - maxChars} chars]`
          if (config.logging) activity.record({
            time: new Date().toISOString(), tool: registeredName, originalName, source, sessionId,
            status: outcome.ok ? 'ok' : 'error', durationMs,
            error: outcome.ok ? undefined : preview(outcome.value),
            argsPreview: preview(args), resultPreview: preview(outcome.value),
          })
          return { text }
        } catch (error) {
          const durationMs = Date.now() - started
          const message = error instanceof Error ? error.message : String(error)
          if (config.logging) activity.record({
            time: new Date().toISOString(), tool: registeredName, originalName, source, sessionId,
            status: 'error', durationMs, error: message, argsPreview: preview(args), resultPreview: '',
          })
          return { text: JSON.stringify({ ok: false, error: { code: 'execution_failed', message } }) }
        }
      },
    }
  }

  async load(agent: AgentHandle, names: string[]): Promise<LoadOutcome> {
    const sessionId = agent.session?.id ?? 'global'
    const map = this.sessionMap(sessionId)
    const outcome: LoadOutcome = { loaded: [], skipped: [], failed: [] }
    const toolsService = agent.ctx?.tools
    if (!toolsService?.register) {
      return { loaded: [], skipped: [], failed: names.map(name => ({ name, reason: 'agent tools service unavailable' })) }
    }
    for (const originalName of names) {
      const registeredName = this.registeredNameFor(originalName)
      if (map.has(registeredName)) { outcome.skipped.push(originalName); continue }
      if (map.size >= this.config.maxLoadedPerSession) {
        outcome.failed.push({ name: originalName, reason: `load budget reached (${this.config.maxLoadedPerSession})` })
        continue
      }
      if (toolsService.get?.(registeredName)) {
        outcome.failed.push({ name: originalName, reason: `name "${registeredName}" already registered in this scope` })
        continue
      }
      const meta = this.catalog.get(originalName)
      if (!meta) { outcome.failed.push({ name: originalName, reason: 'not in catalog' }); continue }
      const schema = await this.resolveSchema(originalName)
      if (!schema?.parameter) { outcome.failed.push({ name: originalName, reason: 'schema unavailable (backend offline and no bundled schema)' }); continue }
      try {
        const tool = this.buildTool(originalName, registeredName, schema)
        const schemaTokens = estimateSchemaTokens(tool)
        // Schema Token 预算：超出则拒绝加载（数量预算之外的第二道约束）。并发/累加均安全。
        const usedTokens = this.schemaTokensUsed(sessionId)
        if (usedTokens + schemaTokens > this.config.maxSchemaTokensPerSession) {
          outcome.failed.push({ name: originalName, reason: `schema token budget reached (${usedTokens + schemaTokens}>${this.config.maxSchemaTokensPerSession})` })
          continue
        }
        const disposer = toolsService.register(tool)
        map.set(registeredName, { registeredName, originalName, domains: meta.domains, category: meta.category, loadedAt: new Date().toISOString(), schemaTokens, disposer })
        outcome.loaded.push(originalName)
      } catch (error) {
        outcome.failed.push({ name: originalName, reason: error instanceof Error ? error.message : String(error) })
      }
    }
    return outcome
  }

  unload(agent: AgentHandle, names: string[]): { removed: string[]; notFound: string[] } {
    const sessionId = agent.session?.id ?? 'global'
    const map = this.sessions.get(sessionId)
    const removed: string[] = []
    const notFound: string[] = []
    for (const originalName of names) {
      const registeredName = this.registeredNameFor(originalName)
      const entry = map?.get(registeredName)
      if (!entry) { notFound.push(originalName); continue }
      try { entry.disposer() } catch { /* ignore */ }
      map!.delete(registeredName)
      removed.push(originalName)
    }
    return { removed, notFound }
  }

  cleanupSession(sessionId: string): void {
    const map = this.sessions.get(sessionId)
    if (!map) return
    for (const entry of map.values()) { try { entry.disposer() } catch { /* ignore */ } }
    this.sessions.delete(sessionId)
  }

  cleanupAll(): void {
    for (const sessionId of this.sessions.keys()) this.cleanupSession(sessionId)
  }
}
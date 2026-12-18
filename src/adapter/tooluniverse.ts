import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

export type BackendState = 'disconnected' | 'connecting' | 'connected' | 'error'

export interface AdapterConfig {
  command: string
  args: string[]
  env?: Record<string, string>
  connectTimeoutMs: number
  callTimeoutMs: number
}

export const defaultAdapterConfig: AdapterConfig = {
  command: 'uvx',
  args: ['tooluniverse'],
  connectTimeoutMs: 120_000,
  callTimeoutMs: 60_000,
}

export interface ToolInfo {
  name: string
  description?: string
  category?: string
  type?: string
  parameter?: Record<string, unknown>
  return_schema?: Record<string, unknown>
  required_api_keys?: string[]
  [key: string]: unknown
}

export interface ExecuteOutcome {
  ok: boolean
  value: unknown
  raw: string
  isError: boolean
}

type Listener = (state: BackendState) => void

/** L1：与 ToolUniverse 后端通信。v0.1 主后端为本地 stdio MCP（uvx tooluniverse，Compact Mode）。 */
export class ToolUniverseAdapter {
  private client: Client | null = null
  private transport: StdioClientTransport | null = null
  private state: BackendState = 'disconnected'
  private lastError = ''
  private serverVersion: unknown = null
  private instructions = ''
  private listeners = new Set<Listener>()
  private connecting: Promise<void> | null = null

  constructor(private config: AdapterConfig = defaultAdapterConfig) {}

  getState(): BackendState { return this.state }
  getLastError(): string { return this.lastError }
  getServerVersion(): unknown { return this.serverVersion }
  getInstructions(): string { return this.instructions }

  onStateChange(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private setState(state: BackendState, error = ''): void {
    this.state = state
    this.lastError = error
    for (const listener of this.listeners) listener(state)
  }

  async connect(): Promise<void> {
    if (this.state === 'connected') return
    if (this.connecting) return this.connecting
    this.connecting = this.doConnect()
    try {
      await this.connecting
    } finally {
      this.connecting = null
    }
  }

  private async doConnect(): Promise<void> {
    this.setState('connecting')
    try {
      const client = new Client({ name: 'bioworkbench', version: '0.1.0' })
      const transport = new StdioClientTransport({
        command: this.config.command,
        args: this.config.args,
        env: { ...process.env, ...(this.config.env ?? {}), PYTHONIOENCODING: 'utf-8' } as Record<string, string>,
        stderr: 'pipe',
      })
      const timer = setTimeout(() => transport.close().catch(() => {}), this.config.connectTimeoutMs)
      try {
        await client.connect(transport)
      } finally {
        clearTimeout(timer)
      }
      this.client = client
      this.transport = transport
      this.serverVersion = client.getServerVersion?.() ?? null
      this.instructions = client.getInstructions?.() ?? ''
      this.setState('connected')
    } catch (error) {
      this.client = null
      this.transport = null
      this.setState('error', error instanceof Error ? error.message : String(error))
      throw error
    }
  }

  async ensureConnected(): Promise<void> {
    if (this.state === 'connected' && this.client) return
    await this.connect()
  }

  private requireClient(): Client {
    if (!this.client || this.state !== 'connected') {
      throw new Error(`ToolUniverse backend not connected (state=${this.state}, lastError=${this.lastError})`)
    }
    return this.client
  }

  async listCompactTools(): Promise<ToolInfo[]> {
    const client = this.requireClient()
    const result = await client.listTools()
    return (result.tools ?? []) as ToolInfo[]
  }

  async getToolInfo(names: string | string[], detail: 'description' | 'full' = 'full'): Promise<ToolInfo[]> {
    const client = this.requireClient()
    const result = await client.callTool(
      { name: 'get_tool_info', arguments: { tool_names: names, detail_level: detail } },
      undefined,
      { timeout: this.config.callTimeoutMs },
    )
    const parsed = this.parseText(result)
    if (Array.isArray(parsed)) return parsed as ToolInfo[]
    if (parsed && typeof parsed === 'object' && Array.isArray((parsed as any).tools)) return (parsed as any).tools as ToolInfo[]
    if (parsed && typeof parsed === 'object' && 'name' in (parsed as any)) return [parsed as ToolInfo]
    return []
  }

  async findTools(query: string, options: { categories?: string[]; limit?: number } = {}): Promise<unknown> {
    const client = this.requireClient()
    const result = await client.callTool(
      { name: 'find_tools', arguments: { query, limit: options.limit ?? 10, ...(options.categories ? { categories: options.categories } : {}) } },
      undefined,
      { timeout: this.config.callTimeoutMs },
    )
    return this.parseText(result)
  }

  async executeTool(name: string, args: Record<string, unknown>, signal?: AbortSignal): Promise<ExecuteOutcome> {
    const client = this.requireClient()
    const result = await client.callTool(
      { name: 'execute_tool', arguments: { tool_name: name, arguments: args } },
      undefined,
      { timeout: this.config.callTimeoutMs, signal },
    )
    const raw = this.textOf(result)
    const value = this.safeParse(raw)
    const isError = Boolean((result as any).isError)
    const ok = !isError && !(value && typeof value === 'object' && (value as any).status === 'error')
    return { ok, value, raw, isError }
  }

  async close(): Promise<void> {
    try {
      await this.client?.close()
    } catch { /* ignore */ }
    this.client = null
    this.transport = null
    this.setState('disconnected')
  }

  private textOf(result: unknown): string {
    const content = (result as any)?.content
    if (!Array.isArray(content)) return ''
    return content.filter((c: any) => c?.type === 'text').map((c: any) => c.text ?? '').join('\n')
  }

  private safeParse(raw: string): unknown {
    try { return JSON.parse(raw) } catch { return raw }
  }

  private parseText(result: unknown): unknown {
    return this.safeParse(this.textOf(result))
  }
}
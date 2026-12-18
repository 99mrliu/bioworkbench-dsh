// 经源码核实的 DSH rc.4 宿主 API 子集声明（见 docs/architecture-decisions.md ADR-003）。
// 来源：app.asar 内 dsh-tools/dsh-agent-loop/dsh-client-connection 及 bioos-dsh/lib/*.js 实证。
// 仅声明本插件实际使用的接口；真实正确性由实际加载实验兜底。

export interface JsonSchemaNode {
  type?: string
  properties?: Record<string, JsonSchemaNode>
  required?: string[]
  items?: JsonSchemaNode
  enum?: unknown[]
  description?: string
  additionalProperties?: boolean | JsonSchemaNode
  [key: string]: unknown
}

export interface ContentBlock {
  type: 'text' | 'image' | 'resource' | string
  text?: string
  [key: string]: unknown
}

export interface ToolRunContext {
  callId: string
  agent: AgentHandle
  signal: AbortSignal
  deferContext?: () => unknown
  concludeTurn?: () => void
}

export interface ToolDefinition {
  name: string
  description: string
  parameters: JsonSchemaNode
  output: {
    schema: JsonSchemaNode
    render: (args: unknown, value: any) => ContentBlock[]
    presentationMeta?: (args: unknown, value: any) => Record<string, unknown>
  }
  execute: (args: any, exec: ToolRunContext) => Promise<unknown>
  timeoutMs?: number
  isConcurrencySafe?: boolean | ((args: any) => boolean)
  guidance?: string
}

export interface AgentHandle {
  ctx: HostContext
  session?: { id: string }
  [key: string]: unknown
}

export interface Disposable {
  (): void | Promise<void>
}

export interface ToolsService {
  register: (tool: ToolDefinition) => Disposable
  get: (name: string, scope?: unknown) => ToolDefinition | undefined
  getAll: (agent?: AgentHandle) => ToolDefinition[]
  restrict?: (options: { allow?: string[]; deny?: string[] }) => Disposable
}

export interface FetchRoute {
  path: string
  methods: string[]
  requestBody?: 'buffered' | 'stream'
  fetch: (request: Request) => Promise<Response> | Response
}

export interface ConnectionService {
  fetch: { register: (route: FetchRoute) => Disposable }
}

export interface SkillDefinition {
  name: string
  description: string
  content: string
  resourceBase?: { kind: 'directory'; path: string }
  provider?: string
  source?: string
  whenToUse?: string
}

export interface SkillsService {
  register: (skill: SkillDefinition) => Disposable
}

export interface SystemPromptService {
  section: (options: { name: string; order?: number; text: (ctx: { scope?: unknown; agent?: AgentHandle }) => string }) => Disposable
  context?: (options: { name: string; order?: number; required?: boolean; interpolate?: boolean; text: (ctx: { agent?: AgentHandle; scope?: unknown }) => string }) => Disposable
}

export interface HostContext {
  tools: ToolsService
  connection: ConnectionService
  skills: SkillsService
  systemPrompt: SystemPromptService
  effect: (execute: () => Disposable | void, label?: string) => Disposable
  get: (name: string) => any
  agents?: { get?: (sessionId: string) => AgentHandle | undefined; list?: () => AgentHandle[]; [key: string]: unknown }
  logger?: { info: (...a: unknown[]) => void; warn: (...a: unknown[]) => void; error: (...a: unknown[]) => void }
  [key: string]: unknown
}
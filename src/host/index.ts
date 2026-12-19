import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { HostContext, ToolDefinition, FetchRoute, ToolRunContext } from './dsh-host.js'
import { Catalog, enrichIndex, type CatalogIndex, type ToolMetadata } from '../registry/catalog.js'
import { ToolUniverseAdapter, defaultAdapterConfig, type AdapterConfig } from '../adapter/tooluniverse.js'
import { ToolLoader, ActivityLog, defaultLoaderConfig, type SchemaRecord } from '../runtime/loader.js'
import { routeTask, DOMAIN_KEYWORDS } from '../router/discovery.js'
import { SearchEngineV2 } from '../registry/search-v2.js'
import { DiscoveryEngine } from '../registry/discovery-engine.js'
import { PluginStore } from './store.js'
import { createWorkbenchRoutes } from './workbench.js'

export const name = 'bioworkbench-dsh'
export const inject = ['connection', 'tools', 'systemPrompt', 'skills', 'storage', 'agents']

const base = '/api/bioworkbench'
const loopback = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i

const dataUrl = (file: string) => fileURLToPath(new URL(`../../data/${file}`, import.meta.url))
const catalogIndex: CatalogIndex = JSON.parse(readFileSync(dataUrl('catalog-index.json'), 'utf8'))
let toolMetadata: ToolMetadata[] | null = null
try { toolMetadata = JSON.parse(readFileSync(dataUrl('metadata/tools.json'), 'utf8')) } catch { /* 无增强元数据时降级 */ }
const enrichedIndex = enrichIndex(catalogIndex, toolMetadata)
const schemas: Record<string, SchemaRecord> = JSON.parse(readFileSync(dataUrl('catalog-schemas.json'), 'utf8'))

const textOutput = {
  schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false },
  render: (_args: unknown, value: any) => [{ type: 'text' as const, text: String(value?.text ?? '') }],
}
const textResult = (value: unknown) => ({ text: JSON.stringify(value) })

function json(status: number, body: unknown): Response {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } })
}

interface Settings {
  backend: AdapterConfig
  candidateLimit: number
  loadBudget: number
  schemaTokenBudget: number
  logging: boolean
  autoConnect: boolean
}

export function apply(ctx: HostContext): void {
  const catalog = new Catalog(enrichedIndex)
  const activity = new ActivityLog()
  const settings: Settings = {
    backend: { ...defaultAdapterConfig },
    candidateLimit: 10,
    loadBudget: defaultLoaderConfig.maxLoadedPerSession,
    schemaTokenBudget: defaultLoaderConfig.maxSchemaTokensPerSession,
    logging: true,
    autoConnect: false,
  }
  const adapter = new ToolUniverseAdapter(settings.backend)
  const loader = new ToolLoader(adapter, catalog, schemas, activity, { ...defaultLoaderConfig, maxLoadedPerSession: settings.loadBudget, logging: settings.logging })
  const store = new PluginStore()
  const engine = new SearchEngineV2(catalog)
  // 默认纯轻量运行时：字段加权 BM25 + 领域软路由 + 意图/实体识别 + 多路融合 + 确定性重排，无任何模型依赖。
  // 向量语义（e5/BGE）与 cross-encoder 重排属独立实验模块，与正式运行时解耦：
  // 仅当显式设置 BIOWB_SEMANTIC=1 才启用向量通道（需自行准备索引与 @huggingface/transformers），默认不加载、不依赖。
  const semanticEnabled = process.env.BIOWB_SEMANTIC === '1'
  const semanticIndexPath = fileURLToPath(new URL('../../data/embeddings/index.json', import.meta.url))
  let semanticRetrieverPromise: Promise<any> | null = null
  const semanticProvider = semanticEnabled ? {
    available: () => { try { return readFileSync(semanticIndexPath).length > 0 } catch { return false } },
    search: async (query: string, limit: number) => {
      try {
        semanticRetrieverPromise ??= import('../registry/semantic.js').then(m => new m.SemanticRetriever({ indexPath: semanticIndexPath }))
        const retriever = await semanticRetrieverPromise
        const hits = await retriever.search(query, { limit })
        return (hits ?? []).map((h: any) => ({ name: h.name, score: h.score }))
      } catch { return [] }
    },
  } : null
  // v0.3 统一 Discovery Engine：所有 UI/Agent 检索入口共用（含中文、领域软路由、确定性重排）。
  const discovery = new DiscoveryEngine(catalog, semanticProvider)

  const rebuildAdapter = () => {
    loader.updateConfig({ maxLoadedPerSession: settings.loadBudget, maxSchemaTokensPerSession: settings.schemaTokenBudget, logging: settings.logging })
    adapter.reconfigure(settings.backend).catch(() => {})
  }

  const ALLOWED_COMMANDS = new Set(['uvx', 'uv', 'tooluniverse', 'tooluniverse-smcp-stdio', 'tu', 'python', 'python3', 'node'])
  const isAllowedCommand = (command: string) => ALLOWED_COMMANDS.has(command.split('/').pop() ?? '')

  const sessionIdOf = (exec: ToolRunContext) => exec.agent?.session?.id ?? 'global'

  const entryTools: ToolDefinition[] = [
    {
      name: 'bioworkbench_status',
      description: 'Report BioWorkbench status: ToolUniverse backend connection, catalog size and domain coverage, and tools loaded in the current session. Call first if unsure whether the backend is connected.',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
      output: textOutput,
      async execute(_args, exec) {
        const sessionId = sessionIdOf(exec)
        return textResult({
          backend: { state: adapter.getState(), serverVersion: adapter.getServerVersion(), lastError: adapter.getLastError() || undefined },
          catalog: catalog.stats(),
          loadedInSession: loader.listLoaded(sessionId).map(t => t.originalName),
          loadBudget: settings.loadBudget,
          schemaTokens: { used: loader.schemaTokensUsed(sessionId), budget: settings.schemaTokenBudget },
        })
      },
    },
    {
      name: 'bioworkbench_domains',
      description: 'List the biomedical research domains BioWorkbench organizes ToolUniverse tools into, with tool counts and example keywords. Use to understand available capabilities before discovering tools.',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
      output: textOutput,
      async execute() {
        return textResult({
          domains: catalog.domainList(),
          keywords: DOMAIN_KEYWORDS,
          totalTools: catalog.total,
        })
      },
    },
    {
      name: 'bioworkbench_find_tools',
      description: 'Discover candidate ToolUniverse tools for a research task. Agent-side discovery is English-first: normalize the user\'s request into a concise ENGLISH scientific query before calling (the agent does this translation itself). Searches the authoritative English catalog (original IDs, English descriptions, schemas), ranks candidates, falls back to global search if no domain match. Returns tool names, English summaries, domains and whether an API key is required. Then call bioworkbench_load_tools to activate chosen tools.',
      parameters: {
        type: 'object',
        properties: {
          task: { type: 'string', description: 'Concise ENGLISH scientific research query (normalized by the agent from the user request), e.g. "find protein structures and drug targets for human EGFR".' },
          domains: { type: 'array', items: { type: 'string' }, description: 'Optional explicit domain ids to restrict search.' },
          limit: { type: 'number', description: `Max candidates (default ${settings.candidateLimit}).` },
        },
        required: ['task'],
        additionalProperties: false,
      },
      output: textOutput,
      async execute(args: { task: string; domains?: string[]; limit?: number }) {
        const task = String(args.task ?? '')
        const result = await discovery.discover(task, { limit: args.limit ?? settings.candidateLimit, domains: args.domains, channels: { keyword: true, domain: false, semantic: true }, rerank: false })
        return textResult({
          intent: { id: result.intent.id, label: result.intent.label, species: result.species, entities: result.entities },
          total: result.candidates.length,
          debug: result.debug,
          candidates: result.candidates.map(c => ({
            name: c.tool.name,
            // 用简洁英文显示名+摘要替代冗长原始描述，降低候选 token 成本
            nameEn: c.tool.nameEn ?? undefined,
            description: (c.tool.summaryEn ?? c.tool.nameEn ?? c.tool.description).slice(0, 200),
            domains: c.tool.domains,
            category: c.tool.category, gated: c.tool.gated, available: c.tool.available,
            channels: c.channels, reasons: c.reasons, risks: c.risks, confidence: c.confidence,
          })),
        })
      },
    },
    {
      name: 'bioworkbench_load_tools',
      description: 'Dynamically load selected ToolUniverse tools into the CURRENT agent so they become callable in the next model step (native mode: by their native names; PTC mode: through the generated tools SDK inside run_code). Fetches each tool schema and registers an agent-scoped proxy that executes via ToolUniverse. Idempotent; respects the per-session load budget. Requires the backend connected for execution.',
      parameters: {
        type: 'object',
        properties: { tools: { type: 'array', items: { type: 'string' }, description: 'ToolUniverse tool names to load (from bioworkbench_find_tools).' } },
        required: ['tools'],
        additionalProperties: false,
      },
      output: textOutput,
      async execute(args: { tools: string[] }, exec) {
        if (adapter.getState() !== 'connected' && settings.autoConnect) {
          try { await adapter.connect() } catch { /* reported in outcome */ }
        }
        const outcome = await loader.load(exec.agent, Array.isArray(args.tools) ? args.tools : [])
        return textResult({ ...outcome, backend: adapter.getState(), loadedInSession: loader.listLoaded(sessionIdOf(exec)).map(t => t.originalName) })
      },
    },
    {
      name: 'bioworkbench_unload_tools',
      description: 'Remove previously loaded ToolUniverse tools from the current agent, releasing their registration.',
      parameters: {
        type: 'object',
        properties: { tools: { type: 'array', items: { type: 'string' } } },
        required: ['tools'],
        additionalProperties: false,
      },
      output: textOutput,
      async execute(args: { tools: string[] }, exec) {
        return textResult(loader.unload(exec.agent, Array.isArray(args.tools) ? args.tools : []))
      },
    },
  ]

  for (const tool of entryTools) ctx.effect(() => ctx.tools.register(tool), `bioworkbench: tool ${tool.name}`)

  // ---- HTTP API for the Web UI ----
  const guard = (request: Request): Response | null => {
    const host = request.headers.get('host') ?? ''
    const origin = request.headers.get('origin')
    if (!loopback.test(host) || request.headers.get('x-bioworkbench') !== '1' ||
      request.headers.get('sec-fetch-site') === 'cross-site' ||
      (origin && origin !== 'dsh-app://app' && origin !== `http://${host}` && origin !== `https://${host}`)) {
      return json(403, { message: 'Only the local Harness owner may access BioWorkbench.' })
    }
    return null
  }
  const route = (path: string, handler: (request: Request, url: URL) => Promise<unknown> | unknown, methods = ['GET']): FetchRoute => ({
    path: `${base}/${path}`, methods, requestBody: 'buffered',
    async fetch(request) {
      const denied = guard(request); if (denied) return denied
      if (!methods.includes(request.method)) return json(405, { message: 'Method not allowed.' })
      try {
        const url = new URL(request.url)
        return json(200, await handler(request, url))
      } catch (error) {
        const status = (error as any)?.status ?? 500
        return json(status, { message: error instanceof Error ? error.message : String(error) })
      }
    },
  })
  const readBody = async (request: Request): Promise<any> => {
    const declared = Number(request.headers.get('content-length') ?? 0)
    if (declared > 8192) throw Object.assign(new Error('request body too large'), { status: 413 })
    const text = await request.text()
    if (!text) return {}
    if (text.length > 8192) throw Object.assign(new Error('request body too large'), { status: 413 })
    try { return JSON.parse(text) } catch { throw Object.assign(new Error('invalid JSON body'), { status: 400 }) }
  }
  const sessionOf = (url: URL) => url.searchParams.get('session') ?? 'global'
  // 会话隔离：经 ctx.agents.get(sessionId) 解析该会话唯一 live agent，agent 级注册。
  // 不再用全局 ctx 伪造会话加载；无 live agent 时返回 409，不自动创建/恢复会话。
  const resolveAgent = (sessionId: string) => (ctx.agents?.get ? ctx.agents.get(sessionId) : undefined)
  const noAgent = () => Object.assign(new Error('当前会话没有活动的 Agent。请先在 Harness 中打开/新建一个会话。'), { status: 409 })

  const routes: FetchRoute[] = [
    route('overview', () => ({
      backend: { state: adapter.getState(), serverVersion: adapter.getServerVersion(), lastError: adapter.getLastError() || undefined, command: settings.backend.command, args: settings.backend.args },
      catalog: catalog.stats(),
      catalogVersion: catalog.version,
      activityCount: activity.count,
      settings: { candidateLimit: settings.candidateLimit, loadBudget: settings.loadBudget, logging: settings.logging, autoConnect: settings.autoConnect },
    })),
    route('domains', () => ({ domains: catalog.domainList(), keywords: DOMAIN_KEYWORDS })),
    route('tools', (_req, url) => {
      const q = url.searchParams.get('q') ?? ''
      const domains = url.searchParams.getAll('domain')
      const limit = Number(url.searchParams.get('limit') ?? 30)
      const offset = Number(url.searchParams.get('offset') ?? 0)
      const includeGated = url.searchParams.get('gated') !== 'exclude'
      const result = catalog.search(q, { domains, limit, offset, includeGated })
      return { ...result, tools: result.tools.map(t => ({ name: t.name, description: t.description.slice(0, 240), nameZh: t.nameZh ?? null, nameEn: t.nameEn ?? null, summaryZh: t.summaryZh ?? null, summaryEn: t.summaryEn ?? null, aliases: t.aliases ?? [], source: t.source ?? t.category, domains: t.domains, category: t.category, gated: t.gated })) }
    }),
    route('tool', (_req, url) => {
      const name = url.searchParams.get('name') ?? ''
      const meta = catalog.get(name)
      if (!meta) throw new Error('tool not found')
      const schema = schemas[name] ?? null
      return { ...meta, schema }
    }),
    route('search', async (_req, url) => {
      const task = url.searchParams.get('task') ?? ''
      const limit = Number(url.searchParams.get('limit') ?? settings.candidateLimit)
      // 统一走 Discovery Engine（与 find_tools / search2 同一核心检索），消除多实现分叉。
      const result = await discovery.discover(task, { limit, channels: { keyword: true, domain: false, semantic: true }, rerank: false })
      return {
        intent: { id: result.intent.id, label: result.intent.label, species: result.species, entities: result.entities },
        total: result.candidates.length,
        debug: result.debug,
        candidates: result.candidates.map(c => ({ name: c.tool.name, nameEn: c.tool.nameEn ?? undefined, description: (c.tool.summaryEn ?? c.tool.nameEn ?? c.tool.description).slice(0, 200), domains: c.tool.domains, category: c.tool.category, gated: c.tool.gated, available: c.tool.available, channels: c.channels, reasons: c.reasons, risks: c.risks, confidence: c.confidence })),
      }
    }),
    route('loaded', (_req, url) => ({ session: sessionOf(url), tools: loader.listLoaded(sessionOf(url)) })),
    route('load', async (request, url) => {
      const body = await readBody(request)
      const sessionId = body.session ?? sessionOf(url)
      const agent = resolveAgent(sessionId)
      if (!agent) throw noAgent()
      if (adapter.getState() !== 'connected') { try { await adapter.connect() } catch { /* outcome reports */ } }
      const outcome = await loader.load(agent, Array.isArray(body.tools) ? body.tools : [])
      return { ...outcome, backend: adapter.getState(), scope: 'agent' }
    }, ['POST']),
    route('unload', async (request, url) => {
      const body = await readBody(request)
      const sessionId = body.session ?? sessionOf(url)
      const agent = resolveAgent(sessionId)
      if (!agent) throw noAgent()
      return { ...loader.unload(agent, Array.isArray(body.tools) ? body.tools : []), scope: 'agent' }
    }, ['POST']),
    route('activity', (_req, url) => ({ entries: activity.list(Number(url.searchParams.get('limit') ?? 100)) })),
    route('backend', async (request) => {
      if (request.method === 'GET') return { state: adapter.getState(), serverVersion: adapter.getServerVersion(), lastError: adapter.getLastError() || undefined, config: settings.backend, instructions: adapter.getInstructions().slice(0, 4000) }
      const body = await readBody(request)
      if (body.command) {
        const cmd = String(body.command)
        if (!isAllowedCommand(cmd)) throw Object.assign(new Error('backend command not in allowlist'), { status: 400 })
        settings.backend.command = cmd
      }
      if (Array.isArray(body.args)) settings.backend.args = body.args.map(String).slice(0, 32)
      if (typeof body.autoConnect === 'boolean') settings.autoConnect = body.autoConnect
      rebuildAdapter()
      return { state: adapter.getState(), config: settings.backend }
    }, ['GET', 'POST']),
    route('backend-test', async () => {
      try {
        await adapter.connect()
        const tools = await adapter.listCompactTools()
        return { ok: true, state: adapter.getState(), serverVersion: adapter.getServerVersion(), compactTools: tools.map(t => t.name) }
      } catch (error) {
        return { ok: false, state: adapter.getState(), error: error instanceof Error ? error.message : String(error) }
      }
    }, ['POST']),
    route('settings', async (request) => {
      if (request.method === 'GET') return { candidateLimit: settings.candidateLimit, loadBudget: settings.loadBudget, logging: settings.logging, autoConnect: settings.autoConnect }
      const body = await readBody(request)
      if (typeof body.candidateLimit === 'number') settings.candidateLimit = Math.min(Math.max(body.candidateLimit, 1), 100)
      if (typeof body.loadBudget === 'number') settings.loadBudget = Math.min(Math.max(body.loadBudget, 1), 200)
      if (typeof body.logging === 'boolean') settings.logging = body.logging
      if (typeof body.autoConnect === 'boolean') settings.autoConnect = body.autoConnect
      loader.updateConfig({ maxLoadedPerSession: settings.loadBudget, maxSchemaTokensPerSession: settings.schemaTokenBudget, logging: settings.logging })
      return { candidateLimit: settings.candidateLimit, loadBudget: settings.loadBudget, logging: settings.logging, autoConnect: settings.autoConnect }
    }, ['GET', 'POST']),
    route('route', (_req, url) => ({ routed: routeTask(url.searchParams.get('task') ?? '') })),
    route('agents', () => ({ sessions: (ctx.agents?.list?.() ?? []).map((a: any) => a?.session?.id).filter(Boolean) })),
    // 验证用：直接读真实 agent 的工具可见性，证明会话级隔离（不依赖簿记）。
    route('scope-check', (_req, url) => {
      const sessionId = sessionOf(url)
      const toolName = url.searchParams.get('tool') ?? ''
      const agent = resolveAgent(sessionId)
      if (!agent) return { session: sessionId, hasAgent: false, visible: false, loaded: loader.listLoaded(sessionId).map(t => t.originalName) }
      const visible = (agent.ctx?.tools?.getAll?.(agent) ?? []).some((t: any) => t.name === toolName || t.name === loader.registeredNameFor(toolName))
      return { session: sessionId, hasAgent: true, tool: toolName, visible, loaded: loader.listLoaded(sessionId).map(t => t.originalName) }
    }),
  ]
  for (const r of routes) ctx.effect(() => ctx.connection.fetch.register(r), `bioworkbench: route ${r.path}`)

  // 会话 Agent 销毁时清理簿记（scoped 工具注册由 scope 自动回滚，disposer 幂等）。
  ;(ctx as any).on?.('agent/disposed', ({ agent }: any) => { if (agent?.session?.id) loader.cleanupSession(agent.session.id) })

  // v0.2 工作台路由 + 执行持久化（每条真实执行落盘 execution-log.jsonl）
  const origRecord = activity.record.bind(activity)
  ;(activity as any).record = (e: any) => { const full = origRecord(e); try { store.appendJsonl('execution-log.jsonl', full) } catch { /* ignore */ } return full }
  for (const r of createWorkbenchRoutes(ctx, { catalog, engine, discovery, adapter, loader, activity, store, settings, resolveAgent, sessionOf }, route, readBody)) {
    ctx.effect(() => ctx.connection.fetch.register(r), `bioworkbench: route ${r.path}`)
  }

  // ---- Entry skill ----
  try {
    const skillDir = fileURLToPath(new URL('../../skills/bioworkbench/', import.meta.url))
    const text = readFileSync(skillDir + 'SKILL.md', 'utf8')
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n?/)
    const body = match ? text.slice(match[0].length).trim() : text.trim()
    const descMatch = match?.[1]?.match(/^description:[ \t]*(.*)$/m)
    const description = descMatch?.[1]?.trim().replace(/^(['"])([\s\S]*)\1$/, '$2') ?? 'Biomedical research workbench powered by ToolUniverse.'
    ctx.effect(() => ctx.skills.register({
      name: 'bioworkbench', description, content: body,
      resourceBase: { kind: 'directory', path: skillDir }, provider: 'bioworkbench-dsh', source: 'bundled',
    }), 'bioworkbench: skill')
  } catch { /* skill optional */ }

  // ---- System prompt section ----
  ctx.effect(() => ctx.systemPrompt.section({
    name: 'tool:bioworkbench',
    order: 620,
    text: ({ scope }) => !ctx.tools.get('bioworkbench_find_tools', scope) ? '' :
      'For ANY biomedical or life-science research question (literature, genes, proteins, variants, drugs, targets, diseases, pathways, omics datasets), use BioWorkbench FIRST: call bioworkbench_find_tools with the task to discover candidate ToolUniverse tools, then bioworkbench_load_tools to activate the chosen ones, then CALL the loaded tool to get real database results. Do not rely on generic web search or your own memory for such scientific facts. Never answer factual questions from tool descriptions alone — execute the loaded tool and cite the returned database/source. BioWorkbench covers genomics, proteomics, drug/target, disease, pathways, literature, omics, etc. Use bioworkbench_domains to see capabilities and bioworkbench_status to check the backend. Note any credentials/dependencies a tool requires. Do not paste API keys in chat.',
  }), 'bioworkbench: prompt')

  ctx.effect(() => () => { loader.cleanupAll(); adapter.close().catch(() => {}) }, 'bioworkbench: lifetime')

  if (settings.autoConnect) adapter.connect().catch(() => {})
  ctx.logger?.info?.(`bioworkbench loaded: ${catalog.total} tools, ${catalog.domainList().length} domains`)
}
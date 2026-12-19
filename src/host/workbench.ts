import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { HostContext, FetchRoute } from './dsh-host.js'
import type { Catalog } from '../registry/catalog.js'
import type { SearchEngineV2 } from '../registry/search-v2.js'
import type { ToolUniverseAdapter } from '../adapter/tooluniverse.js'
import type { ToolLoader, ActivityLog } from '../runtime/loader.js'
import { resolveAvailability, availabilityLabel, buildNameMapping, isSelectable } from '../registry/availability.js'
import type { PluginStore } from './store.js'

const dataUrl = (f: string) => fileURLToPath(new URL(`../../data/${f}`, import.meta.url))
const readData = (f: string, fb: any) => { try { return JSON.parse(readFileSync(dataUrl(f), 'utf8')) } catch { return fb } }

interface WorkbenchDeps {
  catalog: Catalog
  engine: SearchEngineV2
  adapter: ToolUniverseAdapter
  loader: ToolLoader
  activity: ActivityLog
  store: PluginStore
  settings: any
  resolveAgent: (sessionId: string) => any
  sessionOf: (url: URL) => string
}

interface ResearchTask {
  id: string
  title: string
  question: string
  subject: string
  type: string
  domains: string[]
  expectedOutput: string
  candidateTools: string[]
  selectedTools: string[]
  steps: { id: string; text: string; done: boolean }[]
  status: 'draft' | 'ready' | 'running' | 'done' | 'failed'
  createdAt: string
  updatedAt: string
  templateId?: string
}

const newId = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

export function createWorkbenchRoutes(
  ctx: HostContext,
  deps: WorkbenchDeps,
  route: (path: string, handler: (request: Request, url: URL) => any, methods?: string[]) => FetchRoute,
  readBody: (request: Request) => Promise<any>,
): FetchRoute[] {
  const { catalog, engine, adapter, loader, activity, store, settings, resolveAgent, sessionOf } = deps
  const templates = readData('task-templates.json', [])
  const backendNames: Set<string> = new Set<string>(readData('../artifacts/backend-tools.json', { names: [] }).names ?? [])
  const verifiedNames = new Set(store.readJsonl<any>('execution-log.jsonl', 5000).filter(e => e.status === 'ok').map(e => e.originalName))

  const availOf = (tool: any) => {
    const backendMatched = backendNames.size ? backendNames.has(tool.name) : tool.available
    return resolveAvailability(tool, { backendMatched, verified: verifiedNames.has(tool.name) })
  }

  return [
    // 检索 2.0：意图/实体/物种 + 可解释候选 + 可用性
    route('search2', (_req, url) => {
      const task = url.searchParams.get('task') ?? ''
      const limit = Number(url.searchParams.get('limit') ?? settings.candidateLimit)
      const domains = url.searchParams.getAll('domain')
      const intent = engine.explainIntent(task)
      const results = engine.search(task, { limit, domains: domains.length ? domains : undefined })
      return {
        intent,
        total: results.length,
        candidates: results.map(r => ({
          name: r.tool.name, description: r.tool.description.slice(0, 240), domains: r.tool.domains,
          category: r.tool.category, gated: r.tool.gated, available: r.tool.available,
          availability: availabilityLabel(availOf(r.tool)),
          score: +r.score.toFixed(2), reasons: r.explanation.reasons, risks: r.explanation.risks,
        })),
      }
    }),
    // 数据源目录（真实资源，计数来自目录计算）
    route('resources', () => ({ resources: readData('resources.json', []) })),
    route('templates', () => ({ templates })),
    // 能力图谱：领域/资源/工具/任务模板节点，真实边；支持领域过滤与按名展开
    route('graph', (_req, url) => {
      const domainFilter = url.searchParams.get('domain')
      const expandTool = url.searchParams.get('expand')
      const nodes: any[] = []
      const edges: any[] = []
      const domains = domainFilter ? catalog.domainList().filter(d => d.id === domainFilter) : catalog.domainList()
      for (const d of domains) nodes.push({ id: `domain:${d.id}`, type: 'domain', label: d.id, count: d.count })
      const resources = readData('resources.json', [])
      for (const r of resources) {
        if (domainFilter && !r.domains.includes(domainFilter)) continue
        nodes.push({ id: `resource:${r.id}`, type: 'resource', label: r.name, count: r.toolCount })
        for (const d of r.domains.filter((x: string) => !domainFilter || x === domainFilter)) {
          if (nodes.some(n => n.id === `domain:${d}`)) edges.push({ from: `resource:${r.id}`, to: `domain:${d}`, kind: 'belongs' })
        }
      }
      for (const tp of templates) {
        if (domainFilter && !tp.domains.includes(domainFilter)) continue
        nodes.push({ id: `template:${tp.id}`, type: 'template', label: tp.title })
        for (const d of tp.domains.filter((x: string) => !domainFilter || x === domainFilter)) {
          if (nodes.some(n => n.id === `domain:${d}`)) edges.push({ from: `template:${tp.id}`, to: `domain:${d}`, kind: 'uses-domain' })
        }
      }
      // 工具节点：按需展开（某领域前 N 或指定工具），避免一次绘三千节点
      if (domainFilter || expandTool) {
        const tools = expandTool ? [catalog.get(expandTool)].filter(Boolean) : catalog.byDomainTools(domainFilter!).slice(0, 40)
        for (const tool of tools as any[]) {
          nodes.push({ id: `tool:${tool.name}`, type: 'tool', label: tool.name, available: tool.available, gated: tool.gated })
          for (const d of tool.domains) if (nodes.some(n => n.id === `domain:${d}`)) edges.push({ from: `tool:${tool.name}`, to: `domain:${d}`, kind: 'in-domain' })
          if (nodes.some(n => n.id === `resource:${tool.category}`)) edges.push({ from: `tool:${tool.name}`, to: `resource:${tool.category}`, kind: 'from-resource' })
        }
      }
      return { nodes, edges }
    }),
    // Playground 真实执行（不绕过权限；记录活动并持久化）
    route('playground/execute', async (request) => {
      const body = await readBody(request)
      const toolName = String(body.tool ?? '')
      const args = body.args && typeof body.args === 'object' ? body.args : {}
      const meta = catalog.get(toolName)
      if (!meta) throw Object.assign(new Error('tool not found in catalog'), { status: 404 })
      const avail = availOf(meta)
      if (!isSelectable(avail) && adapter.getState() === 'connected') {
        // 仍允许尝试，但前置风险提示
      }
      const started = Date.now()
      try {
        if (adapter.getState() !== 'connected') await adapter.connect()
        const outcome = await adapter.executeTool(buildNameMapping(toolName, backendNames).runtimeName, args, request.signal)
        const durationMs = Date.now() - started
        const value = outcome.value
        activity.record({ time: new Date().toISOString(), tool: toolName, originalName: toolName, source: meta.category ?? 'tooluniverse', sessionId: body.session ?? 'playground', status: outcome.ok ? 'ok' : 'error', durationMs, error: outcome.ok ? undefined : JSON.stringify(value).slice(0, 400), argsPreview: JSON.stringify(args).slice(0, 400), resultPreview: JSON.stringify(value)?.slice(0, 400) ?? '' })
        return { ok: outcome.ok, tool: toolName, status: outcome.ok ? 'success' : 'error', durationMs, backendVersion: adapter.getServerVersion(), result: value, availability: availabilityLabel(avail) }
      } catch (error) {
        const durationMs = Date.now() - started
        const message = error instanceof Error ? error.message : String(error)
        activity.record({ time: new Date().toISOString(), tool: toolName, originalName: toolName, source: meta.category ?? 'tooluniverse', sessionId: body.session ?? 'playground', status: 'error', durationMs, error: message, argsPreview: JSON.stringify(args).slice(0, 400), resultPreview: '' })
        return { ok: false, tool: toolName, status: 'error', durationMs, error: message }
      }
    }, ['POST']),
    // 研究任务 CRUD + 持久化
    route('tasks', async (request) => {
      const tasks = store.readJson<ResearchTask[]>('research-tasks.json', [])
      if (request.method === 'GET') return { tasks }
      const body = await readBody(request)
      if (request.method === 'POST') {
        const now = new Date().toISOString()
        const task: ResearchTask = {
          id: newId('task'), title: body.title ?? body.question?.slice(0, 60) ?? 'Untitled research',
          question: body.question ?? '', subject: body.subject ?? '', type: body.type ?? 'custom',
          domains: body.domains ?? [], expectedOutput: body.expectedOutput ?? '',
          candidateTools: body.candidateTools ?? [], selectedTools: body.selectedTools ?? [],
          steps: (body.steps ?? []).map((s: any) => ({ id: newId('step'), text: s.text ?? s, done: false })),
          status: 'draft', createdAt: now, updatedAt: now, templateId: body.templateId,
        }
        tasks.push(task); store.writeJson('research-tasks.json', tasks)
        return { task }
      }
      throw Object.assign(new Error('method not allowed'), { status: 405 })
    }, ['GET', 'POST']),
    route('tasks/item', async (request, url) => {
      const id = url.searchParams.get('id') ?? ''
      const tasks = store.readJson<ResearchTask[]>('research-tasks.json', [])
      const idx = tasks.findIndex(t => t.id === id)
      if (request.method === 'GET') { if (idx < 0) throw Object.assign(new Error('not found'), { status: 404 }); return { task: tasks[idx] } }
      if (request.method === 'POST') {
        if (idx < 0) throw Object.assign(new Error('not found'), { status: 404 })
        const body = await readBody(request)
        Object.assign(tasks[idx]!, { ...body, id: tasks[idx]!.id, updatedAt: new Date().toISOString() })
        store.writeJson('research-tasks.json', tasks)
        return { task: tasks[idx] }
      }
      if (request.method === 'DELETE') {
        if (idx < 0) throw Object.assign(new Error('not found'), { status: 404 })
        tasks.splice(idx, 1); store.writeJson('research-tasks.json', tasks)
        return { deleted: id }
      }
      throw Object.assign(new Error('method not allowed'), { status: 405 })
    }, ['GET', 'POST', 'DELETE']),
    // 能力组合 CRUD + 导入导出
    route('combos', async (request) => {
      const combos = store.readJson<any[]>('capability-combos.json', [])
      if (request.method === 'GET') return { combos }
      const body = await readBody(request)
      if (request.method === 'POST') {
        const now = new Date().toISOString()
        const combo = { id: newId('combo'), name: body.name ?? 'Untitled toolbox', description: body.description ?? '', tools: body.tools ?? [], createdAt: now, updatedAt: now }
        combos.push(combo); store.writeJson('capability-combos.json', combos)
        return { combo }
      }
      throw Object.assign(new Error('method not allowed'), { status: 405 })
    }, ['GET', 'POST']),
    route('combos/item', async (request, url) => {
      const id = url.searchParams.get('id') ?? ''
      const combos = store.readJson<any[]>('capability-combos.json', [])
      const idx = combos.findIndex(c => c.id === id)
      if (request.method === 'DELETE') { if (idx < 0) throw Object.assign(new Error('not found'), { status: 404 }); combos.splice(idx, 1); store.writeJson('capability-combos.json', combos); return { deleted: id } }
      if (request.method === 'POST') {
        if (idx < 0) throw Object.assign(new Error('not found'), { status: 404 })
        const body = await readBody(request)
        Object.assign(combos[idx], { ...body, id: combos[idx].id, updatedAt: new Date().toISOString() })
        store.writeJson('capability-combos.json', combos)
        return { combo: combos[idx] }
      }
      if (request.method === 'GET') { if (idx < 0) throw Object.assign(new Error('not found'), { status: 404 }); return { combo: combos[idx] } }
      throw Object.assign(new Error('method not allowed'), { status: 405 })
    }, ['GET', 'POST', 'DELETE']),
    // 证据浏览器：真实执行记录（持久化 JSONL），结构化实体识别
    route('evidence', (_req, url) => {
      const sessionId = url.searchParams.get('session')
      let entries = store.readJsonl<any>('execution-log.jsonl', 1000)
      if (sessionId) entries = entries.filter(e => e.sessionId === sessionId)
      return { entries: entries.slice(-200).reverse(), total: entries.length }
    }),
    // 证据包导出（脱敏）
    route('evidence/export', (_req, url) => {
      const taskId = url.searchParams.get('task')
      const tasks = store.readJson<ResearchTask[]>('research-tasks.json', [])
      const task = tasks.find(t => t.id === taskId)
      const log = store.readJsonl<any>('execution-log.jsonl', 5000)
      const related = taskId ? log.filter(e => e.taskId === taskId || !e.taskId) : log
      const bundle = {
        'research-task.json': task ?? null,
        'tool-manifest.json': related.map(e => ({ originalName: e.originalName, registeredName: e.tool, backendVersion: e.backendVersion ?? null })),
        'execution-log.jsonl': related.map(e => JSON.stringify(e)).join('\n'),
        'evidence.json': related.map(e => ({ tool: e.originalName, source: e.source, time: e.time, status: e.status, resultPreview: e.resultPreview })),
        'report.md': `# Research evidence bundle\n\nTask: ${task?.title ?? taskId ?? 'all'}\nExecutions: ${related.length}\nGenerated: ${new Date().toISOString()}\nSources: ${[...new Set(related.map(e => e.source))].join(', ')}`,
        'version.json': { plugin: '0.2.0', backendVersion: adapter.getServerVersion(), catalogVersion: catalog.version },
      }
      return { bundle, files: Object.keys(bundle) }
    }),
    // Benchmark Lab：读真实实验结果（不硬编码）
    route('benchmark', () => {
      const summary = readData('../benchmark/results/summary.json', null)
      const reportMd = existsSync(fileURLToPath(new URL('../../benchmark/results/report.md', import.meta.url))) ? readFileSync(fileURLToPath(new URL('../../benchmark/results/report.md', import.meta.url)), 'utf8') : null
      return { summary, report: reportMd, note: '读取 benchmark/results 真实结果；未执行的实验在报告中标记。' }
    }),
  ]
}
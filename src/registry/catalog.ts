export interface CatalogTool {
  name: string
  category: string | null
  source_file: string | null
  type: string | null
  description: string
  domains: string[]
  required_api_keys: string[]
  gated: boolean
  timeout: number | null
  has_parameter: boolean
  available: boolean
}

export interface DomainMeta { zh: string; en: string }

export interface CatalogIndex {
  version: string
  source: string
  total: number
  domains: Record<string, DomainMeta>
  tools: CatalogTool[]
}

export interface SearchOptions {
  domains?: string[]
  limit?: number
  offset?: number
  includeGated?: boolean
}

export interface SearchResult {
  total: number
  limit: number
  offset: number
  tools: CatalogTool[]
}

const STOPWORDS = new Set(['the', 'a', 'an', 'of', 'for', 'and', 'or', 'to', 'in', 'on', 'with', 'by', 'is', 'are', 'be', 'get', 'find', 'search', 'query', 'tool', 'tools', 'data', 'database', 'information', 'about', 'what', 'which', 'how'])

function tokenize(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9_]+/).filter(t => t.length >= 2 && !STOPWORDS.has(t))
}

/** L2：本地生物医学工具目录与搜索索引。索引由 scripts/build_index.py 从 ToolUniverse 源码生成。 */
export class Catalog {
  private byName = new Map<string, CatalogTool>()
  private byDomain = new Map<string, CatalogTool[]>()
  private tokens = new Map<string, { name: Set<string>; desc: Set<string>; cat: Set<string> }>()
  readonly version: string
  readonly source: string
  readonly domains: Record<string, DomainMeta>

  constructor(index: CatalogIndex) {
    this.version = index.version
    this.source = index.source
    this.domains = index.domains
    for (const tool of index.tools) {
      this.byName.set(tool.name, tool)
      for (const domain of tool.domains) {
        const list = this.byDomain.get(domain) ?? []
        list.push(tool)
        this.byDomain.set(domain, list)
      }
      this.tokens.set(tool.name, {
        name: new Set(tokenize(tool.name)),
        desc: new Set(tokenize(tool.description)),
        cat: new Set(tokenize(tool.category ?? '')),
      })
    }
  }

  get total(): number { return this.byName.size }

  /** 全量工具（不受 search 的 limit 上限截断），供检索引擎建索引。 */
  all(): CatalogTool[] { return [...this.byName.values()] }

  get(name: string): CatalogTool | undefined { return this.byName.get(name) }

  domainList(): { id: string; zh: string; en: string; count: number }[] {
    return Object.entries(this.domains).map(([id, meta]) => ({
      id, zh: meta.zh, en: meta.en, count: this.byDomain.get(id)?.length ?? 0,
    })).sort((a, b) => b.count - a.count)
  }

  byDomainTools(domain: string): CatalogTool[] { return this.byDomain.get(domain) ?? [] }

  stats(): { total: number; classified: number; unclassified: number; gated: number; available: number; coverage: number; domains: { id: string; count: number }[] } {
    let unclassified = 0
    let gated = 0
    let available = 0
    for (const tool of this.byName.values()) {
      if (tool.domains.length === 1 && tool.domains[0] === 'unclassified') unclassified++
      if (tool.gated) gated++
      if (tool.available) available++
    }
    const classified = this.total - unclassified
    return {
      total: this.total,
      classified,
      unclassified,
      gated,
      available,
      coverage: this.total ? classified / this.total : 0,
      domains: this.domainList().map(d => ({ id: d.id, count: d.count })),
    }
  }

  private score(tool: CatalogTool, queryTokens: string[]): number {
    const tok = this.tokens.get(tool.name)
    if (!tok || queryTokens.length === 0) return 0
    let score = 0
    const lowerName = tool.name.toLowerCase()
    for (const q of queryTokens) {
      if (lowerName === q) score += 20
      if (lowerName.includes(q)) score += 6
      if (tok.name.has(q)) score += 4
      if (tok.cat.has(q)) score += 3
      if (tok.desc.has(q)) score += 2
    }
    const matched = queryTokens.filter(q => tok.name.has(q) || tok.desc.has(q) || tok.cat.has(q) || lowerName.includes(q)).length
    score += matched * 2
    if (matched === queryTokens.length) score += 5
    return score
  }

  search(query: string, options: SearchOptions = {}): SearchResult {
    const rawLimit = Number(options.limit ?? 20)
    const rawOffset = Number(options.offset ?? 0)
    const limit = Math.min(Math.max(Number.isFinite(rawLimit) ? rawLimit : 20, 1), 200)
    const offset = Math.max(Number.isFinite(rawOffset) ? rawOffset : 0, 0)
    const includeGated = options.includeGated ?? true
    const domainFilter = options.domains?.length ? new Set(options.domains) : null
    const queryTokens = tokenize(query)

    let pool: CatalogTool[]
    if (domainFilter) {
      const seen = new Set<string>()
      pool = []
      for (const domain of domainFilter) {
        for (const tool of this.byDomain.get(domain) ?? []) {
          if (!seen.has(tool.name)) { seen.add(tool.name); pool.push(tool) }
        }
      }
    } else {
      pool = [...this.byName.values()]
    }
    if (!includeGated) pool = pool.filter(t => !t.gated)

    let scored: { tool: CatalogTool; score: number }[]
    if (queryTokens.length === 0) {
      scored = pool.map(tool => ({ tool, score: 0 }))
    } else {
      scored = pool.map(tool => ({ tool, score: this.score(tool, queryTokens) })).filter(s => s.score > 0)
      scored.sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name))
    }
    const total = scored.length
    const tools = scored.slice(offset, offset + limit).map(s => s.tool)
    return { total, limit, offset, tools }
  }
}
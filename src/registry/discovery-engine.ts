// v0.3 统一 Discovery Engine：所有 UI/Agent 检索入口共用这一套核心逻辑。
// 通道：A 关键词(多字段BM25) / B 领域(软路由) / C 语义向量(可选，可降级) → RRF 融合 → 意图/实体/物种/可用性重排。
import type { Catalog, CatalogTool } from './catalog.js'
import { detectIntent, extractSpecies, type IntentType, INTENT_LABELS } from './intent.js'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export interface DiscoveryCandidate {
  tool: CatalogTool
  score: number
  channels: string[]          // 命中通道：keyword/domain/semantic
  reasons: string[]
  risks: string[]
  confidence: 'exact' | 'semantic' | 'low'
}

export interface DiscoveryResult {
  query: string
  intent: { id: IntentType; label: { zh: string; en: string } }
  species: string[]
  entities: string[]
  cnTerms: string[]
  candidates: DiscoveryCandidate[]
  debug: { keywordCount: number; domainCount: number; semanticCount: number; semanticAvailable: boolean; degraded: boolean }
}

interface SemanticProvider {
  available: () => boolean
  search: (query: string, limit: number) => Promise<{ name: string; score: number }[]>
}

/** RRF 融合可调参数：k、各通道权重，以及"单通道强命中"奖励（纠正 RRF 偏向"两通道都平庸"的偏差）。 */
export interface FusionConfig {
  k?: number
  keywordWeight?: number
  domainWeight?: number
  semanticWeight?: number
  bestChannelBonus?: number
}

const CN = JSON.parse(readFileSync(fileURLToPath(new URL('../../data/cn-concepts.json', import.meta.url)), 'utf8')) as Record<string, { en: string[]; domains: string[] }>
const CN_KEYS = Object.keys(CN).sort((a, b) => b.length - a.length)

const STOP = new Set(['the', 'a', 'an', 'of', 'for', 'and', 'or', 'to', 'in', 'on', 'with', 'by', 'is', 'are', 'be', 'get', 'find', 'search', 'query', 'tool', 'tools', 'data', 'about', 'what', 'which', 'how', 'that', 'this', 'from', 'an', '的', '了', '我', '你', '要', '想', '帮', '一下', '请', '能否', '可以'])

// 标识符/实体边界：基因符号、UniProt、PMID、GSE、ChEMBL、PDB 等。EGFR≠eGFR。
function extractIdentifiers(query: string): string[] {
  const out = new Set<string>()
  const patterns = [
    /\bP\d{5}\b/g,                    // UniProt accession P04637
    /\bPMID:?\s*\d{6,8}\b/gi,          // PMID
    /\bGSE\d{4,6}\b/g,                 // GEO series
    /\bCHEMBL\d+\b/gi,                 // ChEMBL
    /\b[0-9][A-Z0-9]{3}\b/g,           // PDB id like 1TUP
    /\bHGNC:\d+\b/gi,                  // HGNC
    /\b[A-Z][A-Z0-9]{2,7}\b/g,         // gene symbol TP53/EGFR/BRCA1
  ]
  for (const re of patterns) for (const m of query.match(re) ?? []) {
    const v = m.toString()
    if (!/^(THE|AND|FOR|WITH|DNA|RNA|ATP|API|JSON|HTTP|URL)$/.test(v)) out.add(v)
  }
  return [...out]
}

/** 中文分词：对中文串做词典最长匹配 + CJK bigram 兜底；保留英文/标识符 token。 */
function segmentQuery(query: string): { cnTerms: string[]; enTerms: string[]; cnMatched: string[] } {
  const cnMatched: string[] = []
  const enTerms: string[] = []
  const cnTerms: string[] = []
  // 英文/数字/标识符 token
  for (const tok of query.split(/[^A-Za-z0-9_]+/)) {
    const l = tok.toLowerCase()
    if (l.length >= 2 && !STOP.has(l)) enTerms.push(l)
  }
  // 中文串逐段最长匹配
  const cnRuns = query.match(/[一-鿿]+/g) ?? []
  for (const run of cnRuns) {
    let i = 0
    while (i < run.length) {
      let matched = false
      for (const key of CN_KEYS) {
        if (run.startsWith(key, i)) { cnMatched.push(key); cnTerms.push(...CN[key]!.en); i += key.length; matched = true; break }
      }
      if (!matched) {
        // 未命中：取 2 字 bigram 作为弱中文检索词
        if (i + 2 <= run.length) cnTerms.push(run.slice(i, i + 2))
        i += 1
      }
    }
  }
  return { cnTerms, enTerms, cnMatched }
}

export class DiscoveryEngine {
  private docs = new Map<string, { name: Map<string, number>; kw: Map<string, number>; desc: Map<string, number>; cat: Map<string, number>; len: number }>()
  private df = new Map<string, number>()
  private N = 0
  private avgLen = 0
  private readonly k1 = 1.2
  private readonly b = 0.75

  constructor(private catalog: Catalog, private semantic?: SemanticProvider | null) {
    const tools = catalog.all()
    this.N = tools.length
    let totalLen = 0
    for (const tool of tools) {
      // 名称：原始 ID + 英文显示名 + 别名（权威匹配，权重最高）
      const name = this.tf(this.tokenizeField([tool.name.replace(/_/g, ' '), tool.nameEn, ...(tool.aliases ?? [])].filter(Boolean).join(' ')))
      // 关键词：中英关键词 + 中文显示名（跨语言直接命中）
      const kw = this.tf(this.tokenizeField([...(tool.keywordsEn ?? []), ...(tool.keywordsZh ?? []), tool.nameZh].filter(Boolean).join(' ')))
      // 描述：原始英文描述 + 中英摘要
      const desc = this.tf(this.tokenizeField([tool.description, tool.summaryEn, tool.summaryZh].filter(Boolean).join(' ')))
      // 类目：category + 领域 + 子领域 + 数据源
      const cat = this.tf(this.tokenizeField([tool.category, ...tool.domains, tool.subdomain, tool.source].filter(Boolean).join(' ')))
      const len = [...name.values(), ...kw.values(), ...desc.values()].reduce((a, b) => a + b, 0)
      this.docs.set(tool.name, { name, kw, desc, cat, len })
      totalLen += len
      for (const term of new Set([...name.keys(), ...kw.keys(), ...desc.keys(), ...cat.keys()])) this.df.set(term, (this.df.get(term) ?? 0) + 1)
    }
    this.avgLen = totalLen / Math.max(this.N, 1)
  }

  /** 中英混合分词：英文/数字小写词 token；中文整词（2-6 字）+ bigram（保证查询 bigram 命中元数据整词）。 */
  private tokenizeField(text: string): string[] {
    const out: string[] = []
    for (const raw of text.toLowerCase().split(/[^a-z0-9_一-鿿]+/)) {
      if (!raw) continue
      if (/^[一-鿿]+$/.test(raw)) {
        if (raw.length >= 2 && raw.length <= 6 && !STOP.has(raw)) out.push(raw)
        for (let i = 0; i + 2 <= raw.length; i++) out.push(raw.slice(i, i + 2))
      } else if (raw.length >= 2 && !STOP.has(raw)) {
        out.push(raw)
      }
    }
    return out
  }
  private tf(tokens: string[]): Map<string, number> { const m = new Map<string, number>(); for (const t of tokens) m.set(t, (m.get(t) ?? 0) + 1); return m }
  private idf(term: string): number { const df = this.df.get(term) ?? 0; return Math.log(1 + (this.N - df + 0.5) / (df + 0.5)) }

  private bm25(toolName: string, terms: { term: string; weight: number }[]): { score: number; matched: string[] } {
    const doc = this.docs.get(toolName)
    if (!doc) return { score: 0, matched: [] }
    let score = 0
    const matched: string[] = []
    const norm = 1 - this.b + this.b * (doc.len / this.avgLen)
    for (const { term, weight } of terms) {
      const idf = this.idf(term)
      let fs = 0
      for (const [fieldMap, fw] of [[doc.name, 4], [doc.kw, 3], [doc.cat, 2], [doc.desc, 1]] as [Map<string, number>, number][]) {
        const tf = fieldMap.get(term) ?? 0
        if (tf > 0) fs += fw * idf * (tf * (this.k1 + 1)) / (tf + this.k1 * norm)
      }
      if (fs > 0) { matched.push(term); score += fs * weight }
    }
    return { score, matched }
  }

  async discover(query: string, options: { limit?: number; domains?: string[]; includeUnavailable?: boolean; channels?: { keyword?: boolean; domain?: boolean; semantic?: boolean }; rerank?: boolean; fusion?: FusionConfig } = {}): Promise<DiscoveryResult> {
    const limit = Math.min(Math.max(options.limit ?? 10, 1), 100)
    const useKeyword = options.channels?.keyword !== false
    const useDomain = options.channels?.domain !== false
    const useSemantic = options.channels?.semantic !== false
    const doRerank = options.rerank !== false
    const intent = detectIntent(query)
    const species = extractSpecies(query)
    const identifiers = extractIdentifiers(query)
    const { cnTerms, enTerms, cnMatched } = segmentQuery(query)

    // 构造加权检索词：英文/标识符 1.0，中文展开英文 0.7，中文原词（用于字段里中文命中文本）0.5，标识符 1.5
    const terms: { term: string; weight: number }[] = []
    const seen = new Set<string>()
    const push = (term: string, weight: number) => { const t = term.toLowerCase(); if (!seen.has(t) && t.length >= 2) { seen.add(t); terms.push({ term: t, weight }) } }
    for (const t of enTerms) push(t, 1)
    for (const t of cnTerms) push(t, 0.7)
    for (const id of identifiers) push(id, 1.5)
    // 中文表层 token（整词 + bigram）：直接命中中文名/中文关键词/中文摘要，与英文扩展互补
    for (const t of this.tokenizeField(query)) if (/[一-鿿]/.test(t)) push(t, 0.6)

    // 领域软路由（非硬过滤）：命中的领域
    const routedDomains = new Set<string>()
    for (const key of cnMatched) for (const d of CN[key]!.domains) routedDomains.add(d)
    // 英文领域关键词（复用 intent 的领域词）
    const lowerQuery = query.toLowerCase()
    const DOMAIN_EN: Record<string, string> = { literature: 'literature_evidence', pubmed: 'literature_evidence', paper: 'literature_evidence', gene: 'genomics', genome: 'genomics', variant: 'genomics', protein: 'proteomics', structure: 'proteomics', pathway: 'pathways_networks', interaction: 'pathways_networks', drug: 'drug_target', compound: 'drug_target', disease: 'disease_phenotype', phenotype: 'disease_phenotype', expression: 'transcriptomics', transcriptome: 'transcriptomics', 'single cell': 'single_cell', 'single-cell': 'single_cell', metabolite: 'metabolomics', metabolomics: 'metabolomics', methylation: 'epigenomics', epigenetic: 'epigenomics', 'multi-omics': 'multi_omics' }
    for (const [kw, d] of Object.entries(DOMAIN_EN)) if (lowerQuery.includes(kw)) routedDomains.add(d)
    if (intent === 'literature_search') routedDomains.add('literature_evidence')
    if (intent === 'known_structure_retrieval' || intent === 'structure_prediction') routedDomains.add('proteomics')
    if (intent === 'pathway_retrieval' || intent === 'enrichment_analysis') routedDomains.add('pathways_networks')
    if (intent === 'drug_target_association') routedDomains.add('drug_target')
    if (intent === 'dataset_discovery') routedDomains.add('transcriptomics')

    // 通道 A：关键词 BM25（全量）
    const keywordRanked: { name: string; score: number; matched: string[] }[] = []
    if (useKeyword) {
      for (const tool of this.catalog.all()) {
        const { score, matched } = this.bm25(tool.name, terms)
        if (score > 0) keywordRanked.push({ name: tool.name, score, matched })
      }
      keywordRanked.sort((a, b) => b.score - a.score)
    }

    // 通道 B：领域（软）——路由领域内的工具，按"领域命中数 × 可用性 × 关键词相关度"排序（有区分度，非同分灌水）
    const kwScoreOf = new Map<string, number>(keywordRanked.map(k => [k.name, k.score]))
    const domainRanked: { name: string; score: number }[] = []
    if (useDomain && routedDomains.size) {
      for (const tool of this.catalog.all()) {
        const hit = tool.domains.filter(d => routedDomains.has(d)).length
        if (hit > 0) domainRanked.push({ name: tool.name, score: hit * (tool.available ? 1 : 0.3) * (1 + (kwScoreOf.get(tool.name) ?? 0)) })
      }
      domainRanked.sort((a, b) => b.score - a.score)
    }

    // 通道 C：语义（可选，可降级）
    let semanticRanked: { name: string; score: number }[] = []
    const semanticAvailable = Boolean(this.semantic?.available?.())
    if (useSemantic && semanticAvailable && this.semantic) {
      try { semanticRanked = await this.semantic.search(query, 50) } catch { semanticRanked = [] }
    }

    // RRF 融合（可调）。bestChannelBonus 奖励"在某一通道排名靠前"的工具，纠正 RRF 偏向"两通道都平庸"的偏差。
    const k = options.fusion?.k ?? 60
    const bestChannelBonus = options.fusion?.bestChannelBonus ?? 0
    const fused = new Map<string, { score: number; channels: Set<string>; matched: string[]; bestRank: number }>()
    const addRrf = (ranked: { name: string; score: number }[], channel: string, weight: number) => {
      ranked.forEach((r, i) => {
        const cur = fused.get(r.name) ?? { score: 0, channels: new Set<string>(), matched: [], bestRank: Infinity }
        cur.score += weight / (k + i + 1)
        if (i < cur.bestRank) cur.bestRank = i
        cur.channels.add(channel)
        if (channel === 'keyword') cur.matched = (keywordRanked.find(kr => kr.name === r.name)?.matched) ?? []
        fused.set(r.name, cur)
      })
    }
    addRrf(keywordRanked.slice(0, 100), 'keyword', options.fusion?.keywordWeight ?? 1.0)
    addRrf(domainRanked.slice(0, 100), 'domain', options.fusion?.domainWeight ?? 0.8)
    addRrf(semanticRanked, 'semantic', options.fusion?.semanticWeight ?? 1.0)
    if (bestChannelBonus > 0) {
      for (const f of fused.values()) if (Number.isFinite(f.bestRank)) f.score += bestChannelBonus / (k + f.bestRank + 1)
    }

    // 重排：意图/实体/物种/可用性 + 解释
    const STRUCTURE_DB = ['rcsb', 'pdb', 'pdbe', 'alphafold', 'esm_atlas', 'emdb', 'cryoet', 'cryoem', 'modelarchive', 'alphafill', 'ped']
    const STRUCTURE_PRED = ['boltz', 'predict', 'nvidia_nim', 'alphafold_predict']
    const PATHOGEN = ['bvbrc', 'pathogen', 'bacterial', 'bacteria', 'viral', 'virus', 'vbio', 'patric']
    const NEURO = ['allen_brain', 'neurovault', 'neuromorpho', 'allen_cell']
    const candidates: DiscoveryCandidate[] = []
    for (const [name, f] of fused) {
      const tool = this.catalog.get(name)
      if (!tool) continue
      if (!doRerank) {
        candidates.push({ tool, score: f.score, channels: [...f.channels], reasons: [...f.channels], risks: [], confidence: 'low' })
        continue
      }
      let score = f.score
      const reasons = [...f.channels]
      const risks: string[] = []
      const catLower = (tool.category ?? '').toLowerCase()
      const nameLower = tool.name.toLowerCase()
      const descLower = (tool.description ?? '').toLowerCase()

      // 显式数据库/工具名命中：查询点名某数据库/工具时，其同族工具应显著靠前（通用规则）
      const GENERIC_BRAND = new Set(['get', 'search', 'fetch', 'query', 'list', 'compute', 'find', 'retrieve', 'download', 'convert', 'predict', 'analyze'])
      const brand = (tool.name.split('_')[0] ?? '').toLowerCase()
      const sourceSegs = (tool.source ?? tool.category ?? '').toLowerCase().split(/[^a-z0-9]+/)
      const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      if (lowerQuery.includes(nameLower)) { score *= 1.6; reasons.push('explicit-tool-name') }
      else if ((brand.length >= 4 && !GENERIC_BRAND.has(brand) && new RegExp(`\\b${escapeRe(brand)}\\b`, 'i').test(query))
        || sourceSegs.some(seg => seg.length >= 4 && !GENERIC_BRAND.has(seg) && lowerQuery.includes(seg))) {
        score *= 1.18; reasons.push('explicit-db-match')
      }

      if (intent === 'known_structure_retrieval') {
        if (STRUCTURE_DB.some(s => catLower.includes(s)) || nameLower.includes('pdb') || nameLower.includes('rcsb')) { score *= 1.2; reasons.push('known-structure-db') }
        if (NEURO.some(s => catLower.includes(s))) { score *= 0.6; risks.push('not-molecular-structure') }
        if (STRUCTURE_PRED.some(s => catLower.includes(s) || nameLower.includes(s)) || descLower.includes('predict')) { score *= 0.75; risks.push('prediction-not-retrieval') }
      } else if (intent === 'structure_prediction') {
        if (STRUCTURE_PRED.some(s => catLower.includes(s) || nameLower.includes(s)) || descLower.includes('predict')) { score *= 1.2; reasons.push('prediction-capable') }
      }
      if (species.includes('human') && PATHOGEN.some(s => catLower.includes(s) || descLower.includes(s))) { score *= 0.6; risks.push('pathogen-scope-mismatch') }
      if (species.includes('human') && (descLower.includes('human') || descLower.includes('homo sapiens'))) { score *= 1.05; reasons.push('species-human') }
      if (identifiers.length && identifiers.some(g => nameLower.includes(g.toLowerCase()) || descLower.includes(g.toLowerCase()))) { score *= 1.2; reasons.push('entity-match') }
      if (!tool.available) { if (!options.includeUnavailable) { score *= 0.1; risks.push('unavailable-backend') } }
      if (tool.gated) { score *= 0.85; risks.push(`requires-credentials:${tool.required_api_keys.join(',')}`) }
      if (routedDomains.size && tool.domains.some(d => routedDomains.has(d))) reasons.push('domain-routed')
      const confidence: 'exact' | 'semantic' | 'low' = f.channels.has('keyword') && f.matched.length >= 2 ? 'exact' : f.channels.has('semantic') ? 'semantic' : 'low'
      candidates.push({ tool, score, channels: [...f.channels], reasons, risks, confidence })
    }
    candidates.sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name))
    const top = candidates.slice(0, limit)

    return {
      query,
      intent: { id: intent, label: INTENT_LABELS[intent] },
      species,
      entities: identifiers,
      cnTerms: cnMatched,
      candidates: top,
      debug: { keywordCount: keywordRanked.length, domainCount: domainRanked.length, semanticCount: semanticRanked.length, semanticAvailable, degraded: !semanticAvailable },
    }
  }
}

import type { Catalog, CatalogTool } from '../registry/catalog.js'
import { detectIntent, extractSpecies, expandEntities, extractGeneTokens, type IntentType, INTENT_LABELS } from './intent.js'

export interface CandidateExplanation {
  reasons: string[]
  risks: string[]
}

export interface ScoredTool {
  tool: CatalogTool
  score: number
  explanation: CandidateExplanation
}

export interface SearchV2Options {
  domains?: string[]
  limit?: number
  includeUnavailable?: boolean
  includeGated?: boolean
}

const STOPWORDS = new Set(['the', 'a', 'an', 'of', 'for', 'and', 'or', 'to', 'in', 'on', 'with', 'by', 'is', 'are', 'be', 'get', 'find', 'search', 'query', 'tool', 'tools', 'data', 'database', 'information', 'about', 'what', 'which', 'how', 'that', 'this', 'from', 'an'])
function tokenize(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9_\u4e00-\u9fff]+/).filter(t => t.length >= 2 && !STOPWORDS.has(t))
}

const STRUCTURE_DB = ['rcsb', 'pdb', 'pdbe', 'alphafold', 'esm_atlas', 'emdb', 'cryoet', 'cryoem', 'modelarchive', 'alphafill', 'ped']
const STRUCTURE_NAME = ['rcsb', 'pdb', 'alphafold', 'emdb', 'cryo']
const STRUCTURE_PRED = ['boltz', 'predict', 'nvidia_nim', 'alphafold_predict']
const NEURO_IMAGING = ['allen_brain', 'neurovault', 'neuromorpho', 'allen_cell']
const PATHOGEN_HINTS = ['bvbrc', 'pathogen', 'bacterial', 'bacteria', 'viral', 'virus', 'vbio', 'patric']

/** v0.2 混合检索引擎：字段加权 BM25 + 实体扩展 + 意图/物种重排 + 可用性过滤 + 可解释。 */
export class SearchEngineV2 {
  private docs = new Map<string, { name: Map<string, number>; desc: Map<string, number>; cat: Map<string, number>; len: number }>()
  private df = new Map<string, number>()
  private N = 0
  private avgLen = 0
  private readonly k1 = 1.2
  private readonly b = 0.75

  constructor(private catalog: Catalog) {
    const tools = catalog.search('', { limit: 10000 }).tools
    this.N = tools.length
    let totalLen = 0
    for (const tool of tools) {
      const name = this.tf(tokenize(tool.name.replace(/_/g, ' ')))
      const desc = this.tf(tokenize(tool.description))
      const cat = this.tf(tokenize((tool.category ?? '') + ' ' + tool.domains.join(' ')))
      const len = [...name.values()].reduce((a, b) => a + b, 0) + [...desc.values()].reduce((a, b) => a + b, 0)
      this.docs.set(tool.name, { name, desc, cat, len })
      totalLen += len
      const seen = new Set([...name.keys(), ...desc.keys(), ...cat.keys()])
      for (const term of seen) this.df.set(term, (this.df.get(term) ?? 0) + 1)
    }
    this.avgLen = totalLen / Math.max(this.N, 1)
  }

  private tf(tokens: string[]): Map<string, number> {
    const m = new Map<string, number>()
    for (const t of tokens) m.set(t, (m.get(t) ?? 0) + 1)
    return m
  }

  private idf(term: string): number {
    const df = this.df.get(term) ?? 0
    return Math.log(1 + (this.N - df + 0.5) / (df + 0.5))
  }

  private bm25(doc: { name: Map<string, number>; desc: Map<string, number>; cat: Map<string, number>; len: number }, terms: { term: string; weight: number }[]): { score: number; matched: string[] } {
    let score = 0
    const matched: string[] = []
    const norm = 1 - this.b + this.b * (doc.len / this.avgLen)
    for (const { term, weight } of terms) {
      const idf = this.idf(term)
      const fields: [Map<string, number>, number][] = [[doc.name, 4], [doc.cat, 2], [doc.desc, 1]]
      let fieldScore = 0
      for (const [fieldMap, fieldWeight] of fields) {
        const tf = fieldMap.get(term) ?? 0
        if (tf > 0) fieldScore += fieldWeight * idf * (tf * (this.k1 + 1)) / (tf + this.k1 * norm)
      }
      if (fieldScore > 0) { matched.push(term); score += fieldScore * weight }
    }
    return { score, matched }
  }

  search(query: string, options: SearchV2Options = {}): ScoredTool[] {
    const limit = Math.min(Math.max(options.limit ?? 10, 1), 100)
    const intent = detectIntent(query)
    const species = extractSpecies(query)
    const geneTokens = extractGeneTokens(query)
    const entities = expandEntities(query)
    const domainFilter = options.domains?.length ? new Set(options.domains) : null

    // 查询词：基础分词（权重1）+ 实体同义词（0.6）+ 基因 token（1.5）
    const terms: { term: string; weight: number }[] = []
    const seen = new Set<string>()
    for (const tok of tokenize(query)) { if (!seen.has(tok)) { seen.add(tok); terms.push({ term: tok, weight: 1 }) } }
    for (const e of entities) for (const tok of tokenize(String(e))) { if (!seen.has(tok)) { seen.add(tok); terms.push({ term: tok, weight: 0.6 }) } }
    for (const g of geneTokens) { const tok = g.toLowerCase(); if (!seen.has(tok)) { seen.add(tok); terms.push({ term: tok, weight: 1.5 }) } }

    let pool = this.catalog.search('', { limit: 10000 }).tools
    if (domainFilter) pool = pool.filter(t => t.domains.some(d => domainFilter.has(d)))

    const results: ScoredTool[] = []
    for (const tool of pool) {
      const doc = this.docs.get(tool.name)
      if (!doc) continue
      const { score: base, matched } = this.bm25(doc, terms)
      if (base <= 0) continue
      const reasons: string[] = []
      const risks: string[] = []
      let score = base

      const nameLower = tool.name.toLowerCase()
      const catLower = (tool.category ?? '').toLowerCase()
      const textLower = (tool.description ?? '').toLowerCase()

      // 领域路由加分
      if (domainFilter && tool.domains.some(d => domainFilter.has(d))) { score *= 1.15; reasons.push('domain-routed') }

      // 意图对齐
      if (intent === 'known_structure_retrieval') {
        if (STRUCTURE_DB.some(s => catLower.includes(s)) || STRUCTURE_NAME.some(s => nameLower.includes(s))) { score *= 2.2; reasons.push('known-structure-db') }
        if (NEURO_IMAGING.some(s => catLower.includes(s))) { score *= 0.2; risks.push('not-molecular-structure') }
        if (STRUCTURE_PRED.some(s => catLower.includes(s) || nameLower.includes(s) || textLower.includes('predict'))) { score *= 0.4; risks.push('prediction-not-retrieval') }
      } else if (intent === 'structure_prediction') {
        if (STRUCTURE_PRED.some(s => catLower.includes(s) || nameLower.includes(s) || textLower.includes('predict'))) { score *= 1.6; reasons.push('prediction-capable') }
      } else if (intent === 'literature_search') {
        if (tool.domains.includes('literature_evidence')) { score *= 1.4; reasons.push('literature-source') }
      } else if (intent === 'pathway_retrieval') {
        if (tool.domains.includes('pathways_networks')) { score *= 1.3; reasons.push('pathway-source') }
      } else if (intent === 'drug_target_association') {
        if (tool.domains.includes('drug_target')) { score *= 1.3; reasons.push('drug-target-source') }
      }

      // 物种约束：查询为人类但工具面向病原体的，降权
      if (species.includes('human') && PATHOGEN_HINTS.some(s => catLower.includes(s) || textLower.includes(s))) {
        score *= 0.35; risks.push('pathogen-scope-mismatch')
      }
      if (species.length && reasons.length >= 0 && species.includes('human') && (textLower.includes('human') || textLower.includes('homo sapiens'))) {
        score *= 1.1; reasons.push('species-human')
      }

      // 实体命中
      if (geneTokens.length && geneTokens.some(g => nameLower.includes(g.toLowerCase()) || textLower.includes(g.toLowerCase()))) {
        score *= 1.25; reasons.push('entity-match')
      }

      // 可用性
      if (!tool.available) {
        if (!options.includeUnavailable) { score *= 0.05; risks.push('unavailable-backend') }
      }
      if (tool.gated) {
        score *= 0.85; risks.push(`requires-credentials:${tool.required_api_keys.join(',')}`)
        if (options.includeGated === false) continue
      }
      if (matched.length) reasons.push('matched:' + matched.slice(0, 6).join('/'))
      results.push({ tool, score, explanation: { reasons, risks } })
    }
    results.sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name))
    return results.slice(0, limit)
  }

  explainIntent(query: string): { intent: IntentType; label: { zh: string; en: string }; species: string[]; entities: string[] } {
    const intent = detectIntent(query)
    return { intent, label: INTENT_LABELS[intent], species: extractSpecies(query), entities: [...new Set([...expandEntities(query), ...extractGeneTokens(query)])] }
  }
}
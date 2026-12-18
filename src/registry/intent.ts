// v0.2 检索：科研任务意图、物种、实体识别（可解释规则，非黑盒）。

export type IntentType =
  | 'database_query' | 'id_resolution' | 'literature_search'
  | 'known_structure_retrieval' | 'structure_prediction'
  | 'pathway_retrieval' | 'enrichment_analysis'
  | 'visualization' | 'dataset_discovery' | 'omics_computation'
  | 'drug_target_association' | 'general'

export const INTENT_LABELS: Record<IntentType, { zh: string; en: string }> = {
  database_query: { zh: '数据库查询', en: 'Database query' },
  id_resolution: { zh: '标识符解析', en: 'Identifier resolution' },
  literature_search: { zh: '文献检索', en: 'Literature search' },
  known_structure_retrieval: { zh: '已知结构检索', en: 'Known structure retrieval' },
  structure_prediction: { zh: '结构预测', en: 'Structure prediction' },
  pathway_retrieval: { zh: '通路检索', en: 'Pathway retrieval' },
  enrichment_analysis: { zh: '富集分析', en: 'Enrichment analysis' },
  visualization: { zh: '绘图可视化', en: 'Visualization' },
  dataset_discovery: { zh: '组学数据集发现', en: 'Omics dataset discovery' },
  omics_computation: { zh: '组学数据计算', en: 'Omics computation' },
  drug_target_association: { zh: '药物靶点关联', en: 'Drug-target association' },
  general: { zh: '通用', en: 'General' },
}

const INTENT_RULES: [RegExp, IntentType][] = [
  [/\b(enrich|enrichment|over-?representation|gsea|ora|富集)/i, 'enrichment_analysis'],
  [/\b(pathway|reactome|kegg|signaling|cascade|通路|信号通路)/i, 'pathway_retrieval'],
  [/\b(literature|paper|publication|pubmed|article|reference|review|文献|论文)/i, 'literature_search'],
  [/\b(plot|chart|visualiz|graph|draw|render|绘图|可视化|画图)/i, 'visualization'],
  [/\b(dataset|datasets|scrna|single-?cell|geo|accession.*data|数据集|数据发现)/i, 'dataset_discovery'],
  [/\b(compute|calculate|analysis|analyze|differential|cluster|quantif|计算|分析|差异表达)/i, 'omics_computation'],
  [/\b(drug|compound|target|inhibitor|agonist|chembl|binding|affinity|docking|药物|靶点|化合物)/i, 'drug_target_association'],
  [/\b(resolve|map|convert|normalize|identifier|accession|symbol.*to|id.*to|解析|转换|标识符)/i, 'id_resolution'],
]

const RE_PREDICT = /\b(predict|prediction|folding|de novo|ab initio|modeling|modelling)\b|结构预测|预测/i
const RE_STRUCTURE = /\b(structure|pdb|crystal|3d|cryo-?em|fold)\b|结构|晶体/i

export function detectIntent(task: string): IntentType {
  const hasPredict = RE_PREDICT.test(task)
  const hasStructure = RE_STRUCTURE.test(task)
  // 结构任务：显式预测词→预测；否则默认已知结构检索（与词序无关）
  if (hasStructure && hasPredict) return 'structure_prediction'
  if (hasStructure && !hasPredict) return 'known_structure_retrieval'
  for (const [re, intent] of INTENT_RULES) if (re.test(task)) return intent
  return 'general'
}

// 物种识别：中英文名与同义词
const SPECIES_MAP: Record<string, string> = {
  human: 'human', 'homo sapiens': 'human', 人: 'human', 人类: 'human',
  mouse: 'mouse', mice: 'mouse', 'mus musculus': 'mouse', 小鼠: 'mouse',
  rat: 'rat', 'rattus norvegicus': 'rat', 大鼠: 'rat',
  zebrafish: 'zebrafish', 'danio rerio': 'zebrafish', 斑马鱼: 'zebrafish',
  yeast: 'yeast', 's. cerevisiae': 'yeast', 'saccharomyces': 'yeast', 酵母: 'yeast',
  fly: 'fly', drosophila: 'fly', 果蝇: 'fly',
  worm: 'worm', 'c. elegans': 'worm', 线虫: 'worm',
  plant: 'plant', arabidopsis: 'plant', 植物: 'plant',
  pathogen: 'pathogen', bacteria: 'pathogen', virus: 'pathogen', viral: 'pathogen', 病原: 'pathogen', 细菌: 'pathogen', 病毒: 'pathogen',
}
export function extractSpecies(task: string): string[] {
  const lower = task.toLowerCase()
  const out = new Set<string>()
  for (const [kw, sp] of Object.entries(SPECIES_MAP)) if (lower.includes(kw.toLowerCase())) out.add(sp)
  return [...out]
}

// 常见生物医学实体同义词（可扩充 data/entities.json）
export const ENTITY_SYNONYMS: Record<string, string[]> = {
  TP53: ['p53', 'tumor protein p53', 'cellular tumor antigen p53', 'P53_HUMAN'],
  EGFR: ['erbb1', 'epidermal growth factor receptor', 'her1'],
  BRCA1: ['breast cancer 1'],
  BRCA2: ['breast cancer 2'],
  KRAS: ['k-ras', 'kirsten rat sarcoma'],
  INS: ['insulin', '胰岛素'],
  APOE: ['apolipoprotein e'],
  metformin: ['二甲双胍', 'glucophage'],
  aspirin: ['阿司匹林', 'acetylsalicylic acid'],
  pembrolizumab: ['帕博利珠单抗', 'keytruda'],
  caffeine: ['咖啡因'],
  hexokinase: ['己糖激酶'],
  CTCF: ['ccctc-binding factor'],
}

export function expandEntities(task: string): string[] {
  const lower = task.toLowerCase()
  const out = new Set<string>()
  for (const [canonical, syns] of Object.entries(ENTITY_SYNONYMS)) {
    const all = [canonical, ...syns]
    if (all.some(s => lower.includes(String(s).toLowerCase()))) {
      out.add(canonical)
      for (const s of all) out.add(String(s))
    }
  }
  return [...out]
}

// 基因样 token（大写 2-8 位字母数字，如 TP53/EGFR/BRCA1）
export function extractGeneTokens(task: string): string[] {
  return (task.match(/\b[A-Z][A-Z0-9]{2,7}\b/g) ?? []).filter(t => !/^(DNA|RNA|ATP|API|JSON|HTTP|URL|THE|AND|FOR|WITH)$/.test(t))
}
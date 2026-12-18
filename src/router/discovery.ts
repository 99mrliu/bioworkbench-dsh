import type { Catalog, CatalogTool } from '../registry/catalog.js'

export const DOMAIN_KEYWORDS: Record<string, string[]> = {
  genomics: ['gene', 'genome', 'genomic', 'variant', 'mutation', 'snp', 'dna', 'sequence', 'ensembl', 'gnomad', 'gwas', 'clinvar', 'brca', 'tp53', 'egfr', 'allele', 'genotype', 'copy number', 'fusion', 'oncokb', 'cosmic', 'heritable', 'germline', 'somatic'],
  transcriptomics: ['expression', 'transcript', 'transcriptome', 'rna', 'rna-seq', 'gtex', 'geo', 'microarray', 'differential expression', 'isoform', 'splicing', 'tpm', 'fpkm', 'encode'],
  single_cell: ['single cell', 'single-cell', 'scrna', 'scRNA', 'cell atlas', 'cellxgene', 'cell type', 'cluster', 'umap', 'panglao', 'cellmarker', 'hubmap', 'spatial'],
  proteomics: ['protein', 'proteome', 'proteomic', 'uniprot', 'structure', 'pdb', 'alphafold', 'folding', 'domain', 'motif', 'peptide', 'amino acid', 'esm', 'cryo-em', 'complex', 'binding site', 'kinase', 'gpcr', 'antibody'],
  metabolomics: ['metabolite', 'metabolome', 'metabolic', 'metabolomics', 'pathway metabolite', 'hmdb', 'chebi', 'kegg compound', 'lipid', 'mass spectrometry', 'massbank', 'flux', 'brenda', 'enzyme'],
  epigenomics: ['epigenetic', 'epigenome', 'methylation', 'chromatin', 'atac', 'chip-seq', 'histone', 'enhancer', 'promoter', 'transcription factor', 'jaspar', 'encode', 'accessibility', 'cpg'],
  multi_omics: ['multi-omics', 'multiomics', 'integrative', 'cross-omics', 'harmonizome', 'epigraphdb', 'systems biology', 'multi omics'],
  pathways_networks: ['pathway', 'reactome', 'kegg', 'network', 'interaction', 'protein-protein', 'ppi', 'signaling', 'cascade', 'omnipath', 'biogrid', 'string', 'intact', 'gene ontology', 'go term', 'enrichment'],
  drug_target: ['drug', 'compound', 'chembl', 'pubchem', 'target', 'pharmacology', 'admet', 'toxicity', 'docking', 'binding affinity', 'inhibitor', 'agonist', 'fda', 'adverse event', 'faers', 'drugbank', 'pharmgkb', 'repurposing', 'ic50', 'ki', 'zinc', 'sider', 'rxnorm', 'medication', 'therapeutic'],
  disease_phenotype: ['disease', 'phenotype', 'disorder', 'syndrome', 'opentarget', 'monarch', 'orphanet', 'omim', 'disgenet', 'hpo', 'clinical', 'trial', 'diagnosis', 'prognosis', 'cancer', 'tumor', 'rare disease', 'association', 'comorbidity', 'epidemiology', 'icd', 'umls'],
  literature_evidence: ['literature', 'paper', 'publication', 'pubmed', 'article', 'reference', 'citation', 'evidence', 'review', 'pmc', 'openalex', 'crossref', 'semantic scholar', 'doi', 'preprint', 'guideline', 'patent', 'study', 'meta-analysis'],
  general_scientific: ['calculate', 'compute', 'statistics', 'plot', 'visualization', 'convert', 'format', 'simulation', 'machine learning', 'taxonomy', 'biodiversity', 'image', 'neuroimaging', 'physics', 'astronomy', 'calculator', 'power analysis'],
}

export interface DomainScore { domain: string; score: number }

export function routeTask(text: string): DomainScore[] {
  const lower = text.toLowerCase()
  const scores: DomainScore[] = []
  for (const [domain, keywords] of Object.entries(DOMAIN_KEYWORDS)) {
    let score = 0
    for (const kw of keywords) {
      if (lower.includes(kw.toLowerCase())) score += kw.includes(' ') ? 3 : 1
    }
    if (score > 0) scores.push({ domain, score })
  }
  return scores.sort((a, b) => b.score - a.score)
}

export interface DiscoveryResult {
  domains: string[]
  routed: DomainScore[]
  candidates: CatalogTool[]
  total: number
  fallback: boolean
}

/** L4 第二级：任务路由 → 领域内候选检索 → 无匹配全局回退。确定性关键词路径（可复现 benchmark）。 */
export function discover(catalog: Catalog, taskText: string, options: { limit?: number; domains?: string[] } = {}): DiscoveryResult {
  const limit = options.limit ?? 10
  const routed = routeTask(taskText)
  const domains = options.domains?.length ? options.domains : routed.slice(0, 4).map(r => r.domain)

  let result = catalog.search(taskText, { domains: domains.length ? domains : undefined, limit })
  let fallback = false
  if (result.total === 0) {
    result = catalog.search(taskText, { limit })
    fallback = true
  }
  return { domains, routed, candidates: result.tools, total: result.total, fallback }
}
#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ACTIONS, SOURCE_LABELS, ZH_PHRASES, ZH_TOKENS, DISPLAY_OVERRIDES,
  HUMAN_SOURCE_PATTERN, MOUSE_SOURCE_PATTERN, FLY_SOURCE_PATTERN,
  WORM_SOURCE_PATTERN, YEAST_SOURCE_PATTERN, ZEBRAFISH_SOURCE_PATTERN,
  RAT_SOURCE_PATTERN, PLANT_SOURCE_PATTERN,
} from './metadata-dictionaries.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '..');
export const PATHS = {
  index: path.join(ROOT, 'data/catalog-index.json'),
  schemas: path.join(ROOT, 'data/catalog-schemas.json'),
  metadataDir: path.join(ROOT, 'data/metadata'),
  tools: path.join(ROOT, 'data/metadata/tools.json'),
  checkpoint: path.join(ROOT, 'data/metadata/checkpoint.json'),
};

const GENERIC_SOURCE = /^(software_|special_tools$|agents$|optimizer$|compose$|dataset$|data_|xml$|url$|core$|tool_|package_|mcp_auto_loader_|scientific_calculator$|clinical_calculators$|visualization_)/;
const STOP_WORDS = new Set(['a', 'an', 'the', 'of', 'for', 'to', 'in', 'on', 'and', 'or']);
const ID_TOKENS = new Set(['id', 'ids', 'identifier', 'identifiers', 'accession', 'pmid', 'pmcid', 'doi', 'orcid', 'pubchem', 'chembl', 'ensembl', 'uniprot', 'pdb', 'efo', 'go', 'ec', 'hgnc', 'hpo', 'icd', 'rxnorm']);
// 受保护的品牌/算法词（camel 拆分前整体保留，避免 PubMed→Pub Med / ChEMBL→Ch EMBL）
const SPECIAL_TOKENS = {
  id: 'ID', ids: 'IDs', url: 'URL', urls: 'URLs', api: 'API', apis: 'APIs', dna: 'DNA', rna: 'RNA', mirna: 'miRNA', lncrna: 'lncRNA',
  pmid: 'PMID', pmids: 'PMIDs', pmcid: 'PMCID', doi: 'DOI', orcid: 'ORCID', pdb: 'PDB', uniprot: 'UniProt', uniprotkb: 'UniProtKB',
  chembl: 'ChEMBL', chemblid: 'ChEMBL ID', ensembl: 'Ensembl', ensemblid: 'Ensembl ID', efoid: 'EFO ID', hpo: 'HPO', hgnc: 'HGNC',
  pubmed: 'PubMed', pubchem: 'PubChem', reactome: 'Reactome', kegg: 'KEGG', go: 'GO', gwas: 'GWAS', efo: 'EFO',
  adme: 'ADME', admet: 'ADMET', smiles: 'SMILES', fasta: 'FASTA', vcf: 'VCF', gsea: 'GSEA', gsva: 'GSVA', ssgsea: 'ssGSEA',
};
const isProtectedToken = (token) => ID_TOKENS.has(String(token).toLowerCase()) || Boolean(SPECIAL_TOKENS[String(token).toLowerCase()]);
const ACTION_KEYS = new Set(Object.keys(ACTIONS));

function atomicJson(file, value) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`);
  fs.renameSync(tmp, file);
}

function splitCamel(value) {
  return String(value)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[-]+/g, ' ')
    .trim();
}

function words(value) {
  if (isProtectedToken(value)) return [String(value)];
  return [String(value)].flatMap(part => splitCamel(part).split(/\s+/)).filter(Boolean);
}

function titleResource(category, prefixTokens = []) {
  if (SOURCE_LABELS[category] || SOURCE_LABELS[category.toLowerCase()]) return SOURCE_LABELS[category] || SOURCE_LABELS[category.toLowerCase()];
  const raw = prefixTokens.length ? prefixTokens.join(' ') : category.replace(/_tools$|_ext$|_api$/g, '').replaceAll('_', ' ');
  const small = new Set(['of', 'and', 'the', 'for', 'to']);
  return (prefixTokens.length ? prefixTokens.flatMap(words) : words(raw)).map(token => {
    if (isProtectedToken(token)) return normalizeEnglishToken(token);
    if (/^[A-Z0-9]{2,}$/.test(token)) return token.toUpperCase();
    const lower = token.toLowerCase();
    if (small.has(lower)) return lower;
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }).join(' ');
}

function normalizeEnglishToken(token) {
  const lower = token.toLowerCase();
  if (SPECIAL_TOKENS[lower]) return SPECIAL_TOKENS[lower];
  if (/^[A-Z0-9]{2,}$/.test(token)) return token;
  return lower;
}

function actionIndex(parts) {
  return parts.findIndex(part => ACTION_KEYS.has(part.toLowerCase()));
}

function inferAction(tool, parts, index) {
  if (index >= 0) return parts[index].toLowerCase();
  if (tool.category === 'clinical_calculators' || /calculator|score|risk|index|ratio|clearance/i.test(tool.name)) return 'calculate';
  const firstVerb = String(tool.description).trim().match(/^([A-Za-z]+)/)?.[1]?.toLowerCase();
  if (ACTION_KEYS.has(firstVerb)) return firstVerb;
  if (/mcp_auto_loader_/.test(tool.name)) return 'run';
  if (/visuali[sz]e|plot|chart/i.test(tool.description)) return 'visualize';
  if (/predict/i.test(tool.description)) return 'predict';
  if (/search|find/i.test(tool.description)) return 'search';
  return 'get';
}

function parseOperation(tool) {
  const parts = tool.name.split('_');
  let index = actionIndex(parts);
  let action = inferAction(tool, parts, index);
  if (index < 0) {
    if (action !== 'get' && ACTION_KEYS.has(action)) index = 0;
    else index = parts.length > 1 ? 1 : 0;
  }
  let prefix = parts.slice(0, index);
  let rest = parts.slice(index + (actionIndex(parts) >= 0 ? 1 : 0));
  if (tool.category === 'clinical_calculators') {
    prefix = parts.slice(0, 1);
    rest = parts.slice(1);
  }
  if (parts.length === 1 && actionIndex(parts) < 0) {
    prefix = [];
    rest = parts;
  }
  const source = titleResource(tool.category, prefix);
  const includeSource = !GENERIC_SOURCE.test(tool.category) || tool.category === 'clinical_calculators';
  const qualifierAt = rest.findIndex(part => ['by', 'from', 'using', 'with', 'for', 'in', 'to'].includes(part.toLowerCase()));
  const targetParts = qualifierAt >= 0 ? rest.slice(0, qualifierAt) : rest;
  const qualifierParts = qualifierAt >= 0 ? rest.slice(qualifierAt) : [];
  return { action, source, includeSource, prefix, targetParts, qualifierParts };
}

function englishTarget(parts, source, action) {
  let target = parts.flatMap(words).map(normalizeEnglishToken).join(' ').replace(/\s+/g, ' ').trim();
  if (/^uniprot/i.test(source) && /^entry$/i.test(target)) target = 'protein entry';
  if (/^uniprot/i.test(source) && /^function$/i.test(target)) target = 'protein function annotation';
  if (/^openfda drug label/i.test(source) && / info$/i.test(target)) target = target.replace(/ info$/i, '');
  if (!target && action === 'enrich') return '';
  if (!target) return 'records';
  return target;
}

function joinChineseTokens(tokens) {
  return tokens.reduce((result, token) => {
    if (!result) return token;
    const joinsDirectly = /[\u3400-\u9fff]$/.test(result) && /^[\u3400-\u9fff]/.test(token);
    return `${result}${joinsDirectly ? '' : ' '}${token}`;
  }, '');
}

function greedyChinese(parts) {
  const tokens = parts.flatMap(words).map(token => token.toLowerCase());
  const output = [];
  let unknown = 0;
  let known = 0;
  for (let i = 0; i < tokens.length;) {
    let found = null;
    for (let length = Math.min(5, tokens.length - i); length > 0; length--) {
      const phrase = tokens.slice(i, i + length).join(' ');
      if (ZH_PHRASES[phrase]) { found = { text: ZH_PHRASES[phrase], length }; break; }
    }
    if (found) {
      output.push(found.text); known += found.length; i += found.length; continue;
    }
    const token = tokens[i];
    const original = parts.flatMap(words)[i] || token;
    if (ZH_TOKENS[token]) { output.push(ZH_TOKENS[token]); known++; }
    else if (/^[A-Z0-9][A-Z0-9.-]*$/.test(original) || ID_TOKENS.has(token) || /^(uniprot|chembl|ensembl|pubmed|pubchem|reactome|kegg|pdb|efo|hpo|api|json|xml|http|https|smiles|fasta|vcf)$/i.test(token)) {
      output.push(normalizeEnglishToken(original)); known++;
    } else { output.push(normalizeEnglishToken(original)); unknown++; }
    i++;
  }
  return { text: joinChineseTokens(output).replace(/\s+/g, ' ').trim(), unknown, known };
}

function chineseQualifier(parts) {
  if (!parts.length) return { text: '', relation: '', unknown: 0 };
  const relation = parts[0].toLowerCase();
  const value = greedyChinese(parts.slice(1));
  return { ...value, relation };
}

function chineseName(action, source, includeSource, targetParts, qualifierParts) {
  const actionDef = ACTIONS[action] || ACTIONS.get;
  let target = greedyChinese(targetParts);
  if (/^uniprot/i.test(source) && targetParts.join(' ').toLowerCase() === 'entry') target = { text: '蛋白条目', unknown: 0, known: 1 };
  if (/^uniprot/i.test(source) && targetParts.join(' ').toLowerCase() === 'function') target = { text: '蛋白功能注释', unknown: 0, known: 1 };
  if (!target.text) target = { text: action === 'enrich' ? '' : '记录', unknown: 0, known: 0 };
  const qualifier = chineseQualifier(qualifierParts);
  const sourceText = includeSource && !target.text.toLowerCase().includes(source.toLowerCase()) ? `${source} ` : '';
  const subject = `${sourceText}${target.text}`.trim();
  const q = qualifier.text;
  let name;
  if (qualifier.relation === 'by') name = `按${q}${actionDef[1]} ${subject}`;
  else if (qualifier.relation === 'from') name = `${actionDef[1]}来自${q}的${subject}`;
  else if (qualifier.relation === 'using' || qualifier.relation === 'with') name = `使用${q}${actionDef[1]}${subject}`;
  else if (qualifier.relation === 'for') name = `${actionDef[1]}用于${q}的${subject}`;
  else if (qualifier.relation === 'in') name = `${actionDef[1]}${q}中的${subject}`;
  else if (qualifier.relation === 'to') name = `${actionDef[1]}${subject}至${q}`;
  else if (action === 'enrich') name = `使用 ${source} 进行富集分析`;
  else name = `${actionDef[1]} ${subject}`;
  return { text: name.replace(/\s+/g, ' ').trim(), uncertain: target.unknown > target.known || qualifier.unknown > Math.max(1, qualifier.known) };
}

function buildDisplayNames(tool) {
  const op = parseOperation(tool);
  const actionDef = ACTIONS[op.action] || ACTIONS.get;
  let targetEn = englishTarget(op.targetParts, op.source, op.action);
  const qualifierEn = op.qualifierParts.flatMap(words).map(normalizeEnglishToken).join(' ');
  const sourcePrefix = op.includeSource && !targetEn.toLowerCase().startsWith(op.source.toLowerCase()) ? `${op.source} ` : '';
  let nameEn;
  if (op.action === 'enrich') nameEn = `Perform enrichment analysis with ${op.source}`;
  else if (tool.category === 'clinical_calculators') nameEn = `Calculate ${targetEn}${qualifierEn ? ` ${qualifierEn}` : ''} with ClinicalCalc`;
  else nameEn = `${actionDef[0]} ${sourcePrefix}${targetEn}${qualifierEn ? ` ${qualifierEn}` : ''}`;
  nameEn = nameEn.replace(/\s+/g, ' ').trim();
  const zh = chineseName(op.action, op.source, op.includeSource, op.targetParts, op.qualifierParts);
  const override = DISPLAY_OVERRIDES[tool.name] || {};
  return {
    ...op,
    nameEn: override.nameEn || nameEn,
    nameZh: override.nameZh || zh.text,
    nameUncertain: override.nameZh ? false : zh.uncertain,
    targetEn,
  };
}

const ENTITY_RULES = [
  ['gene', /\b(?:genes?|genomics?|genomes?|hgnc|ensembl|entrez|locus|loci|transcripts?)\b/i],
  ['protein', /\b(?:proteins?|uniprot|peptides?|enzymes?|proteom\w*|amino acids?|residues?|pfam|interpro)\b/i],
  ['variant', /\b(?:variants?|mutations?|alleles?|dbsnp|clinvar|gnomad|snps?|indels?|vep|cadd)\b/i],
  ['disease', /\b(?:diseases?|disorders?|conditions?|phenotypes?|mondo|omim|orphanet|icd|cancers?|tumou?rs?)\b/i],
  ['drug', /\b(?:drugs?|medications?|pharmaceuticals?|rxnorm|dailymed|pharmgkb|openfda|fda|therapeutics?)\b/i],
  ['compound', /\b(?:compounds?|chemicals?|molecules?|ligands?|pubchem|chembl|chebi|smiles|inchi|metabolites?)\b/i],
  ['pathway', /\b(?:pathways?|reactome|kegg|wikipathways|signaling|biochemical)\b/i],
  ['dataset', /\b(?:datasets?|data sets?|studies|study|series|experiments?|samples?|data repositories|data archives)\b|accession.*data/i],
  ['publication', /\b(?:publications?|literature|papers?|articles?|pubmed|pmcid|doi|citations?|preprints?|journals?|authors?)\b/i],
  ['cell', /\b(?:cells?|cellular|single.cell|celltypes?|cell types?|tissues?|organoids?)\b/i],
  ['organism', /\b(?:species|organisms?|taxonom\w*|taxons?|taxa|strains?|bacteria|bacterial|viruses?|viral|human|mouse|mice|rats?|plants?)\b/i],
  ['structure', /\b(?:structures?|pdb|cryo.?em|3d|crystals?|folding|foldseek|esmfold|assembl(?:y|ies)|coordinates)\b/i],
  ['ontology', /\b(?:ontology|ontologies|terms?|obo|ols|efo|mesh|umls|loinc)\b/i],
  ['sequence', /\b(?:sequences?|fasta|nucleotides?|dna|rna|alignments?|blast)\b/i],
  ['epitope', /\b(?:epitopes?|antigens?|antibodies?|immune|hla|mhc|tcr|bcr)\b/i],
  ['clinical-trial', /\b(?:clinical trials?|trials?|isrctn|nct\d+)\b/i],
];

function deriveEntities(text) {
  const out = [];
  for (const [entity, re] of ENTITY_RULES) if (re.test(text) && !out.includes(entity)) out.push(entity);
  return out.length ? out : ['unknown'];
}

function deriveIntents(tool, display, functionType) {
  const text = `${tool.name} ${tool.category} ${tool.description}`;
  const intents = [];
  const add = value => { if (!intents.includes(value)) intents.push(value); };
  const hasStructure = /\b(?:structures?|pdb|crystals?|3d|cryo.?em|coordinates|alphafold)\b/i.test(text) || /(?:esmfold|foldseek)/i.test(tool.name) || /\bprotein folding\b/i.test(text);
  const hasPrediction = /\bpredict|prediction|folding|de novo|ab initio|modelling|modeling/i.test(text);
  if (hasStructure && hasPrediction) add('structure_prediction');
  else if (hasStructure) add('known_structure_retrieval');
  if (/\benrich|enrichment|over.?representation|gsea|\bora\b/i.test(text)) add('enrichment_analysis');
  if (/\bpathway|reactome|kegg|signaling|wikipathways/i.test(text)) add('pathway_retrieval');
  if (/\b(?:literature|papers?|publications?|pubmed|articles?|citations?|preprints?|references|bibliography|reviews?|semantic scholar|crossref|openalex)\b/i.test(text)) add('literature_search');
  if (/\b(?:plot|chart|visuali[sz]\w*|graph|draw|render|viewer)\b/i.test(text) || functionType === 'visualization') add('visualization');
  if (/\b(?:datasets?|scrna|single.cell|geo|accession.*data|data discovery|data repositories|dataset repositories)\b/i.test(text)) add('dataset_discovery');
  if (/\bcompute|calculate|analysis|analyze|differential|cluster|quantif|score|simulation|statistics/i.test(text) || ['computation', 'prediction'].includes(functionType)) add('omics_computation');
  if (/\b(?:drugs?|compounds?|inhibitors?|agonists?|chembl|docking|medications?|indications?|drug.target|target.*drug|drug.*target)\b/i.test(text)) add('drug_target_association');
  if (/\b(resolve|map|convert|normalize|xref|idmapping|id_map|identifier_mapping)\w*\b|symbol.*to|id.*to|cross.?reference/i.test(`${tool.name} ${tool.category}`) || functionType === 'id-resolution') add('id_resolution');
  if (['query', 'retrieval', 'id-resolution'].includes(functionType)) add('database_query');
  if (intents.length && !intents.includes('general') && ['query', 'retrieval'].includes(functionType) && intents.every(i => ['drug_target_association', 'pathway_retrieval'].includes(i))) add('database_query');
  if (!intents.length) add('general');
  return intents.slice(0, 4);
}

function deriveFunctionType(tool, display) {
  const text = `${tool.name} ${tool.description}`;
  if (display.action === 'visualize' || /\bvisuali[sz]e|plot|chart|render|viewer/i.test(tool.name)) return 'visualization';
  if (['convert', 'map', 'resolve', 'translate', 'normalize', 'match'].includes(display.action) || /idmapping|id_mapping|identifier resolution/i.test(text)) return 'id-resolution';
  if (['predict', 'infer'].includes(display.action) || /\bpredict|prediction|folding/i.test(tool.name)) return 'prediction';
  if (['compute', 'calculate', 'analyze', 'analyse', 'annotate', 'classify', 'compare', 'align', 'run', 'execute', 'score', 'count', 'estimate', 'enrich', 'create', 'generate', 'build', 'submit', 'delete', 'archive', 'update', 'start', 'stop', 'resume', 'parse', 'validate', 'verify', 'check', 'scan', 'screen'].includes(display.action)) return 'computation';
  if (display.action === 'search' || display.action === 'query' || display.action === 'find' || display.action === 'lookup') return 'query';
  return 'retrieval';
}

function deriveSubdomain(tool, display) {
  const text = `${tool.category} ${display.targetEn}`.toLowerCase();
  const rules = [
    [/drug.label|openfda|dailymed/, 'drug-labeling'], [/adverse|faers|sider/, 'adverse-events'],
    [/clinical.trial|ctis|isrctn/, 'clinical-trials'], [/guideline|ada_aha|cpic/, 'clinical-guidance'],
    [/pharmacogen|pharmgkb|pharmvar/, 'pharmacogenomics'], [/variant|variation|clinvar|gnomad|dbsnp|vep/, 'variation'],
    [/single.cell|cellxgene|celltypist|cellmarker/, 'single-cell'], [/epigen|chipatlas|encode|methyl|histone/, 'epigenomics'],
    [/metabol|lipid|massbank|gnps/, 'metabolomics'], [/proteom|pride|peptideatlas/, 'proteomics'],
    [/transcript|expression|gtex|archs4|geo/, 'gene-expression'], [/pathway|reactome|kegg|wikipathways/, 'pathways'],
    [/interaction|network|string|biogrid|intact|omnipath/, 'molecular-networks'], [/structure|pdb|fold|cath|emdb/, 'structural-biology'],
    [/ortholog|homolog|taxonomy|tree|phylogen/, 'comparative-genomics'], [/literature|pubmed|crossref|openalex|arxiv|biorxiv/, 'scholarly-literature'],
    [/ontology|ols|efo|hpo|mondo|disease_ontology/, 'biomedical-ontologies'], [/dataset|repository|zenodo|figshare|dryad/, 'research-data'],
  ];
  return rules.find(([re]) => re.test(text))?.[1] || null;
}

const SPECIES_VALUES = new Map([
  ['human', 'human'], ['homo sapiens', 'human'], ['mouse', 'mouse'], ['mus musculus', 'mouse'], ['rat', 'rat'], ['rattus norvegicus', 'rat'],
  ['zebrafish', 'zebrafish'], ['danio rerio', 'zebrafish'], ['fish', 'fish'], ['fly', 'fly'], ['drosophila', 'fly'], ['drosophila melanogaster', 'fly'],
  ['worm', 'worm'], ['c. elegans', 'worm'], ['caenorhabditis elegans', 'worm'], ['yeast', 'yeast'], ['s. cerevisiae', 'yeast'],
  ['saccharomyces cerevisiae', 'yeast'], ['plant', 'plant'], ['arabidopsis', 'plant'], ['arabidopsis thaliana', 'plant'],
  ['bacteria', 'bacteria'], ['virus', 'virus'], ['viral', 'virus'],
]);

export function extractSupportedSpecies(tool, schema = {}) {
  const found = new Set();
  const properties = schema?.parameter?.properties || {};
  for (const [key, value] of Object.entries(properties)) {
    if (!/^(species|organism|organism_name|taxon|taxon_id|host)$/i.test(key)) continue;
    const candidates = [...(value.enum || []), ...(value.anyOf || []).flatMap(x => x.enum || [])];
    for (const candidate of candidates) {
      const normalized = SPECIES_VALUES.get(String(candidate).toLowerCase());
      if (normalized) found.add(normalized);
    }
  }
  if (RAT_SOURCE_PATTERN.test(tool.category)) found.add('rat');
  else if (MOUSE_SOURCE_PATTERN.test(tool.category) && tool.category !== 'ratgtex') found.add('mouse');
  if (FLY_SOURCE_PATTERN.test(tool.category)) found.add('fly');
  if (WORM_SOURCE_PATTERN.test(tool.category)) found.add('worm');
  if (YEAST_SOURCE_PATTERN.test(tool.category)) found.add('yeast');
  if (ZEBRAFISH_SOURCE_PATTERN.test(tool.category)) found.add('zebrafish');
  if (PLANT_SOURCE_PATTERN.test(tool.category)) found.add('plant');
  if (HUMAN_SOURCE_PATTERN.test(tool.category) && !RAT_SOURCE_PATTERN.test(tool.category)) found.add('human');
  return [...found].sort();
}

function keywordSet(tool, display) {
  const en = new Set([tool.name, display.nameEn, display.source, display.targetEn, ...display.targetEn.split(/\s+/).filter(x => x.length > 2 && !STOP_WORDS.has(x.toLowerCase()))]);
  const zh = new Set([display.nameZh, display.source, ...greedyChinese(display.targetParts).text.split(/\s+/).filter(Boolean)]);
  const text = `${tool.name} ${tool.description}`;
  const terms = text.match(/\b[A-Z][A-Z0-9-]{1,15}\b/g) || [];
  for (const term of terms.slice(0, 8)) en.add(term);
  if (display.includeSource) zh.add(display.source);
  for (const value of en) if (value && value.length > 100) en.delete(value);
  return {
    keywordsEn: [...en].filter(Boolean).slice(0, 14),
    keywordsZh: [...zh].filter(value => value && value.length <= 100).slice(0, 12),
  };
}

export function buildRecord(tool, schema = {}, backendVersion = null) {
  const display = buildDisplayNames(tool);
  const functionType = deriveFunctionType(tool, display);
  const intents = deriveIntents(tool, display, functionType);
  const packages = [...(tool.required_packages || schema.required_packages || [])];
  const species = extractSupportedSpecies(tool, schema);
  const entityTypes = deriveEntities(`${tool.name} ${tool.category} ${tool.description}`);
  const subdomain = deriveSubdomain(tool, display);
  const uncertain = [];
  if (!species.length) uncertain.push('species');
  if (entityTypes.includes('unknown')) uncertain.push('entityTypes');
  if (!subdomain) uncertain.push('subdomain');
  if (!Object.hasOwn(tool, 'required_packages') && !Object.hasOwn(schema, 'required_packages')) uncertain.push('requiredDependencies');
  if (!backendVersion) uncertain.push('upstreamVersion');
  if (display.nameUncertain) uncertain.push('nameZh');
  const keywords = keywordSet(tool, display);
  const sourceSummary = display.source || tool.category;
  const summaryEn = `${display.nameEn} using the original ToolUniverse ${sourceSummary} operation.`;
  const summaryZh = `通过 ToolUniverse 的 ${sourceSummary} 工具${display.nameZh}。`;
  const aliases = [...new Set([tool.name, tool.name.replaceAll('_', ' '), display.nameEn, display.targetEn, display.source].filter(Boolean))].slice(0, 8);
  return {
    id: tool.name,
    description: tool.description,
    nameZh: display.nameZh,
    nameEn: display.nameEn,
    summaryZh,
    summaryEn,
    domains: [...(tool.domains || [])],
    subdomain,
    source: tool.category,
    functionType,
    intents,
    ...keywords,
    aliases,
    entityTypes,
    species: species.length ? species : ['unknown'],
    requiresCredentials: Boolean(tool.gated),
    requiredApiKeys: [...(tool.required_api_keys || [])],
    requiresDependencies: packages.length > 0,
    requiredPackages: packages,
    available: Boolean(tool.available),
    upstreamVersion: backendVersion || 'unknown',
    generatedBy: 'rule',
    uncertain,
  };
}

export function generateAll({ write = true } = {}) {
  const catalog = JSON.parse(fs.readFileSync(PATHS.index, 'utf8'));
  const schemas = JSON.parse(fs.readFileSync(PATHS.schemas, 'utf8'));
  if (!Array.isArray(catalog.tools)) throw new Error('catalog-index.json does not contain a tools array');
  const records = catalog.tools.map(tool => buildRecord(tool, schemas[tool.name] || {}, catalog.backend_version));
  if (write) {
    fs.mkdirSync(PATHS.metadataDir, { recursive: true });
    atomicJson(PATHS.tools, records);
    const existing = fs.existsSync(PATHS.checkpoint) ? JSON.parse(fs.readFileSync(PATHS.checkpoint, 'utf8')) : {};
    atomicJson(PATHS.checkpoint, {
      schemaVersion: 1,
      catalogVersion: catalog.version,
      backendVersion: catalog.backend_version,
      baseline: { complete: records.length === catalog.tools.length, count: records.length, total: catalog.tools.length, generatedBy: 'rule' },
      llm: existing.llm || { status: 'not_run', completedIds: [], failedBatches: [], refinements: {}, lastError: null },
    });
  }
  return records;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const records = generateAll();
  console.log(`Generated ${records.length} deterministic metadata records at ${PATHS.tools}`);
  console.log(`Checkpoint: ${PATHS.checkpoint}`);
}

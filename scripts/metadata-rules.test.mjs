import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRecord, extractSupportedSpecies } from './metadata-rules.mjs';

const baseTool = {
  name: 'UniProt_get_entry_by_accession',
  category: 'uniprot',
  source_file: 'uniprot_tools.json',
  description: 'Get a UniProtKB entry plus its separate Publications-view bibliography. Returned records preserve complete evidence.',
  domains: ['proteomics'],
  required_api_keys: [],
  gated: false,
  available: true,
};

test('builds concise bilingual metadata without changing the catalog identity', () => {
  const record = buildRecord(baseTool, { parameter: { properties: { accession: { type: 'string' } } } }, '4.2.10');
  assert.equal(record.id, baseTool.name);
  assert.equal(record.description, baseTool.description);
  assert.equal(record.nameEn, 'Get UniProt protein entry by accession');
  assert.equal(record.nameZh, '按登录号获取 UniProt 蛋白条目');
  assert.notEqual(record.summaryEn, baseTool.description.split(/(?<=[.!?])\s/)[0]);
  assert.match(record.summaryZh, /UniProt/);
  assert.deepEqual(record.domains, ['proteomics']);
  assert.deepEqual(record.requiredApiKeys, []);
  assert.equal(record.available, true);
  assert.equal(record.upstreamVersion, '4.2.10');
  assert.equal(record.generatedBy, 'rule');
  assert.ok(record.keywordsZh.length > 0 && record.keywordsEn.length > 0);
  assert.ok(record.intents.includes('database_query'));
});

test('uses explicit schema species enums and marks unknown species otherwise', () => {
  const schema = { parameter: { properties: { species: { enum: [null, 'human', 'mouse', 'fly', 'worm', 'yeast', 'fish'] } } } };
  assert.deepEqual(extractSupportedSpecies(baseTool, schema).sort(), ['fish', 'fly', 'human', 'mouse', 'worm', 'yeast'].sort());
  const record = buildRecord(baseTool, { parameter: { properties: {} } }, '4.2.10');
  assert.deepEqual(record.species, ['unknown']);
  assert.ok(record.uncertain.includes('species'));
  assert.ok(record.uncertain.includes('requiredDependencies'));
});

test('does not infer visualization from bibliography or pathways from adverse reactions', () => {
  const entry = buildRecord(baseTool, {}, '4.2.10');
  assert.ok(!entry.intents.includes('visualization'));
  const adverse = buildRecord({ ...baseTool, name: 'FDA_get_adverse_reactions_by_drug_name', category: 'fda_drug_label', description: 'Retrieve adverse reactions information based on the drug name.' }, {}, '4.2.10');
  assert.ok(!adverse.entityTypes.includes('pathway'));
  assert.equal(adverse.nameZh.includes('药物 名称'), false);
  const mutation = buildRecord({ ...baseTool, name: 'Boltz_create_workspace', category: 'boltz_api', description: 'Create an official Boltz workspace.' }, {}, '4.2.10');
  assert.equal(mutation.functionType, 'computation');
  assert.deepEqual(mutation.entityTypes, ['unknown']);
  assert.ok(mutation.uncertain.includes('entityTypes'));
  const calculator = buildRecord({ ...baseTool, name: 'ClinicalCalc_Anion_Gap', category: 'clinical_calculators', description: 'Serum anion gap calculation. Reference range is laboratory-specific.' }, {}, '4.2.10');
  assert.ok(!calculator.intents.includes('literature_search'));
  const regulatory = buildRecord({ ...baseTool, name: 'Activity_infer_ulm', category: 'decoupler_ulm', description: 'Infer transcription-factor activity from gene statistics and a regulatory network with target genes.' }, {}, '4.2.10');
  assert.ok(!regulatory.intents.includes('drug_target_association'));
  const repository = buildRecord({ ...baseTool, name: 'get_arxiv_info', category: 'software_bioinformatics', description: 'Get information about the arXiv preprint repository.' }, {}, '4.2.10');
  assert.ok(!repository.intents.includes('dataset_discovery'));
  const foldChange = buildRecord({ ...baseTool, name: 'DESeq2_analyze', category: 'deseq2', description: 'Analyze differential expression using log fold change values.' }, {}, '4.2.10');
  assert.ok(!foldChange.intents.includes('known_structure_retrieval'));
  const constraint = buildRecord({ ...baseTool, name: 'gnomad_get_gene_constraints', category: 'gnomad_constraint', description: 'Determine variant constraint scores for a gene.' }, {}, '4.2.10');
  assert.ok(!constraint.entityTypes.includes('organism'));
  assert.ok(!constraint.entityTypes.includes('ontology'));
  assert.ok(constraint.entityTypes.includes('variant'));
});

test('preserves mixed-case source labels such as ChEMBL', () => {
  const record = buildRecord({ ...baseTool, name: 'ChEMBL_search_cell_lines', category: 'ChEMBL', description: 'Search ChEMBL cell lines.' }, {}, '4.2.10');
  assert.equal(record.nameEn, 'Search ChEMBL cell lines');
  assert.ok(record.nameZh.includes('ChEMBL'));
  assert.ok(!record.nameZh.includes('Ch EMBL'));
  const pubmed = buildRecord({ ...baseTool, name: 'PubMed_Guidelines_Search', category: 'guidelines', description: 'Search PubMed guidelines.' }, {}, '4.2.10');
  assert.ok(pubmed.nameEn.includes('PubMed'));
  assert.ok(!pubmed.nameEn.includes('Pub Med'));
});

test('applies evidence-reviewed display corrections without changing identity', () => {
  const corrected = buildRecord({ ...baseTool, name: 'AlphaMissense_get_variant_score', category: 'alphamissense', description: 'Classify a missense variant; no numeric score is available.' }, {}, '4.2.10');
  assert.equal(corrected.id, 'AlphaMissense_get_variant_score');
  assert.equal(corrected.nameEn, 'Classify a missense variant with AlphaMissense');
});

test('classifies enrichment and identifier mapping intent from evidence', () => {
  const enrichment = buildRecord({ ...baseTool, name: 'Enrichr_enrich', category: 'enrichr_ext', description: 'Perform gene set enrichment analysis using Enrichr.' }, {}, '4.2.10');
  assert.ok(enrichment.intents.includes('enrichment_analysis'));
  const mapping = buildRecord({ ...baseTool, name: 'UniProtIDMap_convert_ids', category: 'uniprot_idmapping', description: 'Convert identifiers between UniProt and other databases.' }, {}, '4.2.10');
  assert.ok(mapping.intents.includes('id_resolution'));
  assert.equal(mapping.functionType, 'id-resolution');
});

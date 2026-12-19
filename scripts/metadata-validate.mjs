#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PATHS, extractSupportedSpecies } from './metadata-rules.mjs';

const REQUIRED_STRINGS = ['id', 'description', 'nameZh', 'nameEn', 'summaryZh', 'summaryEn', 'source', 'functionType', 'upstreamVersion', 'generatedBy'];
const REQUIRED_ARRAYS = ['domains', 'intents', 'keywordsZh', 'keywordsEn', 'aliases', 'entityTypes', 'species', 'requiredApiKeys', 'requiredPackages', 'uncertain'];
const INTENTS = new Set(['database_query', 'id_resolution', 'literature_search', 'known_structure_retrieval', 'structure_prediction', 'pathway_retrieval', 'enrichment_analysis', 'visualization', 'dataset_discovery', 'omics_computation', 'drug_target_association', 'general']);
const FUNCTION_TYPES = new Set(['query', 'retrieval', 'prediction', 'computation', 'visualization', 'id-resolution', 'literature']);
const GENERATED_BY = new Set(['rule', 'llm', 'rule+llm']);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const firstSentence = text => String(text || '').trim().replace(/\s+/g, ' ').split(/(?<=[.!?])\s/)[0];

function validateRecord(record, tool, index, schemas, backendVersion) {
  const errors = [];
  const prefix = `${tool?.name || `record ${index}`}`;
  if (!record || typeof record !== 'object' || Array.isArray(record)) return [`${prefix}: record is not an object`];
  for (const field of REQUIRED_STRINGS) {
    if (typeof record[field] !== 'string' || !record[field].trim()) errors.push(`${prefix}: missing or empty ${field}`);
  }
  for (const field of REQUIRED_ARRAYS) {
    if (!Array.isArray(record[field])) errors.push(`${prefix}: ${field} must be an array`);
  }
  if (errors.length) return errors;
  if (record.id !== tool.name) errors.push(`${prefix}: id does not match catalog at index ${index} (${record.id})`);
  if (record.description !== tool.description) errors.push(`${prefix}: original description differs from catalog`);
  if (!/[\u3400-\u9fff]/.test(record.nameZh)) errors.push(`${prefix}: nameZh has no Chinese characters`);
  if (!/[\u3400-\u9fff]/.test(record.summaryZh)) errors.push(`${prefix}: summaryZh has no Chinese characters`);
  if (record.nameZh === record.nameEn || record.nameZh === tool.description || record.nameZh === firstSentence(tool.description)) errors.push(`${prefix}: nameZh is raw English/description text`);
  if (record.nameEn === tool.description || record.nameEn === firstSentence(tool.description)) errors.push(`${prefix}: nameEn copies the raw description`);
  if (record.summaryEn === tool.description || record.summaryEn === firstSentence(tool.description)) errors.push(`${prefix}: summaryEn copies the raw first description sentence`);
  if (record.summaryZh === tool.description) errors.push(`${prefix}: summaryZh copies the raw description`);
  if (record.nameEn.length > 240 || record.nameZh.length > 240) errors.push(`${prefix}: display name exceeds 240 characters`);
  if (record.summaryEn.length > 1000 || record.summaryZh.length > 1000) errors.push(`${prefix}: summary exceeds 1000 characters`);
  if (!record.keywordsZh.length) errors.push(`${prefix}: keywordsZh must be non-empty`);
  if (!record.keywordsEn.length) errors.push(`${prefix}: keywordsEn must be non-empty`);
  if (!record.keywordsEn.includes(tool.name)) errors.push(`${prefix}: keywordsEn must include the original tool id`);
  if (!record.aliases.includes(tool.name)) errors.push(`${prefix}: aliases must include the original tool id`);
  if (!record.intents.length || record.intents.some(intent => !INTENTS.has(intent))) errors.push(`${prefix}: intents contain an unsupported registry label or are empty`);
  if (!FUNCTION_TYPES.has(record.functionType)) errors.push(`${prefix}: unsupported functionType ${record.functionType}`);
  if (!GENERATED_BY.has(record.generatedBy)) errors.push(`${prefix}: invalid generatedBy ${record.generatedBy}`);
  if (!same(record.domains, tool.domains || [])) errors.push(`${prefix}: domains differ from catalog`);
  if (record.source !== tool.category) errors.push(`${prefix}: source differs from catalog category`);
  if (record.requiresCredentials !== Boolean(tool.gated)) errors.push(`${prefix}: requiresCredentials differs from gated`);
  if (record.available !== Boolean(tool.available)) errors.push(`${prefix}: available differs from catalog`);
  if (!same(record.requiredApiKeys, tool.required_api_keys || [])) errors.push(`${prefix}: requiredApiKeys differ from catalog`);
  if (typeof record.requiresDependencies !== 'boolean') errors.push(`${prefix}: requiresDependencies must be boolean`);
  const packages = tool.required_packages || schemas[tool.name]?.required_packages || [];
  if (!same(record.requiredPackages, packages)) errors.push(`${prefix}: requiredPackages differ from required_packages evidence`);
  if (record.requiresDependencies !== (packages.length > 0)) errors.push(`${prefix}: requiresDependencies disagrees with requiredPackages`);
  if (record.upstreamVersion !== (backendVersion || 'unknown')) errors.push(`${prefix}: upstreamVersion differs from catalog backend version`);
  const expectedSpecies = extractSupportedSpecies(tool, schemas[tool.name] || {});
  const expected = expectedSpecies.length ? expectedSpecies : ['unknown'];
  if (!same([...record.species].sort(), [...expected].sort())) errors.push(`${prefix}: species are not supported by schema/source evidence (expected ${expected.join(',')})`);
  if (record.species.includes('unknown') && !record.uncertain.includes('species')) errors.push(`${prefix}: unknown species must be flagged in uncertain`);
  if (record.entityTypes.includes('unknown') && !record.uncertain.includes('entityTypes')) errors.push(`${prefix}: unknown entityTypes must be flagged in uncertain`);
  if (record.subdomain !== null && typeof record.subdomain !== 'string') errors.push(`${prefix}: subdomain must be a string or null`);
  if (record.subdomain === null && !record.uncertain.includes('subdomain')) errors.push(`${prefix}: unknown subdomain must be flagged in uncertain`);
  if (record.upstreamVersion === 'unknown' && !record.uncertain.includes('upstreamVersion')) errors.push(`${prefix}: unknown upstreamVersion must be flagged in uncertain`);
  if (!Object.hasOwn(tool, 'required_packages') && !Object.hasOwn(schemas[tool.name] || {}, 'required_packages') && !record.uncertain.includes('requiredDependencies')) errors.push(`${prefix}: absent dependency evidence must be flagged in uncertain`);
  return errors;
}

export function validateMetadata(records, catalog, schemas = {}) {
  const errors = [];
  const recordErrors = {};
  if (!Array.isArray(records)) {
    return { total: catalog.tools.length, passed: 0, failed: catalog.tools.length, errorCount: 1, errors: ['tools.json must contain one array'], recordErrors: {} };
  }
  if (records.length !== catalog.tools.length) errors.push(`Record count ${records.length} does not match catalog count ${catalog.tools.length}`);
  const ids = records.map(record => record?.id);
  const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  for (const id of duplicateIds) errors.push(`Duplicate tool id: ${id}`);
  let passed = 0;
  let failed = 0;
  const max = Math.max(records.length, catalog.tools.length);
  for (let index = 0; index < max; index++) {
    const tool = catalog.tools[index];
    const record = records[index];
    if (!tool) { failed++; errors.push(`Extra metadata record at index ${index}: ${record?.id}`); continue; }
    if (!record) { failed++; errors.push(`Missing metadata record for ${tool.name}`); recordErrors[tool.name] = ['Record missing']; continue; }
    const current = validateRecord(record, tool, index, schemas, catalog.backend_version);
    if (current.length) { failed++; recordErrors[tool.name] = current; errors.push(...current); }
    else passed++;
  }
  return { total: catalog.tools.length, passed, failed, errorCount: errors.length, errors, recordErrors };
}

function main() {
  const catalog = JSON.parse(fs.readFileSync(PATHS.index, 'utf8'));
  const schemas = JSON.parse(fs.readFileSync(PATHS.schemas, 'utf8'));
  const records = JSON.parse(fs.readFileSync(PATHS.tools, 'utf8'));
  const result = validateMetadata(records, catalog, schemas);
  const report = {
    generatedAt: new Date().toISOString(),
    total: result.total,
    passed: result.passed,
    failed: result.failed,
    errorCount: result.errorCount,
    generatedBy: Object.fromEntries([...new Set(records.map(record => record.generatedBy))].map(kind => [kind, records.filter(record => record.generatedBy === kind).length])),
    errors: result.errors,
  };
  const reportPath = path.join(ROOT_FOR_REPORT(), 'artifacts/metadata-validation.json');
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`Metadata validation: ${result.passed} passed, ${result.failed} failed, ${result.errorCount} errors (total ${result.total}).`);
  console.log(`Validation report: ${reportPath}`);
  if (result.failed || result.errorCount) process.exitCode = 1;
}

function ROOT_FOR_REPORT() {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

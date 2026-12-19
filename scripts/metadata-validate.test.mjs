import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRecord } from './metadata-rules.mjs';
import { validateMetadata } from './metadata-validate.mjs';

const tool = {
  name: 'UniProt_get_entry_by_accession', category: 'uniprot', description: 'Get a UniProtKB entry by accession.',
  domains: ['proteomics'], required_api_keys: [], gated: false, available: true,
};
const catalog = { backend_version: '4.2.10', tools: [tool] };

test('accepts a complete deterministic record', () => {
  const record = buildRecord(tool, {}, catalog.backend_version);
  const result = validateMetadata([record], catalog);
  assert.equal(result.passed, 1);
  assert.equal(result.failed, 0);
});

test('rejects id drift, unflagged unknown species, and missing Chinese keywords', () => {
  const record = { ...buildRecord(tool, {}, catalog.backend_version), id: 'Changed_id', species: ['unknown'], uncertain: [], keywordsZh: [] };
  const result = validateMetadata([record], catalog);
  assert.equal(result.failed, 1);
  assert.ok(result.errors.some(error => error.includes('id does not match')));
  assert.ok(result.errors.some(error => error.includes('unknown species')));
  assert.ok(result.errors.some(error => error.includes('keywordsZh')));
});

test('rejects fabricated species not supported by the deterministic evidence extractor', () => {
  const record = { ...buildRecord(tool, {}, catalog.backend_version), species: ['mouse'], uncertain: [] };
  const result = validateMetadata([record], catalog);
  assert.equal(result.failed, 1);
  assert.ok(result.errors.some(error => error.includes('species are not supported')));
});

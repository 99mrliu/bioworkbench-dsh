import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PATHS } from './metadata-rules.mjs';
import { selectStratifiedSample } from './metadata-qc.mjs';

const catalog = JSON.parse(fs.readFileSync(PATHS.index, 'utf8'));
const records = JSON.parse(fs.readFileSync(PATHS.tools, 'utf8'));

test('selects 320 unique records with four balanced, reproducible strata', () => {
  const first = selectStratifiedSample(records, catalog.tools, 80);
  const second = selectStratifiedSample(records, catalog.tools, 80);
  assert.equal(first.length, 320);
  assert.equal(new Set(first.map(item => item.id)).size, 320);
  assert.deepEqual(first, second);
  for (const stratum of ['common-source', 'long-tail', 'cross-domain', 'unclassified']) {
    assert.equal(first.filter(item => item.stratum === stratum).length, 80);
  }
  assert.ok(first.some(item => item.stratum === 'common-source'));
  assert.ok(first.some(item => item.stratum === 'long-tail'));
  assert.ok(first.some(item => item.domains.includes('unclassified')));
});

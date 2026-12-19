#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { PATHS } from './metadata-rules.mjs';
import { DISPLAY_OVERRIDES } from './metadata-dictionaries.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QC_MD = path.join(ROOT, 'artifacts/metadata-qc.md');
const QC_SAMPLE = path.join(ROOT, 'artifacts/metadata-qc-sample.json');
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const byStableHash = (a, b) => hash(a.id).localeCompare(hash(b.id));

// Filled only after inspecting the sampled catalog evidence and final bilingual output.
const REVIEW_COMPLETE = false;
const REVIEW_ISSUES = {
  AlphaGenome_predict_interval: {
    note: 'Both names imply predicting the interval itself rather than its genomic output tracks.',
    suggestion: '使用 AlphaGenome 预测基因组区间的多模态轨道 / Predict genomic tracks for an interval with AlphaGenome',
  },
  cBioPortal_get_gene_panel_genes: {
    note: 'Minor Chinese redundancy: “基因 panel 基因” repeats gene without identifying panel membership.',
    suggestion: '获取 cBioPortal 基因 panel 的成员基因',
  },
  DNA_golden_gate_design: {
    note: 'Chinese name is too generic and lacks natural spacing; the operation designs assembly parts.',
    suggestion: '设计 Golden Gate 组装部件 / Design Golden Gate assembly parts',
  },
  Epidemiology_standardize: {
    note: 'Chinese name narrows the operation to age although any stratification variable is supported.',
    suggestion: '计算流行病学标准化率或 SMR',
  },
  AlphaMissense_get_variant_score: {
    note: 'English name requests a score although upstream supplies classification only; the summary correctly states this limitation.',
    suggestion: 'Classify a missense variant with AlphaMissense',
  },
  BacDive_get_strain: {
    note: 'English name omits the curated phenotype content that distinguishes this operation.',
    suggestion: 'Get BacDive strain phenotype',
  },
  AlphaGenome_score_interval: {
    note: 'Both names are ambiguous about the object being scored; the output is gene-mask activity by gene and track.',
    suggestion: '使用 AlphaGenome 评估基因组区间的基因掩码活性 / Score gene-mask activity for an interval with AlphaGenome',
  },
  ENAPortal_search_runs_fastq: {
    note: 'Chinese name mixes untranslated “runs FASTQ” and does not clearly express the download-link result.',
    suggestion: '检索 ENA 测序运行的 FASTQ 下载链接 / Search ENA runs for FASTQ download links',
  },
  FAERS_calculate_disproportionality: {
    note: '“不比例性” is not natural pharmacovigilance terminology for disproportionality.',
    suggestion: '计算 FAERS 药物-事件对的比例失衡性',
  },
  GlobalNames_data_sources: {
    note: 'English display name lowercases the Global Names proper noun.',
    suggestion: 'List Global Names data sources',
  },
};

function takeRoundRobin(groups, used, quota, stratum) {
  const selected = [];
  const keys = [...groups.keys()].sort();
  while (selected.length < quota) {
    let progressed = false;
    for (const key of keys) {
      const candidates = groups.get(key) || [];
      while (candidates.length && used.has(candidates[0].id)) candidates.shift();
      const candidate = candidates.shift();
      if (!candidate) continue;
      used.add(candidate.id);
      selected.push({ ...candidate, stratum });
      progressed = true;
      if (selected.length === quota) break;
    }
    if (!progressed) break;
  }
  return selected;
}

function makeGroups(candidates, keyFn) {
  const groups = new Map();
  for (const candidate of [...candidates].sort(byStableHash)) {
    const key = keyFn(candidate);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(candidate);
  }
  return groups;
}

export function selectStratifiedSample(records, catalogTools, perStratum = 80) {
  const byId = new Map(records.map(record => [record.id, record]));
  const counts = new Map();
  for (const tool of catalogTools) counts.set(tool.category, (counts.get(tool.category) || 0) + 1);
  const commonCategories = new Set([...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 40).map(([category]) => category));
  const enriched = catalogTools.map(tool => ({ ...byId.get(tool.name), category: tool.category, description: tool.description }));
  const used = new Set();
  const result = [];
  const strata = [
    ['common-source', enriched.filter(record => commonCategories.has(record.category)), record => record.category],
    ['long-tail', enriched.filter(record => counts.get(record.category) <= 3), record => record.category],
    ['cross-domain', enriched.filter(record => record.domains.length >= 2), record => [...record.domains].sort()[0]],
    ['unclassified', enriched.filter(record => record.domains.includes('unclassified')), record => record.category],
  ];
  for (const [name, candidates, keyFn] of strata) result.push(...takeRoundRobin(makeGroups(candidates, keyFn), used, perStratum, name));
  if (result.length < perStratum * 4) {
    result.push(...takeRoundRobin(makeGroups(enriched, record => record.category), used, perStratum * 4 - result.length, 'supplemental'));
  }
  return result;
}

function escapeCell(value) {
  return String(value ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ').trim();
}

function report(sample, records, catalogTools) {
  const issues = sample.filter(item => REVIEW_ISSUES[item.id]);
  const unresolved = issues.filter(item => !DISPLAY_OVERRIDES[item.id]);
  const accepted = sample.length - unresolved.length;
  const llmRefined = records.filter(record => record.generatedBy === 'rule+llm').length;
  const descriptionById = new Map(catalogTools.map(tool => [tool.name, tool.description]));
  const rawCopy = records.filter(record => record.summaryEn === String(descriptionById.get(record.id) || '').trim().replace(/\s+/g, ' ').split(/(?<=[.!?])\s/)[0]).length;
  const categoryCoverage = new Set(sample.map(item => item.category)).size;
  const domainCoverage = new Set(sample.flatMap(item => item.domains)).size;
  const lines = [
    '# BioWorkbench v0.3 Metadata Stratified Quality Check',
    '',
    `Review status: ${REVIEW_COMPLETE ? 'complete' : 'pending manual evidence review'}`,
    '',
    '## Scope and method',
    '',
    `- Sample size: **${sample.length} unique tools** (four non-overlapping strata of ${sample.length / 4}: common sources, long-tail sources, cross-domain tools, and previously unclassified tools).`,
    `- Coverage in this sample: **${categoryCoverage} source categories** and **${domainCoverage} catalog domains**.`,
    '- Sampling is deterministic: SHA-256 ordering of immutable tool IDs, with round-robin selection within each stratum.',
    '- Review compares `nameZh`, `nameEn`, and both summaries with the original tool ID, category, catalog description, and parameter evidence. Proper nouns and algorithm names are checked explicitly.',
    '- This is metadata/evidence review, not execution testing of upstream tools.',
    '',
    '## Naming accuracy',
    '',
  ];
  if (!REVIEW_COMPLETE) {
    lines.push('Manual review has not been marked complete; no accuracy percentage is claimed yet.', '');
  } else {
    lines.push(`- Accepted in the final corpus: **${accepted}/${sample.length} (${(accepted / sample.length * 100).toFixed(1)}%)**.`);
    lines.push(`- Issues found during review: **${issues.length}/${sample.length} (${(issues.length / sample.length * 100).toFixed(1)}%)**; resolved with deterministic reviewed overrides: **${issues.length - unresolved.length}**; unresolved: **${unresolved.length}**.`);
    lines.push('- Mechanical requirements (ID identity, non-empty Chinese, keywords, operational-field fidelity, and evidence-constrained species) are reported separately by `metadata-validate.mjs`.', '');
  }
  lines.push('## Corpus and refinement statistics', '');
  lines.push(`- Corpus: ${records.length} records; LLM-refined: ${llmRefined}; deterministic rule only: ${records.length - llmRefined}.`);
  lines.push(`- Unknown species (explicitly flagged): ${records.filter(record => record.species.includes('unknown')).length}.`);
  lines.push(`- Unknown entity types (explicitly flagged): ${records.filter(record => record.entityTypes.includes('unknown')).length}.`);
  lines.push(`- Unknown subdomains (explicitly flagged): ${records.filter(record => record.subdomain === null).length}.`);
  lines.push(`- Missing dependency evidence (explicitly flagged): ${records.filter(record => record.uncertain.includes('requiredDependencies')).length}.`);
  lines.push(`- English summaries copied verbatim from the raw first description sentence: ${rawCopy}.`);
  lines.push('', '## Issues found', '');
  if (REVIEW_COMPLETE && !issues.length) {
    lines.push('No naming or summary inaccuracies were found in the reviewed sample. Conservative unknown species/subdomain/dependency flags are intentional and are not counted as naming defects.', '');
  } else if (REVIEW_COMPLETE) {
    lines.push('| Tool | Stratum | Issue found | Final corrected name | Resolution |', '|---|---|---|---|---|');
    for (const item of issues) {
      const issue = REVIEW_ISSUES[item.id];
      const status = DISPLAY_OVERRIDES[item.id] ? `Resolved: ${issue.suggestion}` : `Suggested: ${issue.suggestion}`;
      lines.push(`| \`${escapeCell(item.id)}\` | ${item.stratum} | ${escapeCell(issue.note)} | ${escapeCell(item.nameZh)} / ${escapeCell(item.nameEn)} | ${escapeCell(status)} |`);
    }
    lines.push('');
  } else {
    lines.push('Pending completion of evidence review.', '');
  }
  lines.push('## Known limitations', '');
  lines.push('- `species: ["unknown"]` means the catalog/schema did not provide sufficient support; it does not assert lack of organism support.');
  lines.push('- The catalog has no `required_packages` fields, so absent dependency evidence remains explicitly uncertain rather than being interpreted as proof of no dependencies.');
  lines.push('- `upstreamVersion` is the catalog-wide ToolUniverse backend version, not an independently verified version of each external resource.');
  lines.push('- Stratified review estimates sampled metadata quality; it is not a claim that every unreviewed summary is flawless.', '');
  lines.push('## Full stratified review ledger', '');
  lines.push('| # | Stratum | Tool ID | Chinese display name | English display name | Verdict |', '|---:|---|---|---|---|---|');
  sample.forEach((item, index) => {
    const verdict = !REVIEW_COMPLETE ? 'Pending' : REVIEW_ISSUES[item.id] ? (DISPLAY_OVERRIDES[item.id] ? 'Resolved; accepted' : 'Unresolved issue') : 'Accepted';
    lines.push(`| ${index + 1} | ${item.stratum} | \`${escapeCell(item.id)}\` | ${escapeCell(item.nameZh)} | ${escapeCell(item.nameEn)} | ${verdict} |`);
  });
  lines.push('');
  return lines.join('\n');
}

function main() {
  const records = JSON.parse(fs.readFileSync(PATHS.tools, 'utf8'));
  const catalog = JSON.parse(fs.readFileSync(PATHS.index, 'utf8'));
  const sample = selectStratifiedSample(records, catalog.tools, 80);
  fs.writeFileSync(QC_SAMPLE, `${JSON.stringify(sample.map((item, index) => ({
    sampleIndex: index + 1,
    stratum: item.stratum,
    id: item.id,
    category: item.category,
    domains: item.domains,
    description: item.description,
    nameZh: item.nameZh,
    nameEn: item.nameEn,
    summaryZh: item.summaryZh,
    summaryEn: item.summaryEn,
    generatedBy: item.generatedBy,
    uncertain: item.uncertain,
  })), null, 2)}\n`);
  fs.writeFileSync(QC_MD, report(sample, records, catalog.tools));
  console.log(`Wrote ${sample.length}-record stratified QC ledger: ${QC_MD}`);
  console.log(`Review evidence: ${QC_SAMPLE}; review complete: ${REVIEW_COMPLETE}; issues: ${sample.filter(item => REVIEW_ISSUES[item.id]).length}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

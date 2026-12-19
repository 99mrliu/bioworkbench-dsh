#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PATHS } from './metadata-rules.mjs';
import { DISPLAY_OVERRIDES } from './metadata-dictionaries.mjs';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const batchSize = Math.max(1, Math.min(30, Number(option('--batch-size', 20))));
const limit = Math.max(0, Number(option('--limit', 0)));
const maxAttempts = Math.max(1, Math.min(5, Number(option('--attempts', 3))));
const model = option('--model', 'deepseek-chat');
const baseUrl = option('--base-url', 'https://api.deepseek.com').replace(/\/$/, '');
const credentialPath = path.join(os.homedir(), '.dsh/.credentials.yaml');
const reportPath = path.join(path.dirname(PATHS.metadataDir), '../artifacts/metadata-llm-report.json');

function atomicJson(file, value) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`);
  fs.renameSync(tmp, file);
}

function readApiKey() {
  if (!fs.existsSync(credentialPath)) return { key: null, reason: `Credential file not found: ${credentialPath}` };
  const yaml = fs.readFileSync(credentialPath, 'utf8');
  const refs = yaml.match(/^refs:\s*\n([\s\S]*?)(?=^\S|\s*$)/m)?.[1] || yaml;
  const match = refs.match(/^\s*DEEPSEEK_API_KEY\s*:\s*(?:"([^"]+)"|'([^']+)'|([^\s#]+))/m);
  const key = (match?.[1] || match?.[2] || match?.[3] || '').trim();
  return key ? { key, reason: null } : { key: null, reason: 'refs.DEEPSEEK_API_KEY is missing or empty' };
}

function emptyLlm() {
  return { status: 'not_run', model, completedIds: [], failedBatches: [], refinements: {}, lastError: null };
}

function checkpoint() {
  if (!fs.existsSync(PATHS.checkpoint)) throw new Error('Run metadata-rules.mjs first to create the baseline and checkpoint.');
  const value = JSON.parse(fs.readFileSync(PATHS.checkpoint, 'utf8'));
  value.llm ||= emptyLlm();
  value.llm.completedIds ||= [];
  value.llm.failedBatches ||= [];
  value.llm.refinements ||= {};
  return value;
}

function cleanText(value, max = 600) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '';
}

function cleanKeywords(value, fallback) {
  if (!Array.isArray(value)) return fallback;
  const cleaned = [...new Set(value.filter(x => typeof x === 'string').map(x => x.trim()).filter(x => x && x.length <= 100))].slice(0, 16);
  return cleaned.length ? cleaned : fallback;
}

function safeError(error) {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/sk-[A-Za-z0-9_-]+/g, '[redacted]').replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').slice(0, 500);
}

function requestPayload(tools, schemas, records) {
  const input = tools.map(tool => {
    const record = records.find(item => item.id === tool.name);
    const schema = schemas[tool.name] || {};
    return {
      id: tool.name,
      category: tool.category,
      domains: tool.domains,
      description: cleanText(tool.description, 1400),
      parameters: Object.keys(schema?.parameter?.properties || {}).slice(0, 30),
      baseline: { nameZh: record.nameZh, nameEn: record.nameEn, summaryZh: record.summaryZh, summaryEn: record.summaryEn },
    };
  });
  return {
    model,
    temperature: 0.1,
    max_tokens: 8192,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: [
          'You refine bilingual metadata for biomedical research tools. Return one JSON object with key "records" containing exactly one record per input tool.',
          'Each record must contain id, nameZh, nameEn, summaryZh, summaryEn, keywordsZh, keywordsEn. Keep every id byte-for-byte unchanged.',
          'Use the tool name, full supplied description, category and parameters as evidence. Do not invent capabilities, species, parameters or database coverage.',
          'nameZh: concise natural Simplified Chinese for biomedical researchers; retain exact database, algorithm and gene names. nameEn: concise English display name.',
          'summaryZh and summaryEn: one or two accurate functional sentences; explain the operation and useful result, not merely its category. Never copy the raw first description sentence verbatim.',
          'Never use the raw first description sentence verbatim as nameEn either, even when it is short. Paraphrase it into a concise natural English verb phrase, and independently write a functional summary.',
          'Describe the actual output precisely: do not promise a numeric score for classification-only results, do not name the input interval as the predicted object when the output is genomic tracks, and avoid repeated or untranslated wording.',
          'keywordsZh and keywordsEn: arrays of useful search terms including common query phrasings and Chinese synonyms where appropriate; include proper nouns and the original id.',
          'Keep output compact. Do not add explanatory text outside JSON.',
        ].join('\n'),
      },
      { role: 'user', content: JSON.stringify({ tools: input }) },
    ],
  };
}

async function callDeepSeek(key, tools, schemas, records) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(requestPayload(tools, schemas, records)),
      signal: controller.signal,
    });
    if (!response.ok) {
      const error = new Error(`DeepSeek API HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }
    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content !== 'string') throw new Error('DeepSeek response did not contain message content');
    const parsed = JSON.parse(content.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
    if (!Array.isArray(parsed.records)) throw new Error('DeepSeek JSON response lacks a records array');
    return parsed.records;
  } finally {
    clearTimeout(timeout);
  }
}

function validateRefinements(values, tools, baselineRecords) {
  if (values.length !== tools.length) throw new Error(`Expected ${tools.length} refined records, received ${values.length}`);
  const byId = new Map(values.map(value => [value.id, value]));
  if (byId.size !== values.length) throw new Error('DeepSeek returned duplicate tool ids');
  const output = {};
  for (const tool of tools) {
    const value = byId.get(tool.name);
    if (!value) throw new Error(`DeepSeek omitted ${tool.name}`);
    const baseline = baselineRecords.find(record => record.id === tool.name);
    const refined = {};
    for (const field of ['nameZh', 'nameEn', 'summaryZh', 'summaryEn']) {
      const text = cleanText(value[field], field.startsWith('name') ? 240 : 800);
      if (!text) throw new Error(`${tool.name}: empty ${field}`);
      refined[field] = text;
    }
    if (!/[\u3400-\u9fff]/.test(refined.nameZh) || !/[\u3400-\u9fff]/.test(refined.summaryZh)) throw new Error(`${tool.name}: Chinese fields lack Chinese text`);
    if (refined.nameZh === refined.nameEn) throw new Error(`${tool.name}: Chinese and English names are identical`);
    const firstSentence = cleanText(tool.description).split(/(?<=[.!?])\s/)[0];
    if (refined.summaryEn === firstSentence || refined.nameEn === firstSentence) throw new Error(`${tool.name}: copied the raw first description sentence`);
    refined.keywordsZh = cleanKeywords(value.keywordsZh, baseline.keywordsZh);
    refined.keywordsEn = cleanKeywords(value.keywordsEn, baseline.keywordsEn);
    if (!refined.keywordsEn.includes(tool.name)) refined.keywordsEn.unshift(tool.name);
    output[tool.name] = refined;
  }
  return output;
}

function applyRefinements(records, refinements) {
  return records.map(record => {
    const refined = refinements[record.id];
    if (!refined) return record;
    return {
      ...record,
      ...refined,
      ...DISPLAY_OVERRIDES[record.id],
      generatedBy: 'rule+llm',
      uncertain: record.uncertain.filter(field => field !== 'nameZh'),
    };
  });
}

function writeReport(checkpointValue, records) {
  const completed = checkpointValue.llm.completedIds.length;
  atomicJson(reportPath, {
    status: checkpointValue.llm.status,
    model,
    total: records.length,
    llmRefined: completed,
    ruleOnly: records.length - completed,
    failedTools: checkpointValue.llm.failedBatches.reduce((sum, batch) => sum + batch.ids.length, 0),
    lastError: checkpointValue.llm.lastError,
    note: completed === records.length ? 'All records have deterministic rule provenance plus validated LLM refinement.' : 'Unrefined records retain the complete deterministic baseline.',
  });
}

async function main() {
  if (!fs.existsSync(PATHS.tools)) throw new Error('Run metadata-rules.mjs before metadata-llm.mjs.');
  const catalog = JSON.parse(fs.readFileSync(PATHS.index, 'utf8'));
  const schemas = JSON.parse(fs.readFileSync(PATHS.schemas, 'utf8'));
  let records = JSON.parse(fs.readFileSync(PATHS.tools, 'utf8'));
  const state = checkpoint();
  const credential = readApiKey();
  if (!credential.key) {
    state.llm.status = 'unavailable';
    state.llm.lastError = credential.reason;
    atomicJson(PATHS.checkpoint, state);
    writeReport(state, records);
    console.log(`LLM refinement skipped: ${credential.reason}. Deterministic baseline retained.`);
    return;
  }

  records = applyRefinements(records, state.llm.refinements);
  atomicJson(PATHS.tools, records);
  const completed = new Set(state.llm.completedIds);
  let pending = catalog.tools.filter(tool => !completed.has(tool.name));
  if (limit) pending = pending.slice(0, limit);
  if (!pending.length) {
    state.llm.status = completed.size === catalog.tools.length ? 'completed' : 'partial';
    atomicJson(PATHS.checkpoint, state);
    writeReport(state, records);
    console.log(`No pending tools. LLM-refined ${completed.size}/${catalog.tools.length}.`);
    return;
  }

  state.llm.status = 'running';
  state.llm.model = model;
  state.llm.lastError = null;
  atomicJson(PATHS.checkpoint, state);
  console.log(`Starting DeepSeek refinement: ${pending.length} pending tools, ${state.llm.completedIds.length} already complete.`);

  for (let offset = 0; offset < pending.length; offset += batchSize) {
    const tools = pending.slice(offset, offset + batchSize);
    const batchNumber = Math.floor(offset / batchSize) + 1;
    let refined = null;
    let lastError = null;
    for (let attempt = 1; attempt <= maxAttempts && !refined; attempt++) {
      try {
        const values = await callDeepSeek(credential.key, tools, schemas, records);
        refined = validateRefinements(values, tools, records);
      } catch (error) {
        lastError = safeError(error);
        if (error?.status === 401 || error?.status === 403) break;
      }
    }
    const batchIds = new Set(tools.map(tool => tool.name));
    const priorFailures = state.llm.failedBatches
      .map(batch => ({ ...batch, ids: batch.ids.filter(id => !batchIds.has(id)) }))
      .filter(batch => batch.ids.length);
    if (!refined) {
      state.llm.failedBatches = [...priorFailures, { ids: tools.map(tool => tool.name), attempts: maxAttempts, lastError }];
      state.llm.lastError = lastError;
      state.llm.status = 'partial';
      atomicJson(PATHS.checkpoint, state);
      console.log(`Batch ${batchNumber}: failed; baseline retained for ${tools.length} tools (${lastError})`);
      if (/HTTP 401|HTTP 403/.test(lastError || '')) break;
      continue;
    }
    Object.assign(state.llm.refinements, refined);
    for (const tool of tools) {
      if (!completed.has(tool.name)) state.llm.completedIds.push(tool.name);
      completed.add(tool.name);
    }
    state.llm.failedBatches = priorFailures;
    state.llm.lastError = null;
    state.llm.status = completed.size === catalog.tools.length ? 'completed' : 'running';
    records = applyRefinements(records, state.llm.refinements);
    atomicJson(PATHS.tools, records);
    atomicJson(PATHS.checkpoint, state);
    writeReport(state, records);
    console.log(`Batch ${batchNumber}: checkpointed ${completed.size}/${catalog.tools.length} LLM-refined tools.`);
  }
  state.llm.status = completed.size === catalog.tools.length ? 'completed' : 'partial';
  atomicJson(PATHS.checkpoint, state);
  writeReport(state, records);
  console.log(`DeepSeek pass ended: ${completed.size}/${catalog.tools.length} refined; ${catalog.tools.length - completed.size} deterministic baseline records retained.`);
}

main().catch(error => {
  console.error(`Metadata LLM pass failed safely: ${safeError(error)}`);
  process.exitCode = 1;
});

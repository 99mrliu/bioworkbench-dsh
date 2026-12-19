---
name: bioworkbench
description: Biomedical research workbench powered by ToolUniverse. Use FIRST for factual life-science questions needing databases or scientific tools — genes, proteins, structures, drugs, targets, diseases, phenotypes, pathways, omics, literature and evidence. Normalize ANY research request (Chinese or English) into a concise ENGLISH scientific query, then discover tools by hybrid semantic+keyword+domain search over the authoritative English catalog and load them on demand. (中文提问同样适用——先把需求归一化为英文科研查询再检索。)
---

# BioWorkbench

BioWorkbench gives you domain-aware, progressive access to 3000+ ToolUniverse biomedical research tools without flooding your context with every tool schema.

## When to use
Use BioWorkbench FIRST whenever a factual biomedical answer lives in a scientific resource rather than your own knowledge: identifiers, sequences, structures, annotations, drug/target data, disease associations, pathway members, omics measurements, clinical trials, or literature evidence. Prefer it over generic web search for these. Users may ask in Chinese or English; you first normalize the request into an English research query yourself, then discover tools (中文任务同样适用——你先把它归一化为英文科研查询再检索，例如"查找 CRISPR 癌症文献"→"CRISPR cancer therapy literature").

## Domains
Tools are organized into domains: genomics, transcriptomics, single_cell, proteomics, metabolomics, epigenomics, multi_omics, pathways_networks, drug_target, disease_phenotype, literature_evidence, general_scientific. Call `bioworkbench_domains` to see counts and keywords.

## Workflow (progressive disclosure)
1. `bioworkbench_status` — check the ToolUniverse backend is connected, see catalog coverage, and current session's loaded-tool/schema-token usage. If disconnected, tell the user to connect via the BioWorkbench sidebar Settings; do not paste keys in chat.
2. **Normalize the research need into a concise ENGLISH scientific query first.** Do this translation yourself, whatever language the user used (e.g. "检索 TP53 的结构" → "TP53 protein structure"; "EGFR 的药物靶点" → "EGFR drug targets"). Then call `bioworkbench_find_tools` with `{ "task": "<English research query>" }`. Agent-side discovery is English-first: the engine searches the authoritative English tool catalog (original IDs, English descriptions, schemas) and returns ranked candidates with concise English summaries, matched channels and reasons. Optionally pass `domains` or `limit`.
   - The BioWorkbench workbench UI separately offers Chinese cross-language search for human users; that is a UI-layer feature and does not change agent-side English discovery.
3. `bioworkbench_load_tools` with `{ "tools": ["<name>", ...] }` — activates chosen tools in the CURRENT session so they become directly callable in the next step. Loading is idempotent and bounded by BOTH a per-session tool-count budget AND a schema-token budget; if a load fails on budget, unload unused tools or choose fewer.
4. **Actually execute** the loaded tool by name with its parameters — never answer from the candidate description alone. Results come from the real database; preserve source/database attribution.
5. For multi-step research, after each result call `bioworkbench_find_tools` again (re-normalize each new sub-task to English) to discover the next stage's tools. `bioworkbench_unload_tools` releases tools you no longer need.

## Viewing definitions
`bioworkbench_find_tools` returns English descriptions; a loaded tool exposes its full parameter schema. The sidebar Domain Explorer shows full schemas and source files, plus Chinese display names/summaries for human readers (UI-layer metadata only — never sent into your context).

## Handling failures
- A tool marked `gated` needs an API key; if it fails with an auth error, report which key is required rather than retrying blindly.
- If the backend is offline, loading still registers schemas from the bundled catalog but execution will fail — surface the connection error.
- If no candidate matches, `bioworkbench_find_tools` falls back to global search; rephrase the English query (more specific database/entity/intent terms) if results are poor.

## Evidence
Always cite the database/resource and any identifiers returned by tools. Do not fabricate results; if a tool returns an error or empty result, say so.

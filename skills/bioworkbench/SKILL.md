---
name: bioworkbench
description: Biomedical research workbench powered by ToolUniverse. Use for factual life-science questions needing databases or scientific tools — genes, proteins, structures, drugs, targets, diseases, phenotypes, pathways, omics, literature and evidence. Discovers relevant tools by domain and loads them on demand.
---

# BioWorkbench

BioWorkbench gives you domain-aware, progressive access to 3000+ ToolUniverse biomedical research tools without flooding your context with every tool schema.

## When to use
Use BioWorkbench whenever a factual biomedical answer lives in a scientific resource rather than your own knowledge: identifiers, sequences, structures, annotations, drug/target data, disease associations, pathway members, omics measurements, clinical trials, or literature evidence.

## Domains
Tools are organized into domains: genomics, transcriptomics, single_cell, proteomics, metabolomics, epigenomics, multi_omics, pathways_networks, drug_target, disease_phenotype, literature_evidence, general_scientific. Call `bioworkbench_domains` to see counts and keywords.

## Workflow (progressive disclosure)
1. `bioworkbench_status` — check the ToolUniverse backend is connected and see catalog coverage. If disconnected, tell the user to connect via the BioWorkbench sidebar Settings; do not paste keys in chat.
2. `bioworkbench_find_tools` with `{ "task": "<natural-language task>" }` — routes the task to relevant domains and returns ranked candidate tools (name, description, domains, whether an API key is required). Optionally pass `domains` or `limit`.
3. `bioworkbench_load_tools` with `{ "tools": ["<name>", ...] }` — activates chosen tools in the CURRENT session. They become directly callable by their native names in the next step. Loading is idempotent and bounded by a per-session budget.
4. Call the loaded tool by name with its parameters. Results come from the real database; preserve the source/database attribution in your answer.
5. `bioworkbench_unload_tools` to release tools you no longer need.

## Viewing definitions
`bioworkbench_find_tools` returns descriptions; a loaded tool exposes its full parameter schema. The sidebar Domain Explorer shows full schemas and source files.

## Handling failures
- A tool marked `gated` needs an API key; if it fails with an auth error, report which key is required rather than retrying blindly.
- If the backend is offline, loading still registers schemas from the bundled catalog but execution will fail — surface the connection error.
- If no candidate matches, `bioworkbench_find_tools` falls back to global search; refine the task wording if results are poor.

## Evidence
Always cite the database/resource and any identifiers returned by tools. Do not fabricate results; if a tool returns an error or empty result, say so.
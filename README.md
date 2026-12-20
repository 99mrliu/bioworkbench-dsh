# BioWorkbench

[中文文档](README.zh-CN.md) · [Release v0.3.0-hotfix.1](https://github.com/99mrliu/bioworkbench-dsh/releases/tag/v0.3.0-hotfix.1) · [License](LICENSE)

**A domain-aware biomedical research plugin for DeepSeek Harness, powered by ToolUniverse.** BioWorkbench helps researchers and AI Agents discover, understand, call and verify thousands of heterogeneous scientific tools through progressive loading and an interactive workbench.

## User guides

- [Quick start from zero](docs/quickstart.md)
- [Model, backend and plugin configuration](docs/configuration.md)
- [Workbench and Agent user guide](docs/user-guide.md)
- [Real research examples and prompts](docs/examples.md)
- [Reproduce static benchmarks and EXP-01](docs/reproduce-experiments.md)
- [Troubleshooting](docs/troubleshooting.md)
- [External-user audit record (2026-12-20)](docs/external-user-audit.md)

It does not reimplement ToolUniverse. Instead, it adds lightweight deterministic discovery, bilingual display metadata, session-scoped dynamic loading, real execution records and a usable research interface.

![BioWorkbench dashboard](artifacts/screenshots/verify/verify-dashboard.png)

## Why progressive tool loading?

Exposing every tool schema makes capabilities visible immediately, but consumes context and makes selection harder. Exposing only a few entry tools keeps context small, but requires a reliable discovery path.

| Approach | Benefit | Cost |
|---|---|---|
| All schemas up front | Direct calls, no discovery step | Large context, difficult selection, high schema overhead |
| Only a fixed small toolset | Small, predictable context | Limited coverage and brittle routing |
| **BioWorkbench progressive loading** | Small entry context plus 3,179-tool reach | Requires discovery, loading and verification steps |

BioWorkbench starts with five entry tools and a domain overview. It then discovers candidates with a deterministic field-weighted BM25 engine, loads only selected schemas into the current Agent, executes them through ToolUniverse, and records evidence. The default runtime needs **no local Embedding, Cross-Encoder, vector database or other model service**.

## What you get

- **3,179 cataloged tools** across **12 research domains**: genomics, proteomics, transcriptomics, single-cell, multi-omics, metabolomics, epigenomics, disease & phenotype, drug targets, pathways & networks, literature & evidence, and general scientific tools.
- **Domain-aware discovery** with Chinese segmentation, aliases, identifier boundaries and English-first Agent queries. Original tool IDs, English schemas and execution contracts remain authoritative; Chinese names and summaries are UI-only metadata.
- **Session-scoped progressive loading** with idempotent load/unload, per-session isolation, a tool-count budget and a 30,000 Schema Token budget.
- **Real database execution** through the local ToolUniverse stdio MCP backend (`uvx tooluniverse`).
- **Nine workbench views**: Dashboard, Capabilities, Graph, Toolbox, Playground, Studio, Evidence, Benchmark Lab and Settings.
- **Reusable research assets**: tool search, session toolbox, saved tool combinations, research-task templates, structured results and evidence export.

![Session toolbox](artifacts/screenshots/verify/verify-toolbox.png)

## Architecture

```mermaid
flowchart LR
  U[Researcher or Agent] --> E[Five entry tools]
  E --> D[Domain-aware BM25 discovery]
  D --> L[Load selected schemas only]
  L --> A[Session-scoped Agent tools]
  A --> M[ToolUniverse stdio MCP]
  M --> S[Public scientific databases]
  S --> R[Structured result]
  R --> V[Execution log and evidence bundle]
  V --> U
```

The UI and Agent share the same discovery engine. The UI can search bilingually; the Agent normalizes requests into concise English scientific queries before discovery. Original ToolUniverse IDs and schemas are never rewritten.

More detail: [Agent/UI separation](docs/architecture-agent-ui-split.md) · [Known limitations](docs/known-limitations.md)

## Requirements

- DeepSeek Harness Desktop `0.3.0-rc.x` (`engines.dsh: >=0.3.0-rc.1 <0.3.1`)
- Node.js 20+ and pnpm (`corepack enable`)
- `uv` / `uvx` for the ToolUniverse backend (for example, `brew install uv` on macOS)
- Network access for backend package installation and public database queries

The first `uvx tooluniverse` launch downloads backend packages into uv's isolated cache. The plugin itself does not download a retrieval model.

## Install

### From the release package

Download `bioworkbench-dsh-0.3.0.tgz` from [v0.3.0-hotfix.1](https://github.com/99mrliu/bioworkbench-dsh/releases/tag/v0.3.0-hotfix.1), then run:

```bash
# Use the DSH CLI from your PATH, or set DSH to the desktop CLI location.
export DSH="${DSH:-dsh}"

# Create an isolated test profile before installing.
"$DSH" --profile bw-demo --from-default-profile web --dump-config
"$DSH" plugin --profile bw-demo add ./bioworkbench-dsh-0.3.0.tgz
"$DSH" --profile bw-demo --host 127.0.0.1 --port 3099 --no-open
```

On macOS with the desktop app in its default location, you can set:

```bash
export DSH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh"
```

Check the package against the SHA256 published with the Release:

```bash
shasum -a 256 bioworkbench-dsh-0.3.0.tgz
```

### From source

```bash
git clone https://github.com/99mrliu/bioworkbench-dsh.git
cd bioworkbench-dsh
pnpm install --frozen-lockfile
pnpm verify
pnpm pack
"$DSH" plugin --profile bw-demo add ./bioworkbench-dsh-0.3.0.tgz
```

## Configure the backend

1. Open the BioWorkbench sidebar in DSH and go to **Settings**.
2. Use the local stdio backend: command `uvx`, arguments `tooluniverse`.
3. Select **Test connection**. The settings page reports connection state and backend version.
4. Optional controls: `autoConnect`, `candidateLimit` (default 10), `loadBudget` (default 40), logging, and the 30,000 Schema Token budget.

Most public tools need no API key. Tools that require one read it from the backend environment; **do not paste credentials into chat, README, issues or Git history**. A backend connection and a provider-specific credential are separate concerns.

## Use

### Interactive workbench

Search a question such as `查找人类 TP53 的已知蛋白结构与相关文献`. Discovery itself is local. Only an explicit **Add to session** or **Execute** action changes the Agent or calls an external tool.

The workbench supports tool inspection, session-scoped loading, schema-driven forms, real execution, saved tool combinations, reusable research tasks and evidence export.

### Agent workflow

Ask a biomedical question without naming a plugin. A typical flow is:

1. `bioworkbench_find_tools` discovers a small candidate set;
2. `bioworkbench_load_tools` loads only the selected tools into the current Agent;
3. the Agent calls those tools by name through ToolUniverse;
4. results and source identifiers are recorded for inspection and export.

Example: `Query TP53's UniProt function annotation and one experimentally determined PDB structure.`

## Real research examples

EXP-01 contains three compact examples with screenshots, data tables and traces:

- [Cross-species PAX6 ortholog check](experiments/exp-01-agent-tool-activation/research-artifacts/B03.png)
- [PDB 4HHB subunit grouping](experiments/exp-01-agent-tool-activation/research-artifacts/B06.png)
- [Caffeine versus theophylline formula comparison](experiments/exp-01-agent-tool-activation/research-artifacts/B13.png)

A broader TP53 case combines HGNC, Ensembl, NCBI Gene, UniProt, InterPro, RCSB PDB, Reactome and PubMed:

![TP53 multi-database case](artifacts/v4-cases/raw/tp53-dossier.png)

See [EXP-01 report](experiments/exp-01-agent-tool-activation/report.md), [TP53 dossier](artifacts/v4-cases/tp53-dossier/report.md), and [contest demo](docs/demo-v04.md).

## Benchmarks and what they mean

### Static retrieval

| Metric | Native ToolUniverse | BioWorkbench lightweight |
|---|---:|---:|
| Recall@10 | 0.483 | 0.583 |
| MRR | 0.530 | 0.623 |
| nDCG | 0.445 | 0.523 |

**The frozen retrieval set was also used for tuning and is not a fully independent test set.** See [benchmark audit](docs/benchmark-audit-v03.md).

### EXP-01 real Agent A/B

| Metric | Native | BioWorkbench |
|---|---:|---:|
| Active discovery | 87.5% | 100% |
| Mean distinct loaded tools | — | 3.7 (maximum concurrent: 9) |
| Mean total Token | 411.1K | 299.7K (−27.1%) |
| Positive research tasks completed | 24/24 | 24/24 |
| Negative-task false triggers | 0/6 | 0/6 |

Read the caveats before interpreting these numbers: active discovery is not the same as plugin activation; both groups completed all positive tasks; total Token includes cache reads and is not a cost estimate; BioWorkbench also had higher non-cached input and longer mean latency. These were small, single-run experiments without blind independent double review. Full protocol and results are in [EXP-01](experiments/exp-01-agent-tool-activation/).

## Build and verify

```bash
pnpm typecheck
pnpm lint
pnpm build
pnpm test
# Or run the complete gate:
pnpm verify
```

The source tree includes static retrieval studies, real Agent experiments, test code and research records. Raw third-party response payloads are replaced by stored-payload hashes in public history; see [release security and sanitization](docs/release-security.md).

## Uninstall

Remove the plugin from the target profile:

```bash
"$DSH" plugin --profile bw-demo remove bioworkbench-dsh
```

Removing a plugin does not require deleting uv's shared cache or any model cache. If you created a dedicated test profile, delete that profile only through your normal profile-management workflow; do not remove shared ToolUniverse data accidentally.

## Known limitations

- Full verification currently targets DSH native/Standard mode on macOS. PTC and remote OAuth backends are not fully validated.
- Retrieval quality depends on the task and corpus. The default BM25 configuration is not claimed to outperform every alternative in every setting.
- External tool availability, rate limits and provider terms can cause failures. A returned record is not automatically a correct scientific conclusion or evidence of causality.
- Public artifacts omit long raw provider responses. Reproduce new queries when independent full-record verification is required.
- Optional semantic retrieval is decoupled and disabled by default. It requires explicit `BIOWB_SEMANTIC=1`, compatible dependencies and a prepared index.

See the complete [limitations](docs/known-limitations.md).

## Acknowledgements and license

BioWorkbench is MIT licensed; see [LICENSE](LICENSE).

- **ToolUniverse** — Apache-2.0, Harvard Medical School / mims-harvard. Catalog derivatives preserve source attribution and modification notices; pinned revision `285ae4debd6d1a51f575049aaea95685684dd731`.
- **DeepSeek Harness / Cordis** — MIT.
- **Model Context Protocol SDK** — MIT.
- **@huggingface/transformers** — MIT, optional development-time semantic experiments only.
- Public scientific data providers listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), including UniProt (CC BY 4.0) and ChEMBL (CC BY-SA 3.0).

The upstream Apache-2.0 and applicable Creative Commons license texts are included under [`licenses/`](licenses/).

# BioWorkbench v0.3.0 Open-Source Release Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Publish a credential-free, license-compliant, reproducible BioWorkbench v0.3.0 repository and installable DSH plugin without rewriting the original workspace or force-pushing GitHub.

**Architecture:** Work only in `<BIOWORKBENCH_ROOT>`. Sanitize reachable history in that clone, then make one release hardening commit containing documentation, notices and reproducibility fixes. Preserve original raw traces privately; public traces retain calls, arguments, timestamps, derived answers, judgments and payload hashes.

**Tech Stack:** TypeScript/Node.js, DSH/Cordis, ToolUniverse MCP, pnpm, Python, git-filter-repo, GitHub CLI.

---

### Task 1: Evidence and history audit

**Files:** all tracked files and commits.

- Confirm `main..v0.4-dev` is fast-forwardable and remote `origin/main` contains only the initial LICENSE commit.
- Scan every commit for private keys, API keys, bearer tokens, URL credentials, private filenames and personal absolute paths.
- Inventory history blobs over 1 MiB, tracked `node_modules`, model weights and package archives.
- Record the ToolUniverse source revision `285ae4debd6d1a51f575049aaea95685684dd731` and derivative source-file hashes.

Expected: no real credential is published; personal paths and raw third-party payloads are explicitly quarantined before any push.

### Task 2: Sanitize reachable history in the isolated clone

**Files:** `/tmp/bw_history_sanitize.py`, every reachable historical blob.

- Replace machine-specific paths with portable placeholders such as `<USER_HOME>`, `<DSH_HOME>`, `<TOOLUNIVERSE_SRC>` and `<BIOWORKBENCH_ROOT>`.
- For `artifacts/` and `experiments/`, remove long raw third-party response strings/objects from `result`, `resultPreview`, `_preview`, `result_excerpt` and `key_excerpt`. Keep tool discovery metadata, short status/error messages, final answers and derived research facts.
- Store each removed payload's SHA256. For EXP-01 traces add `originalTraceSHA256`; adapt `review.py` to verify original lineage and reuse frozen judgments/anchors where payload text is absent.
- Keep a pre-sanitization bundle at `/tmp/bw-release-original.bundle`; never modify `<BIOWORKBENCH_ROOT>`.

Verification: rerun the full-history secret/path scan and JSON parse checks. No personal path or long raw response may remain.

### Task 3: License and provenance hardening

**Files:**
- `licenses/Apache-2.0.txt`
- `NOTICE`
- `THIRD_PARTY_NOTICES.md`
- `data/catalog-manifest.json`
- `scripts/snapshot_catalog.py`
- `scripts/build_index.py`
- `package.json`

- Ship the upstream Apache-2.0 text and explicit ToolUniverse Team/Contributors/EBI OLS attribution and modified-derivative notices.
- Preserve `author`, `license`, `attribution` and source-file metadata in future catalog builds; pin the upstream commit and generated-file hashes.
- Document removal of third-party raw scientific responses and retain applicable source/license links for derived factual research summaries, including UniProt CC BY 4.0 and ChEMBL CC BY-SA 3.0.
- Add `@huggingface/transformers` acknowledgement and package license/repository/homepage/bugs metadata; include `docs`, `licenses`, `NOTICE` and both READMEs in the tarball whitelist.

Verification: compare generated tool counts and schemas, inspect tarball contents, and confirm no model cache or raw third-party response is bundled.

### Task 4: Public documentation and experiment index

**Files:**
- `README.md`
- `README.zh-CN.md`
- `docs/known-limitations.md`
- `docs/release-security.md`
- `experiments/exp-01-agent-tool-activation/README.md`
- `.gitignore`

- Write product-focused English and Chinese documentation covering value, engineering tradeoffs, 12 domains/3,179 tools, progressive loading, nine workbench views, real execution/evidence, architecture, install/config/use/uninstall and limitations.
- Use relative screenshot and case links; no personal absolute paths.
- Present static Recall@10 0.483→0.583 and EXP-01 87.5%→100% discovery, 3.7 average/9 maximum loaded tools, 411.1K→299.7K total Token, 24/24 completions and 0/6 negative triggers with all required caveats.
- Explain payload sanitization and how to reproduce from public traces without claiming raw provider responses are included.

### Task 5: Release verification

Run from the isolated clone:

```bash
pnpm install --frozen-lockfile
pnpm verify
python3 experiments/exp-01-agent-tool-activation/review.py
pnpm pack
```

- Confirm 93 or more tests pass, EXP-01 metrics remain unchanged, and package version/README/manifest are consistent.
- Install the new tgz in a fresh DSH profile, start it, and verify catalog search plus the nine workbench views.
- Run full-history and tarball secret/path/size scans and `git diff --check`.

### Task 6: Preserve remote history and publish

- Set the isolated clone's GitHub remote to `https://github.com/99mrliu/bioworkbench-dsh.git`.
- Create local `main` from the sanitized release commit and merge `origin/main` with `--allow-unrelated-histories`, preserving the remote initial LICENSE commit. Do not force-push.
- Push only `main`; verify remote SHA equals local SHA and README/image links render.
- Set the requested description/topics, create `v0.3.0`, upload the verified tgz and publish SHA256/install notes, then recheck the Release URL.

Stop and report if any audit, authentication, license or verification step fails; never claim publication without a successful remote comparison.

# External User Usability and Reproducibility Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Prove that a new user can install, configure and use BioWorkbench from GitHub, then remove documentation and portability blockers to reproducing the published cases and experiments.

**Architecture:** Audit from a fresh clone in `/tmp/bw-external-audit-20261220`, with separate fresh DSH profiles for the Release path and developer path. Never reuse existing plugins, built node_modules, profiles or personal paths. Use a loaned model credential only for model-dependent verification and disclose it as an external prerequisite.

**Tech Stack:** DeepSeek Harness, ToolUniverse MCP, Node.js/pnpm, uv/uvx, Puppeteer/Chrome, Python.

---

### Task 1: Public documentation and script audit

- Compare actual GitHub README/docs with the twelve required questions.
- Search scripts for placeholders, personal directories, fixed profiles and fixed model configuration.
- Record which static/Agent metrics are recomputable from public records.

### Task 2: Ordinary researcher path A

- Download `v0.3.0-hotfix.1` tgz and verify SHA256.
- Create fresh DSH profile from the default template; install only the Release package.
- Configure a model without copying the development profile; document any loaned credential.
- Initialize ToolUniverse with an isolated uv cache, connect through Workbench Settings.
- Verify workbench, search, dynamic loading, real calls and three representative cases.

### Task 3: Developer path B

- Clone GitHub into a separate directory, install dependencies using a fresh pnpm store, run `pnpm verify`, `pnpm pack`.
- Install the built tgz into another fresh profile and verify the workbench.

### Task 4: Fix blocking portability defects

- Replace literal `<DSH_HOME>` SDK paths in benchmark/probe scripts with package imports.
- Make EXP-01 scripts accept portable environment variables instead of personal profile/directory defaults.
- Make static benchmark output location configurable and skip modes whose semantic index is unavailable instead of mislabeling degraded results.
- Add automated regression checks where practical and run affected scripts.

### Task 5: Author the six requested guides

Create `docs/quickstart.md`, `docs/configuration.md`, `docs/user-guide.md`, `docs/examples.md`, `docs/reproduce-experiments.md`, and `docs/troubleshooting.md` from verified commands, then link them from both READMEs.

### Task 6: Verify, commit and push

- Run full `pnpm verify`, documentation link/path checks and benchmark/EXP-01 recomputation.
- Review changes for secrets and private paths.
- Commit locally and push normally to `main`; do not force-push or alter Release history.

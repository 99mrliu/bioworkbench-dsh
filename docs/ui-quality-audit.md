# BioWorkbench v0.2 UI Quality Audit

## Scope and method

Verified the frontend in the real DeepSeek Harness Desktop web server (`bioworkbench-test`, `127.0.0.1:3099`) with the real ToolUniverse SMCP backend (4.2.10). No host, adapter, registry, router, or runtime source was changed.

> Privacy update (2026-12-20): legacy full-window screenshots that included the host app's left workspace/conversation sidebar were removed from the current tree and from Git history. Screenshot helpers now capture only the right-hand BioWorkbench panel. Only sanitized right-panel crops are retained in the repository; the 65/67 full-window matrix counts below describe the historical verification run, not files still published here.

The browser driver is `scripts/ui-v2.mjs`. It opens the token URL, dismisses the preview dialog when present, opens BioWorkbench, enters the central workbench through the real sidebar action, performs real workflows, and captures the UI with headless Chrome. The latest machine-readable evidence is `artifacts/screenshots/v02/ui-v2-report.json`.

Final coverage:

- 9 views × 2 themes × 3 widths (360, 480, 1440 px) = **54 view/theme/width screenshots**.
- 11 additional workflow/detail/state screenshots = **65 screenshots in the final run**.
- 2 additional entry/sidebar probe screenshots = **67 current PNG files** in `artifacts/screenshots/v02/`.
- All 54 matrix layouts measured **zero horizontal overflow** (`shellScroll <= shellClient` and `contentScroll <= contentClient`).
- Main flows produced **0 console errors and 0 page errors**. One additional browser resource error is intentionally induced for the HTTP-500 error-state screenshot and is reported separately as `inducedConsoleErrors: 1`.

## Real workflows verified

The final report records all of the following as true:

| Workflow | Evidence |
| --- | --- |
| Natural-language `search2` discovery | `flow-dashboard-discovery-light-wide.png`; real intent/entity/candidate data |
| Agent-scoped tool registration | `flow-agent-load-outcome.png`; current live session, real load/skipped outcome |
| Research task creation from a template | `flow-studio-real-task.png`; persisted task and editable steps/tools |
| Plan inserted into the current Harness composer | `flow-studio-composer-draft.png`; success copy explicitly says it was not sent |
| Real tool execution | `PubMed_search_articles` with `EGFR lung cancer`, limit 5; final status `success` |
| Structured result rendering | `flow-playground-real-execution.png`; actual PMID/article table, duration and backend version |
| Execution added to a research task | Real task update; the execution step appears in Studio |
| Schema inspection | `capability-schema-drawer-light-wide.png`; real parameter definitions and return schema |
| Aggregate and expanded graph | `graph-wide-light.png` and `graph-proteomics-expanded-light-wide.png` |
| Empty, delayed loading, failure, and retry recovery | `state-capabilities-*.png`; retry restores actual tool records |

The successful PubMed execution also appears in Evidence with a recognized PMID and in the route → discover → load → call → result timeline. Database/tool output is labelled separately from model inference.

## Review rounds and changes

### Round 1 — host integration and first full matrix

The initial live probes caught two real rendering failures before the first matrix:

1. `serverVersion` is an object (`{name, version}`), not a string. It is now normalized everywhere it is displayed.
2. Dashboard domain summaries use `{id, count}` objects. The domain badge now receives `id`, rather than rendering the object.

After those fixes, the first complete run captured 44 screenshots with zero main-flow console errors. Visual and DOM review still found:

- The right-sidebar header compressed the session selector until it was almost unreadable.
- The graph used all 289 resources returned by the current `resources.json`, producing 309 nodes and an unreadable outer ring. This is a real data-count difference from the earlier 44-resource assumption.
- Narrow Capabilities placed twelve large domain cards before the primary search workflow.
- The first execution screenshot stayed at the form instead of scrolling to the actual result.
- Empty/loading/error screenshots were above the relevant state. The loading/error interception also initially targeted an inactive endpoint after the empty search.
- Load outcomes remained visible after navigating to unrelated views.

### Round 2 — graph, state evidence, and interaction review

Changes made:

- Aggregate graph capped at 24 high-count real resource nodes, plus an explicitly derived aggregate node. Aggregate edges are unions of the hidden resources’ real relations. Expansion increases the limit on demand; domain expansion still uses the backend’s maximum of 40 tool nodes.
- Search can reveal a resource hidden by aggregation.
- Sidebar/topbar wrapping and minimum session-control widths corrected; backend status yields space at compact widths.
- Narrow domain cards changed to two columns.
- Execution and state screenshots scroll to the relevant real element.
- Empty search is cleared before delayed/failing `/tools` requests, so loading/error evidence exercises the intended endpoint.
- Composer draft insertion and error-retry recovery were added to the automated interaction checks.

The second run captured 47 screenshots and confirmed successful discovery, loading, task creation, composer insertion, PubMed execution, task update, and retry recovery. Remaining visual findings were expanded-graph label collisions, excessive travel to search at 360 px, and stale operation notices.

### Round 3 — final polish and complete theme matrix

Changes made:

- Resource labels are shown together only for small expanded sets; larger sets reveal labels on hover/selection to prevent collisions.
- At container widths below 760 px, Capabilities now orders search/results before domains/resources. Domain and resource cards remain available below the primary workflow.
- Operation outcomes clear on view/session changes.
- Pagination is hidden during loading and transport failures.
- Session-scoped pin storage reloads correctly when the session changes rather than leaking the previous session’s pins.
- Catalog credential-only filtering no longer disables later server pages prematurely.
- Passive wheel handling avoids browser prevent-default warnings.
- The duplicated backend name in the top bar was removed.
- The final script added complementary 360-dark and 480-light captures, completing both themes at every tested width.

Final static checks:

```text
node --check src/client/index.js                  PASS
tsc -p tsconfig.json + copy-client.mjs            PASS
oxlint src/client/index.js scripts/ui-v2.mjs      0 warnings, 0 errors
npm test                                          56/56 passing
UI matrix                                         65 captures, 0 main errors, 0 overflow states
```

## Remaining limitations and honest coverage gaps

1. **Availability filtering depends on the API used.** Full backend availability labels are available on the ranked `search2` result set (up to 100 candidates). The plain `/tools` catalog response does not include those labels, so non-credential availability options are disabled during plain catalog browsing rather than inferred or faked. Credential filtering remains available from catalog metadata.
2. **Early trace stages are session-local.** Route/discovery/schema/load events are real UI events but remain in memory for the mounted workbench. The persisted backend execution log contains call/result records, not enough information to reconstruct earlier stages after reload; the UI says this explicitly.
3. **Evidence export format is structured JSON.** It contains the backend’s six named bundle files (`research-task.json`, manifest, JSONL, evidence, report, version) in one downloaded JSON object; it is not a ZIP archive.
4. **Graph layout is deliberately simple.** It is a zoomable radial capability topology, not a force-directed semantic clustering engine. Large expanded sets hide most labels until hover/selection to stay readable.
5. **Benchmark results were not newly generated.** The UI reads existing real static/deterministic results. It clearly marks the C approximation, approximate D entry-description bytes, unmeasured task completion, and the unrun four-mode real-model experiment.
6. **Not every result modality was exercised live.** The PubMed flow verifies real table output and the execution/result metadata. JSON tree/text/export and schema-driven form paths are implemented, but an image-returning tool and every advanced-JSON/combo CRUD interaction were not all manually exercised in the final browser run.
7. **Accessibility is implemented and visually checked, not certified.** Keyboard-selectable controls, visible focus, semantic status/alert roles, reduced motion, and container-based reflow are present. This was not a full screen-reader or formal WCAG audit.
8. **Test-profile data was created intentionally.** Repeated verification created real template-based research tasks and PubMed execution records in `bioworkbench-test`. No execution was simulated and no real user workspace was used.

These limitations are shown in the UI where relevant; none is silently replaced with hardcoded statistics, placeholder actions, or fabricated evidence.

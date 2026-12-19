# Benchmark 3.0 消融对照（500 任务）

任务 500（dev 350 / frozen 150；EN 250 / ZH 250 / mixed 0）

| 模式 | Recall@5 | Recall@10 | Precision@5 | MRR | nDCG | 零召回率 | 误推荐 | P50ms | P95ms |
|---|---|---|---|---|---|---|---|---|---|
| A-native-find_tools | 0.348 | 0.417 | 0.187 | 0.462 | 0.379 | 0.272 | 0.218 | 4 | 6 |
| B-v0.2 | 0.287 | 0.363 | 0.16 | 0.379 | 0.32 | 0.318 | 0.204 | 3 | 6 |
| C-metadata-bm25 | 0.417 | 0.519 | 0.232 | 0.555 | 0.465 | 0.134 | 0.298 | 8 | 16 |
| D-pure-vector | 0.396 | 0.465 | 0.209 | 0.526 | 0.435 | 0.164 | 0.222 | 5 | 8 |
| E-bm25-vector | 0.467 | 0.546 | 0.255 | 0.608 | 0.512 | 0.104 | 0.308 | 15 | 23 |
| F-hybrid-reranker | 0.404 | 0.517 | 0.224 | 0.508 | 0.445 | 0.12 | 0.318 | 15 | 24 |
| G-domain-aware | 0.404 | 0.517 | 0.224 | 0.508 | 0.445 | 0.12 | 0.318 | 16 | 24 |

## 冻结集（frozen）Recall@10
- A-native-find_tools: 0.483
- B-v0.2: 0.431
- C-metadata-bm25: 0.583
- D-pure-vector: 0.541
- E-bm25-vector: 0.599
- F-hybrid-reranker: 0.584
- G-domain-aware: 0.584

## 中英分组 Recall@10
- A-native-find_tools: EN 0.552 / ZH 0.282 / mixed -
- B-v0.2: EN 0.474 / ZH 0.253 / mixed -
- C-metadata-bm25: EN 0.553 / ZH 0.485 / mixed -
- D-pure-vector: EN 0.51 / ZH 0.421 / mixed -
- E-bm25-vector: EN 0.579 / ZH 0.514 / mixed -
- F-hybrid-reranker: EN 0.543 / ZH 0.491 / mixed -
- G-domain-aware: EN 0.543 / ZH 0.491 / mixed -
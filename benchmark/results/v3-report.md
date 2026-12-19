# Benchmark 3.0 消融对照（500 任务）

任务 500（dev 350 / frozen 150；EN 250 / ZH 250 / mixed 0）

| 模式 | Recall@5 | Recall@10 | Precision@5 | MRR | nDCG | 零召回率 | 误推荐 | P50ms | P95ms |
|---|---|---|---|---|---|---|---|---|---|
| A-native-find_tools | 0.348 | 0.417 | 0.187 | 0.462 | 0.379 | 0.272 | 0.218 | 4 | 6 |
| B-v0.2 | 0.287 | 0.363 | 0.16 | 0.379 | 0.32 | 0.318 | 0.204 | 4 | 12 |
| C-metadata-bm25 | 0.417 | 0.519 | 0.232 | 0.555 | 0.465 | 0.134 | 0.298 | 9 | 17 |
| D-pure-vector | 0.327 | 0.391 | 0.17 | 0.448 | 0.368 | 0.27 | 0.18 | 6 | 9 |
| E-bm25-vector | 0.43 | 0.526 | 0.232 | 0.574 | 0.482 | 0.11 | 0.266 | 17 | 26 |
| F-hybrid-reranker | 0.348 | 0.468 | 0.192 | 0.435 | 0.383 | 0.162 | 0.3 | 17 | 25 |
| G-domain-aware | 0.348 | 0.468 | 0.192 | 0.435 | 0.383 | 0.162 | 0.3 | 17 | 26 |

## 冻结集（frozen）Recall@10
- A-native-find_tools: 0.483
- B-v0.2: 0.431
- C-metadata-bm25: 0.583
- D-pure-vector: 0.454
- E-bm25-vector: 0.598
- F-hybrid-reranker: 0.516
- G-domain-aware: 0.516

## 中英分组 Recall@10
- A-native-find_tools: EN 0.552 / ZH 0.282 / mixed -
- B-v0.2: EN 0.474 / ZH 0.253 / mixed -
- C-metadata-bm25: EN 0.553 / ZH 0.485 / mixed -
- D-pure-vector: EN 0.538 / ZH 0.243 / mixed -
- E-bm25-vector: EN 0.599 / ZH 0.452 / mixed -
- F-hybrid-reranker: EN 0.483 / ZH 0.453 / mixed -
- G-domain-aware: EN 0.483 / ZH 0.453 / mixed -
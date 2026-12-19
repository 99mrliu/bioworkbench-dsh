# Benchmark 2.0 检索对照

任务数：120（开发集/保留集分层）

| 引擎 | Recall@5 | Recall@10 | Precision@5 | MRR | nDCG | 领域准确 | 意图准确 | 不适用进TopK | 延迟ms |
|---|---|---|---|---|---|---|---|---|---|
| v0.1-keyword | 0.378 | 0.458 | 0.258 | 0.433 | 0.389 | 0.708 | 0.233 | 0.233 | 1.367 |
| v0.2-hybrid | 0.454 | 0.538 | 0.287 | 0.434 | 0.424 | 0 | 0.233 | 0.208 | 4.133 |
| tooluniverse-find_tools | 0.426 | 0.513 | 0.262 | 0.474 | 0.43 | 0 | 0.233 | 0.242 | 9.375 |

## 分集（holdout）

- v0.1-keyword: holdout recall@10 = 0.447
- v0.2-hybrid: holdout recall@10 = 0.454
- tooluniverse-find_tools: holdout recall@10 = 0.427
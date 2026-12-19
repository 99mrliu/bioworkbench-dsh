# v0.3 根因分析报告

> 接管 v0.2.1，基线标签 v0.2.1-baseline，开发分支 v0.3-dev。先查根因再改代码。

## 复现确认（真实引擎调用）
| 查询 | v0.2 候选数 | 说明 |
|---|---|---|
| 查找文献 | **0** | 纯中文零召回 |
| 找论文 | **0** | 同上 |
| 文献检索 | **0** | 同上 |
| 搜索 PubMed | 5 | 含英文 PubMed 才命中 |
| protein structure of human TP53 | 5 | 英文正常 |

## 根因
1. **中文分词缺失**：`tokenize` 用 `[^a-z0-9_\u4e00-\u9fff]+` 切分，中文整句成一个长 token（"查找文献"），无法匹配任何英文工具名/描述。
2. **无中英概念映射**：文献/论文 → literature/paper/PubMed 这类跨语同义不存在；语义向量召回缺失。
3. **实体边界**：EGFR vs eGFR 仅靠小写 contains，未做标识符/实体边界识别。
4. **检索实现不统一**：UI 的 search2 用 SearchEngineV2，Agent 的 find_tools 已接 v2，但领域路由 routeTask 又是另一套关键词，存在多套逻辑。
5. **显示名 = 原始英文描述首句**：长、重复、难懂；中文界面大量英文。
6. **图谱**：聚合后节点小、标签重叠。
7. **Benchmark Lab 安装后无数据**：`benchmark/results` 不在 package.json `files` 白名单 → 不随 tgz 交付。

## 对应修复方案
- 中文：CN→EN 概念词典 + 中文分词 + 同义扩展（统一 Discovery Engine）。
- 语义：本地多语言 Embedding（multilingual-e5-small 优先测，BGE-M3 对比）向量召回 + RRF 融合 + 重排；可降级。
- 实体：标识符边界识别（基因符号/UniProt/PMID/GSE），EGFR≠eGFR。
- 统一检索：所有 UI/Agent 入口同一 Discovery Engine；领域为软加权非硬过滤。
- 元数据：全量工具中英显示名+摘要+关键词（规则 + 批量 LLM + 人工校验，增量断点续跑），不改原始 ID/Schema。
- 交付：benchmark 结果纳入制品 files；图谱聚合修复；九页走查。

# BioWorkbench v0.3.0 进度日志

> 恢复入口：本文件 + PLAN-v0.3.md + docs/root-cause-v03.md。分支 v0.3-dev，基线 v0.2.1-baseline。

## 2026-12-19 03:26 — Phase 0 接管与根因

### 已完成
- 基线标签 v0.2.1-baseline，开发分支 v0.3-dev。
- 根因报告 docs/root-cause-v03.md（实测中文零召回复现 + 9 项根因）。
- 计划 PLAN-v0.3.md。

### 实测根因（真实引擎）
- 查找文献/找论文/文献检索 → **0 候选**（中文整句成单 token + 无中英概念映射 + 无语义召回）。
- 搜索 PubMed → 5（含英文才命中）；英文正常。
- Benchmark Lab 安装后无数据：benchmark/results 不在 package.json files 白名单。

---

## 2026-12-19 04:06 — Phase 2 检索引擎主体落地

### 已完成（主代理）
- `src/registry/discovery-engine.ts`：统一 Discovery Engine。
  - 中文分词：`data/cn-concepts.json` 词典最长匹配 + CJK bigram 兜底 + 英文/标识符 token。
  - 实体边界：UniProt P04637 / PMID / GSE / ChEMBL / PDB / HGNC / 基因符号；EGFR≠eGFR。
  - 三通道：A 关键词 BM25（name4/cat2/desc1 字段加权）+ B 领域软路由 + C 语义（可降级）。
  - RRF 融合（k=60，权重 keyword 1.0 / domain 0.8 / semantic 1.0）。
  - 重排：意图（已知结构库 boost/预测惩罚/神经影像惩罚）、物种、实体、可用性、gated。
  - 每候选带 channels/reasons/risks/confidence；debug 带各通道计数与 degraded 标志。
- `data/cn-concepts.json`：~150 条中英生物医学概念词典（en 同义词 + domains）。
- 入口统一：`src/host/index.ts` 的 `find_tools` 与 `src/host/workbench.ts` 的 `search2` 均走 Discovery Engine。
- `test/discovery-engine.test.mjs`：中文文献/基因/蛋白结构/单细胞路由、标识符保留、EGFR 边界、降级、解释、不相关查询低置信。
- `benchmark/run-v3.mjs`：500 任务七模式消融（A 原生 find_tools / B v0.2 / C 元数据+BM25 / D 纯向量 / E BM25+向量 / F 混合+重排 / G 领域感知）。指标 Recall@5/10、Precision@5、MRR、nDCG、零召回率、误推荐、P50/P95，dev/frozen + 中英 mixed 分组。

### 进行中
- 七模式消融实跑（后台，含真实 MCP 的 A 模式）。修复了 runMode 返回 `mode` 未定义的 bug（参数名是 `name`）。
- 子代理：元数据治理管线（a75dde426f61d5e6a，进行中，scripts/metadata-rules.mjs）。

### 下一步
1. 分析消融结果：F/G 相对 B(v0.2) 的 frozen Recall@10 提升、零召回率、误推荐是否恶化；不达标则迭代检索。
2. 元数据管线产物接入 catalog（中文显示名/摘要/关键词），前端本地化渲染。
3. 图谱节点/标签修复 + 前端九页走查。
4. Phase 3 Agent 渐进加载与 Schema Token 预算；Phase 6 ≥30 真实 Agent E2E。
5. Phase 7 工程可靠性 + 干净安装；acceptance-v0.3.json（12 Gate）。

### 阻塞
- Embedding 模型体积与内存（本机内存有限）：先用 multilingual-e5-small q8（Xenova，3179×384 索引已建 data/embeddings/）；不可行则降级关键词+领域，如实记录。

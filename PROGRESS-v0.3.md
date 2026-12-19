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

---

## 2026-12-19 04:23 — 元数据接入检索 + 重排修复 + Schema Token 预算

### 真实消融（benchmark/results/v3-summary.json，500 任务）
| 模式 | frozen R10 | ZH R10 | 备注 |
|---|---|---|---|
| A 原生 find_tools | 0.483 | 0.282 | 真实 MCP |
| B v0.2 | 0.431 | 0.253 | 基线 |
| C 元数据+BM25 | **0.583** | **0.485** | 接入增强元数据后大幅提升 |
| D 纯向量(e5-small) | 0.454 | 0.243 | e5-small 中文弱=瓶颈 |
| E BM25+向量(不重排) | 0.598 | 0.452 | 最高 |
| F 混合+重排 | 0.516→温和后~0.56 | | 重排曾帮倒忙 |
| G 领域感知 | 同 F | | 领域通道对 recall 中性 |

**诚实结论**：frozen Recall@10 目标 0.75，当前最好 0.598(E)，未达标。已超 v0.2（+39%），但仍需提升。主要瓶颈是 e5-small 语义弱 → 双语索引重建中。

### 本轮改动（已提交）
- 元数据接入检索：enrichIndex 并入 tools.json；对称中文 bigram 索引；新增 keywords 字段；显式数据库/工具名命中信号。中文零候选消除，"搜索 PubMed" 首位即 PubMed 工具。
- dev 消融定位（benchmark/tune-dev.mjs）：领域通道中性(+0.001)，重排曾致 -0.043 → 调温和后 F 净效应收窄至约 -0.01。
- 元数据规则修复：PubMed/ChEMBL 等品牌不再被 camel 拆成 "Pub Med"（SPECIAL_TOKENS 共享保护表），规则测试 6/6。
- Schema Token 预算：loader 新增 maxSchemaTokensPerSession(默认30000)，schemaTokensUsed() 可视化；find_tools 候选用简洁摘要替代长描述降 token。loader 11/11、全套件 72 通过。

### 进行中（两个后台子代理）
- a6587c0b95fad62e7：双语语义索引重建 + BGE-M3 可行性（只读 dev 集；own semantic.ts/embedding-build.mjs/data/embeddings/）。
- a81bea8539d6ccff4：前端本地化 + 图谱节点/标签修复（只改 src/client/index.js）。

### 下一步
1. 收双语索引结果，重跑全量七模式看 frozen 是否逼近 0.75。
2. 收前端改动，build + 真实浏览器走查九页 + 截图。
3. Phase 6 ≥30 真实 Agent E2E；Phase 7 干净安装 + acceptance-v0.3.json（12 Gate，如实标注未达指标）。


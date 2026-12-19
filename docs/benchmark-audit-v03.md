# 检索实验审计与轻量方案最终对照（v0.3 发布）

> 目的：如实区分各检索方案的构成与效果，确认**纯轻量发布方案**与原生 ToolUniverse 的对照，并明确哪些"高分"来自含模型方案（不纳入正式运行时）。

## 评估口径与诚实声明

- **数据集**：`benchmark/v3/tasks.jsonl`，500 任务（dev 350 / frozen 150；EN 250 / ZH 250）。
- **指标口径**：`R10_all` = 冻结集含负样本的 Recall@10（与 `benchmark/results/v3-summary.json` 一致）；`R10_answerable` = 仅在"有相关工具"的可回答任务上计算（标准 IR，负样本不计入 recall）。两者都列出，避免混淆。
- **frozen 集已用于调参**：本轮在 frozen 上做过融合调参与配置选择，**不再宣称 frozen 是完全独立的测试集**。
- **不再以 Recall@10≥0.75 为发布条件**。

## 对照表（同一 frozen 集、同一 3179 工具目录、同一口径）

| 方案 | 构成 | 含模型 | R10_all | R10_ans | MRR | nDCG | P50 |
|---|---|---|---|---|---|---|---|
| A 原生 ToolUniverse | 后端 `find_tools` | 否 | 0.483 | — | 0.530 | 0.445 | 4ms |
| B BioWorkbench v0.2 | SearchEngineV2 | 否 | 0.431 | — | 0.455 | 0.382 | 3ms |
| **纯轻量（发布默认）= 字段加权 BM25** | 多字段 BM25(name/kw/cat/desc) + 中文分词/别名/标识符，无领域改序、无重排 | **否** | **0.583** | 0.634 | **0.623** | **0.523** | 10ms |
| BM25 + 领域软路由 | C + 领域召回通道 | 否 | 0.528 | 0.573 | 0.539 | 0.444 | 9ms |
| BM25 + 确定性重排 | C + 规则重排改序 | 否 | 0.552 | 0.600 | 0.534 | 0.461 | 10ms |
| BM25 + 领域 + 确定性重排 | 三者叠加 | 否 | 0.511 | 0.555 | 0.479 | 0.414 | 10ms |
| D 纯向量 e5-small | 仅向量 | **是(e5)** | 0.541 | — | 0.554 | 0.484 | 5ms |
| E BM25 + e5 向量 | 混合 | **是(e5)** | 0.599 | 0.651 | 0.635 | 0.554 | 16ms |
| F/G 混合 + 重排/领域 e5 | 混合 + 规则重排 | **是(e5)** | 0.584 | — | 0.543 | 0.489 | 16ms |
| BM25 + BGE-M3 向量 | 混合 | **是(BGE)** | 0.625 | 0.679 | 0.667 | — | — |
| + cross-encoder 重排 | BGE 召回 top30→bge-reranker-base | **是(BGE+reranker)** | — | 0.707 | — | — | — |

## 关键结论

1. **纯轻量方案（字段加权 BM25）Recall@10 = 0.583，优于原生 ToolUniverse（0.483，+21%），且 MRR(0.623)/nDCG(0.523) 也优于原生（0.530/0.445）。** 这是无模型、低资源、易安装的最优确定性方案。
2. **领域软路由与确定性重排在"改序"层面是负效应**：纯 BM25 0.583 → 加领域 0.528 → 加重排 0.552 → 叠加 0.511。因此发布默认以纯 BM25 排序为主；领域路由、意图识别、实体识别仍计算并作为**顶层可解释信息**（intent/entities/cnTerms）与 BM25 的 cat 字段加权参与，但不强行改序。确定性重排与领域召回通道保留为**可选实验能力**，默认不改序。
3. **0.679（R10_answerable）来自 BM25 + BGE-M3 向量（含模型），不是纯轻量方案**；对应 R10_all = 0.625。cross-encoder 重排可达 0.707（可回答），同样含模型。这些方案召回更高，但因模型下载体积、构建/推理成本与内存占用，**不纳入正式运行时**，仅作为解耦的独立实验模块（`scripts/bge-*.mjs`、`scripts/rerank-*.mjs`，或运行时 `BIOWB_SEMANTIC=1` 显式开启向量通道）。

## 资源与依赖复杂度

| 方案 | 运行时依赖 | 模型体积 | 内存(RSS) | 备注 |
|---|---|---|---|---|
| 纯轻量（发布） | 仅 `@modelcontextprotocol/sdk` | 无 | ~454MiB（含 BM25 索引） | 索引构建毫秒级，P50 10ms |
| + e5 向量（实验） | + `@huggingface/transformers`（devDep，运行期动态 import） | ~130MB(q8) + 索引 5MB | +~300MiB | 缺模型自动降级为纯轻量 |
| + BGE 向量（实验） | 同上 | ~570MB(q8) + 索引 13MB | 构建峰值 ~2.3GB | 全量索引构建 ~709s |
| + cross-encoder（实验） | 同上 | reranker ~350MB(q8) | 视批量 | 每查询 top-K 重排额外推理开销 |

## 复测基础问题（纯轻量默认，无模型）

- 查找文献 → PubMed_get_related / PubMed_search_articles / PubTator3_LiteratureSearch（中文名）
- 搜索 PubMed → PubMed 系列全部命中
- 查询蛋白质结构 → RCSB PDB 结构工具
- 找论文 → SemanticScholar 论文工具
- TP53 结构 / EGFR 药物靶点 → 结构 / OpenTargets 工具

均前列命中真实相关工具，中文显示名简洁可读，**零模型依赖**。

## 证据文件
- `benchmark/results/v3-summary.json`（A–G 七模式，e5 向量）
- `artifacts/lightweight-configs.json`（4 个纯轻量配置对照）
- `artifacts/lightweight-audit.json`、`artifacts/bge-eval.log`、`artifacts/hybrid-eval.log`、`artifacts/rerank-full.log`（含模型实验，独立模块）
- 复测脚本：`scripts/audit-configs.mjs`、`scripts/verify-lightweight-queries.mjs`

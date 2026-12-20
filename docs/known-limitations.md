# 已知限制（v0.3.0）

## 架构：Agent 侧与 UI 侧检索分层
- **Agent 侧英文优先**：经 SKILL 引导，模型把任何语言科研需求归一化为英文科研查询再调 `find_tools`；返回仅含原始 ID + 英文摘要，不含中文字段。见 [architecture-agent-ui-split.md](architecture-agent-ui-split.md)。
- **中文检索服务 UI 人类用户**：工作台中文跨语言检索（中文分词/别名/查询归一化；可选多语言 Embedding 默认关闭），无独立中文目录。
- **中文名/简介仅 UI 展示层元数据**，不污染原始工具定义、不进 Agent 上下文。原始 ID/英文描述/Schema/执行接口始终为权威数据源，不做全量中文化改造。
- **Benchmark 重心**：Agent 英文发现 + 30 真实 E2E 为核心；中文 UI 检索为独立产品可用性测试。

## 检索质量（轻量发布，诚实指标）
- **发布默认 = 纯轻量字段加权 BM25**（多字段 name/kw/cat/desc + 中文分词/别名/标识符）。frozen Recall@10 = **0.583（R10_all）/ 0.634（可回答）**，优于原生 ToolUniverse（0.483，+21%）与 v0.2（0.431）；MRR 0.623、nDCG 0.523，均优于原生（0.530/0.445）。**无模型依赖**，P50 10ms，RSS ~454MiB。
- **不再以 Recall@10≥0.75 为发布条件**。frozen 集本轮曾用于融合调参与配置选择，**不宣称仍是完全独立测试集**。
- **领域软路由与确定性重排在"改序"层面为负效应**（纯BM25 0.583 → 加领域 0.528 → 加重排 0.552 → 叠加 0.511），故默认不改序；领域/意图/实体仍计算并作为顶层可解释信息与 BM25 cat 字段加权参与，确定性重排与领域召回通道保留为**可选实验能力**。
- 基础中文科研任务（查找文献/搜索PubMed/查询蛋白质结构等）零召回已消除、前列命中真实工具。
- 数据集语言分组标记为 en/zh（各 250）；中英文等价对存在但未单独打 `mixed` 标签（langCounts.mixed=0）。
- 完整对照见 [benchmark-audit-v03.md](benchmark-audit-v03.md)。

## 向量检索与模型重排 = 解耦的独立实验模块（默认不启用）
- 默认运行时**不加载、不依赖**任何本地 Embedding/Cross-encoder 模型或大型向量数据库。`@huggingface/transformers` 仅开发期依赖，运行期动态 import，缺模型自动降级为纯轻量。向量通道仅在显式设置 `BIOWB_SEMANTIC=1` 时启用（需自行准备索引与该包）。
- **含模型方案的实测更高召回（不纳入正式版）**：BM25+e5 = 0.599（R10_all）；BM25+BGE-M3 = 0.625（R10_all）/ **0.679（可回答）**；BGE + cross-encoder 重排 = 0.707（可回答）。**0.679 是含 BGE 模型的混合方案，不是纯轻量。** 因模型体积（e5 ~130MB / BGE ~570MB / reranker ~350MB）与构建/推理成本不纳入正式运行时，实验脚本保留于 scripts/（bge-*.mjs、rerank-*.mjs）。
- cross-encoder 正确实现需用 `AutoTokenizer`+`AutoModelForSequenceClassification` 取 raw logit（`text-classification` pipeline 对单标签模型打分恒为 1、不可用）；实测有效（强相关 logit 7.34 / 无关 -10.18）。

## 模式兼容
- 仅在 **Standard/native 模式**完整验证。PTC 模式下原生工具名不可直接调用（仅 run_code），动态注入的原生工具在 PTC 下行为未验证，**不宣称支持**。
- 真实模型 E2E 的模型与推理等级以各实验 environment.json 为准；其他模型/提供商未逐一验证（机制与模型无关，但工具调用意愿依模型而异）。

## 后端
- 主后端为**本地 stdio MCP**（`uvx tooluniverse`）。远程 `https://mcp.aiscientist.tools` 需 OAuth 浏览器登录，未接入（需用户授权）。
- 首次运行 uvx 装包约 586MB（网络慢时耗时较长）；17 个可选依赖组未装（ML/可视化/单细胞等），相关工具运行时会失败——目录以 `available`/`gated` 标记区分。
- 目录基于本地 ToolUniverse 源码快照（3179），与运行后端 v4.2.10（2914）对齐：2818 可用、361 仅源码、96 仅后端（超长名缩短变体）。仅源码工具在后端执行会失败。

## 分类与元数据
- 领域分类为规则映射，非人工金标准；长尾来源覆盖有限。
- 增强元数据由"确定性规则 + 批量 LLM + 人工校验"生成，320 个分层 QC 抽查已完成机器校验；`species:['unknown']` 等表示证据不足而非断言不支持。QC 的人工逐条证据复核尚未全部标记完成（见 artifacts/metadata-qc.md），不宣称逐条无误。
- 原始工具 ID、Schema、后端执行逻辑不因本地化改变；未知字段显式标记。

## 动态加载与会话隔离
- UI 手动加载与 Agent 自动加载自 v0.2 起统一为**真实 agent 作用域**（`ctx.agents.get(sessionId)`），无跨会话泄漏；两会话隔离实测通过。
- 加载受**数量预算（默认 40/会话）+ Schema Token 预算（默认 30000/会话）**双约束，超限拒绝；幂等、可卸载、会话销毁自动清理。
- 工具名超过 64 字符或含非法字符时重写为 `tu_` 前缀名（保留原始名映射用于执行）。

## Benchmark
- v3 消融为**静态检索**实验（recall/precision/MRR/nDCG/延迟），不推断真实任务完成率；真实 Agent 端到端任务单独执行并记录（benchmark/e2e-tasks.json + artifacts/e2e-v3/）。
- 字节/Token 为序列化近似或会话日志实测，标注区分；未测量的项保持"未测量"，不填演示数据。

## 公开发布与数据许可
- 公开历史省略长原始第三方科研响应，仅保留派生结果、调用元数据和存储片段 SHA256；需要完整原文复核时必须重新执行公开查询，详见 [release-security.md](release-security.md)。
- 历史质量报告中的“原文直接匹配”属于脱敏前审计，不能在移除的响应上重放；公开版复核结构化结果和哈希链。
- ToolUniverse 目录为 Apache-2.0 衍生数据，固定修订与修改说明见 `NOTICE`、`THIRD_PARTY_NOTICES.md` 和 `data/catalog-manifest.json`。UniProt（CC BY 4.0）、ChEMBL（CC BY-SA 3.0）及其他提供方条款仍需遵守。
- 数据库关联、计算互作和通路映射不自动构成实验验证的因果机制；外部记录须结合来源与不确定性解释。

## 其他
- 深色主题经宿主主题令牌/currentColor 自适应。
- 活动日志内存环形缓冲（500 条）+ 持久化 execution-log.jsonl；证据包可导出。
- npm 保持 private:true，采用 GitHub 与 tgz/link 分发；公开历史见 GitHub 仓库。

# Changelog

## v0.4 — Scientific Validation Edition (2026-12-19)

基于冻结的 v0.3.0 轻量插件完成真实科学验证；插件版本与检索算法均未改变，未根据本轮结果调参，也未引入新的 Embedding、Reranker 或向量数据库。

### 60×2 真实 Agent A/B 与重复实验
- DeepSeek 主模型配额耗尽后，A/B 两组统一改用 `stepfun/step-5` High。120 个首轮独立会话均核对原始问题、主模型 High 请求、完成状态和最终回答。
- 主动工具调用率两组均 100%；相关工具选择率原生 96.7%、BioWorkbench 100%；专用工具至少一次正常返回率原生 86.7%、BioWorkbench 96.7%。
- 六领域独立科研评审后，最终任务完成率两组均 56/60（93.3%）：本轮没有回答完成率优势。通路组原生 9/10、BioWorkbench 8/10，失败和附加科学错误均保留。
- 总工具调用 868→742，输出 Token 151035→100404，总 Token（含缓存口径）41420452→17526882；输入 Token 3233961→3891246，耗时中位数 28.5→33.5 秒，未宣称全面上下文优势。
- 六领域各一题的第二轮共 12 个独立会话，11/12 保持成功；B 组 v4-pw-01 将 Reactome 原始 46 条误写为 54 条，记为部分正确。
- 产物：artifacts/v4-step5/{results.jsonl,results.csv,summary.json,REPORT.md} 与 retry/{results.jsonl,results.csv,summary.json,REPEAT.md}。

### 三个真实科研案例与数据质量
- TP53：24 条记录、39 次调用，12 成功 7 失败，质量 partial；涵盖 HGNC/Ensembl/NCBI/UniProt/InterPro/RCSB/Reactome/PubMed。
- EGFR/NSCLC：15 条记录、42 次调用，8 成功 6 失败，质量 partial；数据库关联不写成实验因果。
- 人肺单细胞：17 条记录、31 次调用，11 成功 6 失败，质量 pass；严格得到 3 个合格且不重复的人肺 scRNA-seq 数据集。
- 每案均交付 case.json、records.csv、report.md、evidence.json、execution-trace.json/.csv、quality.json；Schema、完整性、去重、跨库一致性、来源、第二来源和不确定性检查见 docs/data-quality-v04.md。

### 审计与复跑可靠性
- 分析器强制唯一 session/path、原始问题绑定、主模型 High、首个 turn 并要求 completed 和 Token 同源核对；缺失 Token 为 null，并输出 knownCount/partialSum 与勾稽差异。
- 案例驱动器按 callId 唯一匹配结果，结构化错误 fail-closed，参数/结果/错误递归脱敏；三案例补充完整 Token coverage。
- 新增 scripts/analyze-step5-v4.mjs、scripts/case-session.mjs、scripts/run-cases-v4.mjs 及 17 项审计测试；完整 `pnpm verify` 通过，93/93 测试成功，lint 0 错误（2 个既有警告）。

### 安装与展示
- 全新 bw-v4-final profile 安装正式 v0.3.0 tgz（93 包）并启动；九视图、真实目录统计和 Benchmark Lab 验收通过，零横向溢出、零控制台/页面错误。
- docs/demo-v04.md 提供从自然语言问题、发现、动态加载、多数据库执行到结构化结果和证据导出的完整参赛演示；artifacts/v4-final/acceptance.json 记录正式安装验收。

## v0.3.0 — Intelligent Discovery Edition (2026-12-19)

针对 v0.2 实测缺陷做检索引擎重构、元数据治理与产品体验修复。分支 v0.3-dev，基线 v0.2.1-baseline。

### 统一混合检索引擎（Discovery Engine）
- 所有 UI 与 Agent 检索入口（find_tools / search2 / 旧 search）统一走同一核心，消除多实现分叉。
- 关键词：多字段 BM25（名称4/关键词3/类目2/描述1）+ 中文词典最长匹配 + CJK bigram 兜底 + 标识符边界（EGFR≠eGFR；UniProt/PMID/GSE/ChEMBL/PDB/HGNC 保留）。
- 语义：本地 transformers.js multilingual-e5-small(q8)，可降级；**索引用中英双语增强文本重建**，dev 纯向量 Recall@10 overall 0.421→0.502、中文 0.264→0.455。BGE-M3 有 q8 ONNX(569.7MB) 但需 CLS pooling，本机网速下暂不切换（结论见 artifacts/embedding-eval-v2.md）。
- 领域软路由（结合关键词分数、有区分度、非硬过滤）+ RRF 融合(k=60) + 温和重排（意图/实体/物种/可用性/显式库名命中）。修复重排曾帮倒忙的问题。
- 每个候选带 channels/reasons/risks/confidence；debug 含各通道计数与降级标志。

### 全量元数据治理
- data/metadata/tools.json：3179 工具的可追溯增强元数据（中英名/中英摘要/双语关键词/别名/来源/子领域/意图/实体类型/物种/可用性/上游版本/生成来源/不确定项）。
- 可复用管线 scripts/metadata-{rules,dictionaries,llm,qc,validate}.mjs：确定性规则 + 批量 LLM + 人工校验，支持增量/断点续跑/重试；320 个分层 QC 抽查。修复 PubMed/ChEMBL 等品牌被 camel 拆分的缺陷。

### Agent 渐进加载与成本
- 数量预算之外新增 **Schema Token 预算**（默认 30000，可配），schemaTokensUsed() 可视化；新增单测，loader 11/11。
- find_tools 候选用简洁英文摘要替代冗长描述，降低候选 token；SKILL 强化"优先使用 + 必须真执行 + 多步再发现"。

### 产品体验
- 前端本地化：工具主标题用中文名/英文名（不再把英文描述首句当名称），摘要按语言显示，原始 ID 次级可复制；目录/详情/实验台/图谱全面接入。
- 图谱：节点放大、标签按缩放/选中显隐防重叠、支持中文名搜索定位与加入会话。
- Benchmark Lab：真实展示 v3 七模式消融（Recall/MRR/nDCG/零召回/误推荐/延迟、中英分组、失败案例下钻、原始报告），修复安装后读不到结果的问题。

### Benchmark 3.0（真实，500 任务，dev/frozen 分层）
- frozen Recall@10：A 原生 0.483 / B v0.2 0.431 / C 元数据+BM25 0.583 / D 纯向量 0.541 / E 混合 0.599 / F 混合+重排 0.584 / G 领域感知 0.584。
- 中文 Recall@10：B 0.253 → E 0.514（翻倍以上）；零召回率 E 0.104（v0.2 为 0.318）。
- **诚实说明**：frozen Recall@10 目标 0.75 未达（最好 0.599），但相对 v0.2 提升约 39% 且超过原生检索；差距主因是 e5-small 跨语言语义上限，建议下一步升级 BGE-M3/e5-base。
- 74 项自动化测试全过（typecheck+lint+build+test）。

## v0.2.0 — Research Edition (2026-12-19)

从可用 Demo 升级为产品级生物医学科研工作台。分支 v0.2-dev，基线 v0.1.0-baseline。

### 核心缺陷修复
- **会话隔离**：UI 手动加载与 Agent 自动加载统一经 `ctx.agents.get(sessionId)` → agent 级作用域注册，消除跨会话泄漏；真实两会话测试通过（无泄漏/越权 409/卸载隔离/disposed 清理）。
- **可用性状态模型**：catalogued/backendMatched/verified/requiresCredentials/requiresDependencies/unavailable/unknown 独立字段 + 名称映射（截断/缩写）。
- **真实 Token 测量**：多帧 zstd 解码会话日志，实测动态注入 +2.5KB、缓存命中 91%、85.9K 主要来自宿主基础上下文（非本插件）。

### 智能检索引擎 2.0
- 字段加权 BM25 + 意图识别（12 类）+ 物种约束 + 实体同义词 + 可用性过滤 + 可解释原因/风险。
- Benchmark 抓到并修复引擎截断缺陷；120 任务对照 v0.2 recall@10=0.538 最优。
- Agent 入口 find_tools 接入新引擎。

### 目录治理
- 长尾分类覆盖 84.2%→88.7%；289 真实数据源目录；catalog-manifest 版本管理 + 可恢复快照；160 抽样语义 QC（98.1%）。

### 产品级前端（九视图工作台）
- Dashboard 科研工作台 / Capabilities 能力生态 / Graph 能力图谱 / Toolbox 会话工具箱 / Playground 工具实验台 / Studio 研究任务 / Evidence 证据与活动 / Benchmark Lab / Settings。
- 中央 main 面板 + 右侧栏标签；统一设计系统；响应式（360/480/960+）；中英文；深浅主题。
- 67 张真实截图；两轮审查—修复—重截图；主代理独立复核通过（零溢出/零控制台错误）。

### 工作台增强
- Tool Playground：Schema→表单 + 真实执行 + 结构化结果 + 导出/加入任务。
- Research Studio：8 真实任务模板 + 任务 CRUD 持久化 + 能力组合 + 计划提交 Harness composer。
- 证据持久化（execution-log.jsonl）+ 执行链路时间轴 + 证据浏览器 + Evidence Bundle 导出。

### Benchmark 2.0 与案例
- 120 任务数据集（真实工具ID/dev-holdout 分层）；三引擎检索对照；真实模型对照实验框架 + 实测。
- 四个多步骤科研案例全部真实执行成功。

### 兼容性
- PTC 源码兼容（run_code 防护 + 模式中立文案；实机验收待做）；远程 MCP 传输 + 401 authRequired 降级（契约可测，未登录验证）。

### 测试
- 56 项自动化测试（单元/集成/异常/工作台行为/检索/远程契约）；typecheck/lint(0)/build 全绿。

### 已知限制
见 docs/known-limitations.md 与 docs/ptc-remote-compat.md；意图识别准确率待改进。

## v0.1.0 (2026-12-18)

首个可安装、可运行、可演示版本。

### 新增
- **Host 插件**：5 个入口工具（bioworkbench_status/domains/find_tools/load_tools/unload_tools）、HTTP API、入口 Skill `bioworkbench`、系统提示词段、生命周期管理。
- **ToolUniverse 适配层**：本地 stdio MCP（uvx tooluniverse，Compact Mode），连接/健康/能力探测/Schema 规范化/代理执行/超时取消。
- **工具注册表**：3179 工具目录，12 领域多标签分类（84.2% 覆盖），关键词搜索，后端 v4.2.10 可用性对齐（2818 可用）。
- **渐进式发现与动态加载**：任务路由→候选检索→agent 级动态原生工具注入→代理执行；会话隔离、预算、幂等、卸载、活动日志。
- **Web 操作台**：概览/领域浏览/Agent 工具箱/执行活动/设置五功能区，中英文、深浅主题自适应。
- **Benchmark**：24 任务四模式比较（静态上下文 + 确定性路由 + 真实 MCP find_tools）。
- **测试**：34 项单元/集成/异常矩阵测试；无头 Chrome UI 测试；真实模型 E2E。

### 修复
- ToolUniverse 参数 Schema 规范化：property 级 `required:true`（布尔）提升为顶层 `required[]` 数组，修复模型函数调用 API 拒绝非法 Schema 的问题（真实模型 E2E 发现）。

### 验证
- 真实模型（DeepSeek-V4.1-Flash）全链路：find_tools→load_tools→动态注入工具按名调用→真实 TP53 结果（Cellular tumor antigen p53）+ 来源标注。
- 7 领域真实 ToolUniverse 执行成功。
- 初始上下文相对全量暴露缩减 99.84%。

### 已知限制
见 docs/known-limitations.md（仅 Standard/native 模式验证；远程 OAuth 后端未接入；503 工具未分类）。
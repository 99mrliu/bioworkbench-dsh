# 已知限制（v0.3.0）

## 架构：Agent 侧与 UI 侧检索分层
- **Agent 侧英文优先**：经 SKILL 引导，模型把任何语言科研需求归一化为英文科研查询再调 `find_tools`；返回仅含原始 ID + 英文摘要，不含中文字段。见 [architecture-agent-ui-split.md](architecture-agent-ui-split.md)。
- **中文检索服务 UI 人类用户**：工作台中文跨语言检索（多语言 Embedding + 查询归一化 + 中文别名），无独立中文目录。
- **中文名/简介仅 UI 展示层元数据**，不污染原始工具定义、不进 Agent 上下文。原始 ID/英文描述/Schema/执行接口始终为权威数据源，不做全量中文化改造。
- **Benchmark 重心**：Agent 英文发现 + 30 真实 E2E 为核心；中文 UI 检索为独立产品可用性测试。

## 检索质量（诚实指标）
- **frozen Recall@10 目标 0.75 未达**：最优混合模式 E=0.599、完整领域感知 G=0.584；v0.2 基线 0.431、原生 A=0.483。相对 v0.2 提升约 39% 且超过原生检索，但未达 0.75。主因是 e5-small 跨语言语义上限 + 同族近重复工具在 top-10 内竞争。详见 docs/failure-analysis-v03.md。
- 误推荐率（unsuitableInTopK）E=0.308，较 v0.2（0.204）略升——更广召回带来少量误推荐，需后续抑制。
- 零召回率按"含困难负样本/不支持任务"的整体口径 E=0.104（v0.2 为 0.318，显著下降）；对目录明确支持的常见中文科研任务（文献/基因/结构/单细胞等）零召回已消除。
- 数据集语言分组标记为 en/zh（各 250）；中英文等价对存在但未单独打 `mixed` 标签（langCounts.mixed=0），混合语查询覆盖以等价对形式体现。

## 语义检索为可选增强
- `@huggingface/transformers` 仅作**开发期依赖**（避免受管 pnpm 把 onnxruntime-node 原生构建脚本当作错误而阻断干净安装）。运行期动态 import：可解析到该包则启用本地 multilingual-e5-small(q8) 向量召回，否则自动降级为关键词+领域（此时召回约为 C 模式水平，frozen≈0.58）。需要语义时在目标 profile 另行 `pnpm add @huggingface/transformers`。
- **BGE-M3 已实测（scripts/bge-probe.mjs / bge-eval.mjs）**：经 hf-mirror 下载加载（直连 huggingface.co 被墙），3179×1024 索引构建约 709s（比 e5 慢 ~3×，峰值 RSS ~2.3GB）。frozen 可回答 Recall@10：E(BM25+BGE)=0.679（e5 E=0.651），中文分组 0.604（e5=0.514）。跨语言同义对余弦 0.90–0.93。**更优但本轮未转正**，默认仍 e5-small（更轻、构建更快）；Provider 已泛化支持 CLS/无前缀/1024 维（向后兼容），作为可选升级路径保留。

## 模式兼容
- 仅在 **Standard/native 模式**完整验证。PTC 模式下原生工具名不可直接调用（仅 run_code），动态注入的原生工具在 PTC 下行为未验证，**不宣称支持**。
- 真实模型 E2E 使用当前桌面配置的默认模型；其他模型/提供商未逐一验证（机制与模型无关，但工具调用意愿依模型而异）。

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

## 其他
- 深色主题经宿主主题令牌/currentColor 自适应。
- 活动日志内存环形缓冲（500 条）+ 持久化 execution-log.jsonl；证据包可导出。
- 未发布 npm（private:true），仅本地 tgz/link 分发。Git 仅本地提交，未 push。

# Changelog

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
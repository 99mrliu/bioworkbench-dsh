# BioWorkbench v0.2.0 进度日志

> 恢复入口：本文件 + PLAN-v0.2.md + TARGET-v0.2.md。分支 v0.2-dev。

## 2026-12-18 23:44 — Phase A 基线

### 已完成
- 接管 v0.1.0 项目 ~/PycharmProjects/bioworkbench-dsh。
- 基线标签 `v0.1.0-baseline`（commit 834efd8）；开发分支 `v0.2-dev`。
- 复跑 v0.1 `pnpm verify`：34/34 通过，退出码 0。
- 复跑真实案例：7/7 领域真实执行成功（后端 ToolUniverse v4.2.10）。
- 落盘 TARGET-v0.2.md / PLAN-v0.2.md / PROGRESS-v0.2.md。
- 注意：工作区存在用户自建 `docs/architecture-decisions_副本.md`，不动它。

### 进行中
- 子代理 A：会话→Agent 解析机制（会话隔离修复前提）。
- 子代理 B：真实会话日志/Token 记录 + 更宽 UI Client Slot。

### 待核实已知问题（逐项审计，见 docs/audit-v01.md）
1 3179 条目 / 2 12 领域 / 3 覆盖 84.2% 503 未分类 / 4 目录与后端版本差异 / 5 后端 v4.2.10 / 6 2818 对齐 / 7 361 仅源码 / 8 96 仅后端（疑缩短名）/ 9 17 可选依赖未装 / 10 213 需密钥 / 11 UI 与 Agent 加载隔离语义不一致 / 12 Activity 仅内存 / 13 确定性关键词检索 / 14 PTC 未验证 / 15 Benchmark 近似值 / 16 真实模型四模式对照未完成 / 17 前端基础非产品级。

### 下一步
1. 等子代理报告，修复会话隔离（B1 最高优先级）。
2. 长尾分类分析（C2）。
3. 可用性状态模型（B2）。

## 2026-12-19 00:22 — 核心模块大批落地

### Phase B（核心缺陷，全部真实验证）
- **B1 会话隔离 ✅（Gate 2）**：UI 加载改经 `ctx.agents.get(sessionId)` 解析该会话唯一 live agent → agent.ctx.tools.register，不再全局注册。真实两会话测试：A 加载 B 无泄漏、越权 409、卸载隔离、agent/disposed 清理。证据 artifacts/isolation-report.json（isolationPass=true）。Fork/子 Agent 加入父 preset 而非父 scope（已记录）。
- **B2 可用性状态模型 ✅**：src/registry/availability.ts 独立字段（catalogued/backendMatched/verified/requiresCredentials/requiresDependencies/unavailable/unknown）+ 名称映射。发现 96 个后端独有工具为**缩写命名**（非截断），系源码 v1.6.4 vs 后端 v4.2.10 版本差异。
- **B3 真实 Token 测量 ✅**：scripts/measure-tokens.mjs 多帧 zstd 解码真实会话日志。E2E 会话实测：初始 39 工具/39KB → load 后 40 工具/41.6KB（+2.5KB 动态注入直接证据）；totalTokens 85935、缓存读 78208（91%）。证明 85.9K 主要来自宿主基础上下文而非本插件。

### Phase C/D（目录与检索）
- C2 分类覆盖 84.2%→**88.7%**（359 未分类，明确长尾桶，未强行归通用）。
- C3 数据源目录：289 真实数据库、412 类别键、覆盖 2031 工具（计数真实计算，子代理）。
- C4 版本管理：catalog-manifest.json（Schema哈希/规则版本/后端版本/变更diff/名称映射/可恢复快照 prev）。
- **D1 智能检索引擎 ✅（Gate 4 核心）**：src/registry/search-v2.ts 字段加权 BM25 + 意图识别（结构检索vs预测等12类）+ 物种约束 + 实体同义词 + 可用性过滤 + 可解释原因/风险。**Benchmark 抓到并修复真实缺陷**（引擎仅索引前 200 工具→recall 0.053；修复后 recall@10=0.538 最优）。
- D4 Agent 入口 find_tools 已接入 v2 引擎；真实模型 E2E（v2）通过。

### Phase G（案例与 Benchmark）
- 数据集 benchmark/tasks-v2.jsonl：**120 任务**（12 领域均衡、72EN/48CN、84dev/36holdout 分层、真实工具ID、0 未知名，validate 通过）。
- Benchmark 2.0 三引擎对照（v0.1/原生find_tools/v0.2）：v0.2 recall@10=0.538 / precision@5=0.287 最优，不适用率最低。证据 benchmark/results/v2-*。
- 四个多步骤科研案例全部 "done"（真实执行+证据包 artifacts/research-cases/）。

### 进行中
- 前端全面重构（子代理，9 视图 + main 中央面板 + 响应式 + 深浅主题 + ≥20 截图 + 两轮审查）。
- 真实模型对照实验 model-compare.mjs 运行中（4 代表任务，真实 token 测量）。

### 测试
- 53/53 通过（含工作台行为/异常矩阵/检索）；typecheck/lint(0)/build 全绿。

### 阻塞与限制
- 意图识别准确率仅 0.233（规则覆盖不足），列入 v0.2 后续改进；不影响召回。
- Benchmark domainAccuracy 仅对路由引擎（v0.1）计算，v0.2/find_tools 未路由故为 0（测量口径已注明）。
- A 全量超上下文仅静态测量；B/C 需各自原生 MCP/on-demand profile，对照实验 runnable 但部分组未跑（将在 acceptance 标注）。

### 阻塞
- （暂无）
## 最终结论（2026-12-19 01:16）— COMPLETE

13/13 Gate 全部 PASS（见 acceptance-v0.2.json）。最终 `pnpm verify` 退出码 0（56/56）。
- 前端九视图工作台完成并经主代理独立复核（真实统计/全视图/零溢出/零错误），67 截图，两轮审查。
- 最终 v0.2.0 tgz 在全新 profile bw-final 真实安装、启动零报错、后端连接、真实模型 E2E 完整链路。
- 全部本地 Git 提交（release commit 43bae86），未 push。运行中测试服务保留 bw-e2e/bw-final 供验收；不污染用户日常 desktop。
- 诚实保留的限制：PTC 实机验收待做、远程 OAuth 未登录验证、意图识别准确率待改进、模型对照仅部分组实跑、最终 E2E 蛋白名软断言截图时序。

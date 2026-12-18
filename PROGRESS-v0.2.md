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

### 阻塞
- （暂无）
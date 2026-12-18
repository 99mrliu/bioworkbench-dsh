# BioWorkbench 架构决策记录（ADR）

> 非关键技术选择自行决策并记录依据。每条：背景 / 备选 / 决定 / 证据 / 后果。

## ADR-001：ToolUniverse 后端接入方式

- 背景：L1 Adapter 需至少一种真实、经验证的 ToolUniverse 执行路径。Target 允许官方远程 MCP / 本地 MCP / 本地 SDK 三种后端。
- 备选：
  1. 官方远程 HTTP MCP（https://aiscientist.tools/mcp）
  2. 本地 stdio MCP（`uvx tooluniverse`，Compact Mode）
  3. 本地 Python SDK 直接调用
- 决定：v0.1 以**本地 stdio MCP（uvx tooluniverse）**为主后端；Adapter 层与后端解耦，预留 remote/SDK 扩展点。
- 证据：
  - ToolUniverse/server.json：官方包 registryType=pypi，identifier=tooluniverse，runtimeHint=uvx，transport=stdio，入口 `tooluniverse-smcp-stdio --compact-mode`；所有 API Key isRequired=false。
  - https://aiscientist.tools/mcp 为 SPA 介绍页，POST initialize 返回 HTTP 405（curl 实测 2026-12-18）。
  - aiscientist.tools/setup.md：官方推荐 `uvx tooluniverse`（stdio），未提供公共远程 HTTP 端点；CLI 有 remote/connect 子命令（能力待核实）。
  - 本机 uv 0.6.12 / uvx 已装。
- 后果：无需密钥即可跑基础数据库查询；首次运行 uvx 装包到隔离缓存；不污染系统 python。远程后端若后续核实存在可作为可选配置。SDK 直调作为 Catalog 批量导入的备选（避免 2700 次 MCP 往返）。

## ADR-002：动态工具注册机制（待定，依赖 A2/A8 实验）

- 背景：Gate 5 要求在真实 Harness 模式下实现当前 Agent 的原生动态工具注入；若不可靠则 Gate 5 不得 PASS。
- 状态：等待 DSH 运行时调研（子代理）与最小实验 A8。
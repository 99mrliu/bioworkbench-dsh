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
- 后果：无需密钥即可跑基础数据库查询；首次运行 uvx 装包到隔离缓存（约 586MB）；不污染系统 python。
- 补充（子代理核实）：真实远程端点为 `https://mcp.aiscientist.tools`（OAuth 浏览器登录，hosted 省略文件/代码执行工具，密钥服务端存储），证据 ToolUniverse/plugins/tooluniverse/skills/tooluniverse-connect/SKILL.md。v0.1 不依赖 OAuth 远程；如需远程后端须用户授权登录，记为可选/BLOCKED。
- Catalog 批量导入决定：直接读本地源码 TU/data/*.json（经 default_config 映射），已验证 3179 唯一工具/745 类/0 重复（scripts/snapshot_catalog.py），避免 2700+ 次 MCP 往返；运行时单工具定义/执行仍走 MCP get_tool_info/execute_tool。

## ADR-002：动态工具注册与会话隔离机制（机制已验证，插件流程待 A8 实证）

- 背景：Gate 5 要求当前 Agent 的原生动态工具注入；不可靠则 Gate 5 不得 PASS。
- 核实来源：子代理读取 app.asar 内 rc.4 真实运行时（注意 ~/.dsh/profiles/node_modules 是旧版 rc.6，不可作 rc.4 依据）；主代理复核 bioos-dsh/lib/*.js 真实工作代码。
- 已验证机制（rc.4）：
  - `ctx.tools.register(tool)` 返回精确 disposer；tool={name,description,parameters(JSON Schema),output:{schema,render(args,value)=>ContentBlock[]},execute(args,exec),timeoutMs?,isConcurrencySafe?}（bioos-dsh/lib/agent.js:31-55,74-189,242-243 实证）。
  - 每个模型步骤 `preStep` 调 `ToolStep.capture(tools.getAll(agent))` 快照工具列表（ASAR:dsh-agent-loop/lib/index.js:712-717）→ **会话中注册的工具进入下一步请求，在途步骤冻结**。
  - 每个 Agent 铸造 scope（createScope），`agent.ctx.tools.register` 为 agent 级（遮蔽全局）；插件 ctx 为全局。会话隔离 = per-agent + exec.agent.session.id。
  - 重复同名注册抛错（非幂等）→ 必须自行去重守卫；registry 变更发 `tools/change`。
  - 清理：返回 disposer 或 ctx.effect；`tools.restrict({allow,deny})` 仅 scope 级。
  - PTC 模式仅 run_code 可直接调用，原生名→UNKNOWN_TOOL；v0.1  targeting Standard/native（dsh-tool-registry-native）。
- 决定：
  - 入口工具（bioworkbench_domains/find_tools/load_tools/unload_tools/status）在 apply 时全局注册（少量、常驻）。
  - 动态工具：load_tools.execute 内取 exec.agent → `agent.ctx.tools.register(dynamicTool)` 注册到当前 agent scope；dynamicTool.execute 经 MCP execute_tool 代理到 ToolUniverse。
  - 以 exec.agent.session.id 键控跟踪已加载工具/disposer，做预算、幂等、卸载、清理。
  - 工具名映射：ToolUniverse 96 个超长名有 shortened↔original 映射，注册名需符合 DSH 约束并保留原始 ID 追溯。
- 待实证（A8）：插件流程"取 live agent → agent.ctx.tools.register → 下一步可见 → 真实调用"。bioos 仅全局注册，未演示此流程；必须独立实验证明，否则 Gate 5 不 PASS。

## ADR-003：工程工具链与类型策略

- 背景：Gate 1 要求 TS 类型检查/ lint / build 通过；rc.4 的 @deepseek-ai/dsh* 类型在 app.asar 内，npm 未必发布对应版本。
- 决定：TypeScript 编写 src/，tsc 编译为 lib/（ESM，与 bioos-dsh 产物形态一致）；node --test 做单元/集成测试；oxlint 做 lint。
- 宿主接口类型：提供本地 `src/host/dsh-host.d.ts` 环境声明，仅声明经源码核实的宿主 API 子集（ctx.tools/connection/skills/systemPrompt/effect/get、exec 上下文、defineTool 形状），自有代码严格类型检查。真实接口正确性由 A7/A8 实际加载实验兜底。
- 依赖：@modelcontextprotocol/sdk 作为独立第三方依赖（dependencies）；@deepseek-ai/dsh* 若需共享实例按 peer+dev 声明（参考官方 publish 文档）。
- 后果：避免依赖未发布的 rc.4 npm 类型；类型声明与实证实验双重保障。
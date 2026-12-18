# BioWorkbench 架构

## 分层

```
L6 Web UI (src/client/index.js)
   右侧边栏操作台：概览/领域浏览/工具箱/活动/设置
   ↕ HTTP /api/bioworkbench/*（loopback + 自定义头 + origin 校验）
L5 Cordis Plugin (src/host/index.ts)
   入口工具 + HTTP 路由 + Skill + systemPrompt + 生命周期(ctx.effect)
L4 Progressive Discovery (src/router/discovery.ts + src/runtime/loader.ts)
   任务路由 → 候选检索 → 动态 agent 级注册 → 代理执行 → 活动日志
L3 Domain Packs (data/domain-rules.json + data/catalog-index.json)
   12 领域多标签分类（来源类别 substring + 关键词规则）
L2 Registry (src/registry/catalog.ts)
   目录加载/关键词搜索/领域统计/可用性
L1 Adapter (src/adapter/tooluniverse.ts + schema.ts)
   MCP stdio 连接/健康/Schema 规范化/execute_tool 代理
L0 ToolUniverse Backend
   uvx tooluniverse（Compact Mode，5 入口工具，2914 工具 v4.2.10）
```

## 数据流

### 目录构建（构建期）
`scripts/snapshot_catalog.py` 读 ToolUniverse 源码 `TU/data/*.json`（经 `default_config` 映射）→ 3179 唯一工具快照。
`scripts/sync-backend.mjs` 连后端取真实工具清单 → 对齐可用性（2818 可用）。
`scripts/build_index.py` 应用 `domain-rules.json` 多标签分类 → `data/catalog-index.json`（轻量索引）+ `data/catalog-schemas.json`（完整 Schema 缓存）。

### 运行时渐进加载
1. 插件 apply 全局注册 5 入口工具 + systemPrompt 段 + Skill。初始上下文仅领域概览 + 入口工具描述。
2. Agent 调 `bioworkbench_find_tools(task)` → `routeTask` 关键词匹配领域 → `Catalog.search` 领域内检索排序 → 无匹配全局回退 → 返回候选。
3. Agent 调 `bioworkbench_load_tools(tools)` → 取 `exec.agent` → 逐工具 `resolveSchema`（后端 get_tool_info 优先，离线回退 bundled）→ `normalizeParameters` 规范化 → `agent.ctx.tools.register` 注册 agent 级代理工具 → 跟踪 disposer（会话键控、预算、幂等）。
4. 下一步模型请求 `ToolStep.capture(tools.getAll(agent))` 包含新工具 → Agent 按原生名调用 → 代理 `execute` → `adapter.executeTool` → ToolUniverse → 结果（>40k 字符截断）+ 活动记录。
5. `bioworkbench_unload_tools` / 插件卸载 → disposer 释放。

## 关键决策（详见 architecture-decisions.md）

- **ADR-001** 后端：本地 stdio MCP（免认证已验证）；远程 `https://mcp.aiscientist.tools` 需 OAuth，v0.1 不接入。
- **ADR-002** 动态注册：`agent.ctx.tools.register` agent 级隔离；每模型步骤快照工具列表，注册进入下一步；非幂等需自守卫。真实模型 E2E 证实。
- **ADR-003** 工具链：TypeScript host（tsc→lib ESM）+ 纯 JS client（DSH __ModuleLoader__ 经典脚本）；宿主接口本地环境声明（rc.4 类型在 asar 内）。
- **ADR-004** 配置：经 HTTP API + 内存 settings 管理（后端/候选数/预算/日志），不依赖 schemastery 行 Config。
- **Schema 规范化**：ToolUniverse property 级 `required:true` → 顶层 `required[]`（模型函数调用 API 要求合法 JSON Schema）。

## 安全

- HTTP 路由：loopback host + `x-bioworkbench:1` 头 + sec-fetch-site/origin 校验；请求体 ≤8KB；结果分页/截断。
- 不硬编码密钥；Key 经后端环境配置；远程工具返回视为不可信数据（不作为系统指令）。
- 不修改 DSH 官方运行时/上游 ToolUniverse/其他项目；独立 profile 测试。

## 验证状态

- 34 项单元/集成/异常测试；typecheck/build/lint 全绿。
- 真实模型 E2E（DeepSeek-V4.1-Flash）全链路通过；7 领域真实执行；UI 五功能区截图；24 任务 benchmark。
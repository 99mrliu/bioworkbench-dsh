# Changelog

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
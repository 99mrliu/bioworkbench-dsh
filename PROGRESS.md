# BioWorkbench 进度日志

> 跨上下文恢复入口：先读本文件 + PLAN.md + TARGET.md。
> 时间均为本机时间（Asia/Shanghai 附近，UTC+8）。

## 2026-12-18 17:28 — Phase A 启动

### 已完成
- 读取用户 Target 全文，落盘 TARGET.md（任务契约，9 Gate 验收）。
- 上一轮已核实本地 DSH 环境：Desktop v0.3.0-rc.4、DSH_HOME=~/.dsh、内置 CLI/node/pnpm、bioos-dsh 参考插件。
- 创建独立项目 ~/PycharmProjects/bioworkbench-dsh，git init（main）。目录此前不存在，无覆盖风险。
- 确认 ToolUniverse 本地仓库 clean @ 285ae4deb。
- 确认 MCP SDK 1.30.0 可复用：~/.dsh/profiles/node_modules/@modelcontextprotocol/sdk。
- 确认 DSH 运行时包源码可读：~/.dsh/profiles/node_modules/@deepseek-ai/*（含 dsh-agent、dsh-agent-loop、dsh-agent-tool-presentation、dsh-client-ui-sidebar、dsh-client-modules 等）。
- 磁盘余量 71G，无资源风险。
- 落盘 PLAN.md（Phase A–H 分解）。

### 当前工作
- 子代理 1（Explore）：ToolUniverse 源码调研（Compact Mode/目录/启动/搜索语义）——后台运行中。
- 子代理 2（Explore）：DSH 运行时接口调研（动态工具注册/Scope/Client UI/bioos-dsh 架构）——后台运行中。
- 主代理：准备 ToolUniverse 官方远程 MCP 连通性实验（A3）。

### 关键技术发现
- DSH 插件分发 = npm 组合包：package.json 声明 dsh.bundle.patch → cordis.patch.yml；engines.dsh 声明宿主版本范围；`dsh plugin --profile <name> add` 安装；配置分层 bundles→profile patch→home patch→--patch，后层按行覆盖、config 整体替换。
- bioos-dsh 的 engines.dsh 为 `0.2.2-rc.5 || >=0.3.0-rc.1 <0.3.1`，覆盖本机 0.3.0-rc.4，可作版本范围参考。
- 插件三形态：函数 apply(ctx)/对象/Service 类；inject 声明依赖服务；ctx.effect 注册可逆副作用，卸载自动清理。
- ToolUniverse 官方分发 = 本地 stdio MCP：`uvx tooluniverse`（v1.6.4，PyPI 包 tooluniverse，入口 tooluniverse-smcp-stdio）。Compact Mode 默认只暴露 5 个入口工具：list_tools / grep_tools / get_tool_info / execute_tool / find_tools；2700+ 工具全部经 execute_tool 可达。证据：ToolUniverse/server.json、aiscientist.tools/setup.md。
- https://aiscientist.tools/mcp 是 SPA 介绍页，POST 返回 405；setup.md 未提供公共远程 HTTP MCP 端点。→ 官方远程 MCP 路径暂不可用，已验证路径为本地 stdio（uvx）。CLI `tu` 有 remote/connect/connections 子命令，待查是否提供远程能力。
- 所有 ToolUniverse API Key 均可选（isRequired:false）；基础数据库查询无需 Key。code executor 默认禁用（安全）。ML/cheminformatics 需 extras。
- 本机 uv 0.6.12 / uvx 已装（/opt/homebrew/bin）；tooluniverse 未装于系统 python；uv 缓存存在。
- MCP SDK 1.30.0 可复用（~/.dsh/profiles/node_modules/@modelcontextprotocol/sdk），含 StdioClientTransport / StreamableHTTPClientTransport。

### 失败与解决
- （暂无）

### 测试证据
- （Phase A 实验证据将落盘 artifacts/）

### 下一步
1. 等两个子代理报告，主代理抽查关键源码核实。
2. A3：用 MCP SDK 写探针脚本连接 https://aiscientist.tools/mcp（initialize + tools/list）。
3. A4–A6：目录快照、单工具定义、真实查询执行。
4. A7–A8：独立 profile 最小插件 + 动态注册可见性实验（Gate 5 生死线）。
5. A9：架构决策文档；Phase A 收尾 commit。

### 阻塞
- （暂无；真实模型实验若缺 API Key 将按 Target 记录原因并继续其他实验）
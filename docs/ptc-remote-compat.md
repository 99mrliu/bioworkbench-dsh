# PTC 与远程 MCP 兼容性（v0.2）

> 来源：对 DSH rc.4（app.asar）与 ToolUniverse 源码的静态审查。未做 PTC 实机运行、未做 OAuth 登录。

## PTC 模式（源码兼容，实机验收待做）

rc.4 源码证据（dsh-tool-registry-ptc/src/index.ts、ptc.ts、ts-types.ts）：
- PTC 根仅 `run_code` 可被模型直接调用；其他注册工具成为程序内**类型化 SDK 绑定**，经 `tools.<name>(args)` 在 run_code 中调用。
- 动态注册（`agent.ctx.tools.register`）的代理工具会进入下一步的 SDK 绑定，并经同一 ToolExecutionPipeline 执行（exec.agent 保留）。
- 步骤 N 加载的工具不进当前步骤，出现于步骤 N+1（与 native 的"下一步"语义一致）。
- 无同步 native+PTC 混合根；不同 scope 可选不同根。

**结论：BioWorkbench 的代理工具在 PTC 下可经 run_code 调用，无需单独降级执行路径。** 已做的小修正：
- `registeredNameFor` 对 `run_code` 保留名改为 `tu_run_code`（避免 UNKNOWN_TOOL 冲突）。
- `bioworkbench_load_tools` 描述改为模式中立（native 按名直调 / PTC 经 tools SDK）。

**状态标注：源码兼容；实机 PTC 验收（load→下一步 SDK 出现→tools.name 调用→隔离→保留名）列入后续测试，未宣称已实机验证。**

## 远程 ToolUniverse MCP（契约可测，未登录验证）

- 端点 `https://mcp.aiscientist.tools`（Streamable HTTP；legacy onrender）。Python 客户端会对裸 URL 追加 `/mcp`。
- 认证：`claude mcp login tooluniverse` 走宿主浏览器 OAuth（非 `tu connect`）；`tu remote setup/login` 是计算后端/中继，**不是** hosted-MCP OAuth。
- 远程省略**文件读写与代码执行**类工具（python_code_executor、download_file 等）；以 authenticated tools/list 为权威。

已实现（适配层）：
- 鉴别后端配置 `kind: 'stdio'|'remote'` + `serverUrl`；远程用 `StreamableHTTPClientTransport`。
- 401/未授权 → 状态 `authRequired`（提示用户在宿主完成 OAuth，不擅自发起登录）。
- 远程连接后目录以远端为准（不回退 bundled schema 冒充当远端工具）。

未实现（需用户授权，明确标注）：OAuthClientProvider 完整流程（PKCE/state/token 存储于 keychain）。**远程后端状态 = 契约可测，未经实机登录验证。**

## 玻尔科学空间移植
- 插件为标准 DSH bundle（cordis.patch.yml + host + client），无 Harness 源码改动，便于打包/移植。
- 区分：DSH 实机验证（已做）/ 兼容接口适配准备（bundle 结构）/ 玻尔平台实际部署（未做，需其运行环境）。不擅自提交参赛作品或上传代码。
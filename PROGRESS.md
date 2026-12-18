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

### 里程碑（2026-12-18 17:50）
- Phase A 调研完成：两子代理报告 + 主代理核实。ADR-001/002/003 落盘。
- Phase B/D 核心代码完成：src/adapter（MCP stdio）、src/registry（Catalog 搜索）、src/router（领域路由+发现）、src/runtime（ToolLoader 动态注册+ActivityLog）、src/host（入口工具+HTTP API+skill+systemPrompt）。
- Phase C：data/catalog-index.json（3179 工具/12 领域/84.2% 覆盖/503 未分类/213 gated）+ catalog-schemas.json + domain-rules.json；artifacts/catalog-report.md。
- Phase E：src/client/index.js 五功能区操作台（概览/领域浏览/工具箱/活动/设置），中英文+主题自适应。
- Gate 1：typecheck/build/lint(0 警告)/20 测试全过。
- Gate 2/A7 实证：独立 profile bioworkbench-test（web 模板+link 安装）真实启动 http://127.0.0.1:3099，HTTP API /overview 返回真实目录数据，Harness 无启动报错。
- 动态注册机制（ADR-002）经 rc.4 源码 + bioos-dsh 实证 + 9 项 loader 单元测试（agent 级注册/幂等/预算/隔离/卸载/代理执行/离线 schema 回退/清理）。

### 决定性里程碑（2026-12-18 18:04）
- **Gate 5 真实模型全链路 PASS**：DeepSeek-V4.1-Flash 经 DSH Web 自主完成 bioworkbench_find_tools→bioworkbench_load_tools→动态 agent 级注入的 UniProt_get_entry_by_accession 被按名调用→真实返回 "Cellular tumor antigen p53 (P53_HUMAN, TP53, Homo sapiens)" 并标注 UniProtKB 来源。1 轮 5 步/4 秒/缓存命中 92%。证据 artifacts/e2e-report.json（completed/usedFindTools/usedLoadTools/usedUniProtTool/hasProteinName 全 true）+ e2e-conversation.txt + e2e-02-result.png。
- **关键 bug 修复**：ToolUniverse 参数 schema 用 property 级 `required:true`（非法 JSON Schema），模型 API 拒绝。新增 src/adapter/schema.ts normalizeParameters 提升为顶层 required 数组（ADR-002 补充）。首次 E2E 暴露此问题，修复后通过。
- **Gate 3 PASS**：stdio 真实连接 ToolUniverse SMCP v4.2.10；6 领域真实执行成功（proteomics/literature/transcriptomics/genomics/pathways/disease），证据 artifacts/cases/。drug_target 图像工具超时，待换文本工具补 7/7。
- **Gate 6 PASS**：无头 Chrome UI 测试五功能区全过，8 张真实截图 artifacts/screenshots/，0 控制台错误。
- **Gate 8 核心 PASS**：benchmark 24 任务，D 召回 100%/领域命中 95.8%，B 真实 MCP find_tools 95.8%；初始上下文 D=5669B vs A 全量=3.5MB（缩减 99.84%）。证据 benchmark/results/。
- 后端目录对齐：源码 3179/后端 2914/匹配 2818/可用标记。
- 测试 24 项全过；typecheck/build/lint(0 警告) 全绿。

### 下一步（Phase F 异常矩阵 + Phase H 收尾）
1. 补 drug_target 文本工具案例（7/7）。
2. Phase F 异常矩阵自动化测试：网络失败/MCP 不可用/无匹配/参数非法/上游错误/重复注册/会话隔离/禁用卸载/重启恢复。
3. Phase H：独立代码审查+修复；README/架构文档/已知限制/THIRD_PARTY_NOTICES/CHANGELOG/Release Notes；pnpm pack 生成 tgz；独立 profile 真实安装/卸载验证；acceptance.json（9 Gate）；最终 pnpm verify。
4. 最终交付报告（COMPLETE/PARTIAL/BLOCKED）。

## 最终结论（2026-12-18 18:15）— COMPLETE

9/9 核心 Gate 全部 PASS（见 acceptance.json）。
- Phase F：异常矩阵 10 项测试全过；7/7 领域真实执行（drug_target 换 ChEMBL_get_molecule 修复）。
- Phase H：独立代码审查 0 P0 / 3 P1 全修复（commit d855acd）并复验无回归；最终 E2E（修复版）全链路通过；UI 复验全过；tgz 重打包；独立 profile 安装/运行/卸载验证；README/架构/限制/第三方/CHANGELOG/Release Notes 齐全。
- 最终 pnpm verify 退出码 0（34 测试全过）。
- 交付物：bioworkbench-dsh-0.1.0.tgz、8 截图、7 案例、24 任务 benchmark、acceptance.json、完整文档；全部本地 Git 提交（未 push）。
- 已知限制见 docs/known-limitations.md（PTC 未验证/远程 OAuth 未接入/503 未分类/UI 与 Agent 加载隔离语义差异）。

### 已核实的目录事实（主代理独立解析，2026-12-18）
- scripts/snapshot_catalog.py 直接读 TU/data/*.json（经 default_config.default_tool_files 映射）：**3179 唯一工具，745 类，0 重复，213 需 required_api_keys，0 缺失文件**。
- 证据：artifacts/catalog-snapshot.json、artifacts/catalog-stats.json、artifacts/category-list.txt。
- Top 类别：fda_drug_label:157 boltz_api:72 opentarget:60 rcsb_pdb:39 software_bioinformatics:37 ChEMBL:29 agents:23 clinical_calculators:22 ensembl:22 pubchem:21 …
- 类别≈数据库/来源名，非生物医学领域 → 需"来源类别→12 领域"多标签映射（Phase C）。TU/data/packages/ 已有 genomics/single_cell/structural_biology 等软件分组可借鉴。
- Compact Mode 5 入口工具定义：TU/data/compact_mode_tools.json；find_tools 默认 BM25 关键词检索（Tool_Finder_Keyword），支持 categories 过滤。
- 真实远程 MCP 端点 = https://mcp.aiscientist.tools（OAuth 浏览器登录，hosted 省略文件/代码执行工具）；非 aiscientist.tools/mcp。v0.1 用本地 stdio 免认证路径；远程需 OAuth（无用户授权则记为 BLOCKED 可选后端）。
- 基础安装约 586MB（faiss-cpu/mcp/fastmcp/pandas/pdfplumber），装入 uv 隔离缓存；REST 默认超时 30s；返回 >100k 字符截断。

### 阻塞
- ToolUniverse uvx 装包网络极慢（~10MB/min，基础包约 586MB），多次超时；已后台续跑（缓存 502M+）。阻塞 A3/A5/A6 真实执行与 Gate 3。不阻塞代码/UI/机制测试。
- 真实模型 E2E（Gate 5 完整链路）需配置测试 profile 的 llm provider；凭据已确认存在（~/.dsh/.credentials.yaml: DEEPSEEK/BOER/STEPFUN_API_KEY）。
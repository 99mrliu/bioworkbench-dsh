# BioWorkbench v0.1.0 实施计划

> 任务契约见 `TARGET.md`（用户原始 Target 全文）。本文件是可执行阶段分解。
> 状态跟踪见 `PROGRESS.md`。架构决策记录见 `docs/architecture-decisions.md`。
> 约束：只本地 commit 不 push；不改 bioos-dsh / ToolUniverse 上游 / DSH 官方运行时；独立 profile 测试；不硬编码密钥；重 IO 前查磁盘内存。

## 环境基线（已核实 2026-12-18）

- DSH Desktop v0.3.0-rc.4，`/Applications/DeepSeek Harness.app`，bundle id `com.deepseek.dsh`
- DSH_HOME `~/.dsh`；profiles: desktop / headless / web；内置 node 24.22.3、pnpm 11.28.5
- 内置 CLI：`/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`
- 运行时包源码可读：`~/.dsh/profiles/node_modules/@deepseek-ai/*`
- MCP SDK 1.30.0：`~/.dsh/profiles/node_modules/@modelcontextprotocol/sdk`
- 参考插件：`~/PycharmProjects/bioos-dsh`（host + web client + sidebar + skills + locale 完整 bundle）
- ToolUniverse 本地源码：`~/ToolUniverse`（clean @ 285ae4deb）
- 本项目：`~/PycharmProjects/bioworkbench-dsh`（独立 git 仓库，main 分支）

## Phase A：源码调研与可行性验证

| # | 子任务 | 验证方式 | 状态 |
|---|--------|----------|------|
| A1 | ToolUniverse 源码调研（Compact Mode、目录格式、启动方式、搜索语义） | 子代理报告 + 主代理抽查源码 | 进行中 |
| A2 | DSH 运行时接口调研（工具注册、动态可见性、Scope、Client UI） | 子代理报告 + 主代理抽查源码 | 进行中 |
| A3 | 连接真实 ToolUniverse MCP（优先官方远程，备选本地） | initialize + tools/list 成功，记录传输与认证 | 待做 |
| A4 | 获取并检查工具目录（数量、字段、分类） | 目录快照落盘 artifacts/ | 待做 |
| A5 | 获取一个具体科研工具完整定义 | get_tool_info / schema 落盘 | 待做 |
| A6 | 执行至少一个真实科研数据库查询 | execute_tool 真实返回落盘 | 待做 |
| A7 | 最小 DSH 插件注册工具 | 独立 profile 加载，工具出现在列表 | 待做 |
| A8 | 运行时动态增删当前 Agent 可见工具（Gate 5 关键实验） | 会话中注册→下一请求可见→真实调用 | 待做 |
| A9 | 架构决策文档（备选比较 + 实验证据） | docs/architecture-decisions.md | 待做 |

退出条件：A3–A8 全部有真实证据或明确记录的阻塞；架构决策完成。

## Phase B：项目骨架及适配器

- B1 TypeScript 项目：pnpm + tsc/tsdown 构建 + 测试运行器 + lint；依赖最小化
- B2 Bundle manifest（`dsh.bundle.patch`、`engines.dsh` 覆盖 0.3.0-rc.4）+ cordis.patch.yml
- B3 Host / Client 基础结构（参考 bioos-dsh 的真实接口）
- B4 ToolUniverse MCP Adapter：连接、能力探测、目录同步、定义获取、Schema 转换校验、代理执行、超时/重试/取消、健康状态
- B5 结构化日志与错误处理（不泄露密钥）
- B6 基础测试 + 构建通过
- 验证：`pnpm build && pnpm test`；独立 profile `--dump-config` 可见本插件层

## Phase C：工具注册表与领域分类

- C1 全量可获取目录导入（自动读取，不手工录入）
- C2 元数据标准化（原始 ID/名称/描述/来源/后端执行标识/领域标签/原始分类/操作类型/Schema/可用性/目录版本）
- C3 去重 + 多标签分类（自动规则 + 人工规则文件 data/domain-rules.yml；先分析实际分布再定分类）
- C4 关键词搜索索引（可选语义路径复用 ToolUniverse find_tools）
- C5 目录缓存 + 版本记录 + 可重复生成/增量刷新
- C6 分类覆盖率 / 未分类 / 重复统计报告（真实数字）
- 验证：目录生成脚本可重复运行；统计报告落盘 artifacts/catalog-report.md

## Phase D：渐进式发现与动态加载（核心）

- D1 领域感知入口：初始上下文仅暴露领域描述 + 入口工具 + 精选公共能力；入口 Skill `bioworkbench`
- D2 任务路由：多领域识别（关键词/规则，可选 LLM 路由）
- D3 候选发现：领域内/跨领域检索、去重、数量限制、无匹配全局回退
- D4 动态加载：Schema 获取 → 原生工具注册 → 下一模型请求可见 → 真实名称调用 → 代理执行到 ToolUniverse
- D5 会话/Agent 隔离、加载预算、幂等、失败降级、资源释放
- D6 自然语言任务 → 真实科研工具执行全链路验证
- 验证：A8 实验扩展为自动化测试；Standard 模式完整可用；PTC 兼容性明确标注
- 红线：若原生动态注入不可靠，Gate 5 不得标 PASS，报告区分原生注入 vs 代理执行

## Phase E：科研操作台前端

- E1 Overview（真实统计：目录数/领域数/已加载数/后端状态/更新时间/会话调用概况 + 刷新）
- E2 Domain Explorer（分类浏览/搜索/多标签筛选/详情/Schema/可用性筛选/手动选择；分页或虚拟列表）
- E3 Agent Toolbox（已激活领域/候选/已加载/注册状态/手动加载移除/失败信息；手动加载真实影响 Agent）
- E4 Activity（真实调用记录：时间/工具/来源/状态/耗时/错误/结果预览；来源追溯）
- E5 Settings（后端选择与连接配置/连接测试/目录同步/候选数量/加载预算/日志开关；密钥安全配置）
- E6 中英文 locale、深浅主题、加载态/空态/错误反馈、性能
- E7 浏览器自动化 UI 测试 + ≥3 张真实截图（artifacts/screenshots/）
- 验证：嵌入 Harness 真实访问；无占位按钮/假数据

## Phase F：集成测试与科研案例

- 7 个端到端场景：基因/蛋白检索（TP53）、转录组资源（EGFR）、通路查询、药物靶点关联、疾病表型（BRCA1）、文献证据、跨领域综合
- 每案例验证：任务识别→领域发现→候选选择→Schema 加载→实际调用→返回→来源→执行记录
- 异常矩阵：网络失败/MCP 不可用/无匹配/参数非法/上游错误/重复注册/会话隔离/禁用卸载/重启恢复
- 验证：案例记录落盘 artifacts/cases/；自动化集成测试入口

## Phase G：Benchmark 与技术评价

- ≥20 个可重复生物医学工具发现任务（benchmark/tasks.jsonl，含预期工具类别/可接受集合）
- 四模式比较：A 全量暴露 / B ToolUniverse Compact（含真实 Server Instructions）/ C DSH 原生 On-demand / D BioWorkbench 渐进式
- 指标：初始上下文工具描述大小、完整 Schema 大小、发现召回率、选择准确性、活跃工具数、调用成功率、任务完成、耗时、Token（如可得）、动态更新对缓存影响
- 分层：静态测量 / 确定性路由 / 真实模型（缺 Key 则记录原因+可复现入口）/ 真实调用 / Mock 明确区分
- 红线：不编造任何数据；全量超上下文用静态测量报告
- 验证：benchmark/run.mjs 可重复；原始结果落盘 benchmark/results/

## Phase H：质量审查与版本发布准备

- 独立代码审查（subagent code-reviewer）+ 修复一轮
- typecheck / lint / 单元 / 集成 / UI 测试全绿；统一入口 `pnpm verify` 退出码 0
- 安全自查（密钥/注入/边界处理/许可证）、依赖检查、可重复构建
- `pnpm pack` 生成 tgz；独立 profile 真实安装/运行/卸载验证
- README / 安装指南 / 架构文档 / Benchmark 报告 / 已知限制 / THIRD_PARTY_NOTICES / CHANGELOG / v0.1.0 Release Notes
- 最终验收报告 + acceptance.json（9 Gate 逐项：状态/验证方式/命令退出码/证据路径/问题/限制）
- 全部本地 git commit

## 验收 Gate（摘自 TARGET，完成审计用）

1 可构建 / 2 可安装运行 / 3 真实 ToolUniverse 接入（≥3 领域真实执行）/ 4 领域化目录 / 5 渐进式加载（原生动态注入必须真实实现，否则 FAIL）/ 6 五区工作台+截图 / 7 pnpm verify 退出码 0 无 P0/P1 / 8 Benchmark ≥20 任务四模式 / 9 文档交付+本地提交

## 决策记录约定

非关键技术选择自行决策，记录于 docs/architecture-decisions.md（编号 ADR-xxx：背景/备选/决定/证据/后果）。
# BioWorkbench

> 面向 DeepSeek Harness 的**智能发现型生物医学科研工具工作台**，基于 Harvard ToolUniverse。
> Intelligent bilingual (CN/EN) hybrid tool discovery and progressive loading for DeepSeek Harness, powered by ToolUniverse.

BioWorkbench 把 ToolUniverse 的 3000+ 生物医学科研工具组织成 12 个科研领域，让 Agent 用**极少的初始上下文**感知大量能力，按任务**渐进式发现并动态加载**所需工具，并提供可视化操作台。核心不是重新实现 ToolUniverse，而是为其加上**统一混合检索（BM25 + 本地语义向量 + 领域/意图软路由 + RRF + 重排）**、双语增强元数据、动态原生工具注入与操作界面。

## 核心机制（三级渐进式）

1. **领域感知**：初始仅暴露 5 个入口工具 + 领域概览（约 5.7KB），而非全部工具 Schema（全量约 3.5MB，缩减 99.84%）。
2. **候选发现**：`bioworkbench_find_tools` 走统一 Discovery Engine——中文分词/标识符边界 + 多字段 BM25 + 本地语义向量（可降级）+ 领域/意图软路由 + RRF 融合 + 温和重排，返回带通道/原因/置信度的候选。中英文任务均适用（"查找文献""搜索 PubMed"等稳定召回真实工具）。
3. **动态加载**：`bioworkbench_load_tools` 获取工具完整 Schema，经 `agent.ctx.tools.register` 注册到**当前 Agent 的 scope**，下一步模型请求即可按原生名调用；执行代理到 ToolUniverse MCP。会话级隔离、**数量 + Schema Token 双预算**、幂等、可卸载。

> 语义检索为**可选增强**：`@huggingface/transformers` 仅作开发期依赖（避免受管 pnpm 下原生构建脚本阻断干净安装）。运行期动态 import——可解析到该包则启用本地 e5-small 向量召回，否则自动降级为关键词+领域。需要语义时在目标 profile 另行 `pnpm add @huggingface/transformers`。

## 功能（v0.3 Intelligent Discovery Edition 九视图工作台）

工作台嵌入 Harness（中央 main 面板 + 右侧栏标签）：
1. **Dashboard 科研工作台**：研究问题入口、任务模板、领域概览、真实状态、近期研究、当前会话激活能力、异常提示。
2. **Capabilities 能力生态**：领域卡片、289 数据源入口、多维筛选、中英搜索、排序、工具详情抽屉、收藏/加入会话、分页。
3. **Graph 能力图谱**：领域/资源/工具/任务模板节点 + 真实边，搜索定位/展开/筛选/邻居/加入会话/缩放平移（聚合按需展开）。
4. **Toolbox 会话工具箱**：当前会话/Agent、候选/已加载/已固定、预算、状态、最近调用；单个/批量加载、移除、固定、清空、发现更多（真实 agent 作用域，无跨会话泄漏）。
5. **Playground 工具实验台**：Schema→表单（字符串/数字/布尔/枚举/数组/对象/必填/默认/校验/高级JSON），真实执行、结构化结果、耗时、复制参数、导出JSON、加入任务。
6. **Studio 研究任务**：8 真实任务模板、任务创建/编辑/持久化、能力组合保存/导入导出、计划提交当前 Agent。
7. **Evidence 证据与活动**：执行链路时间轴、证据浏览器（PMID/accession/ChEMBL/Reactome ID/来源/日期）、证据包导出。
8. **Benchmark Lab**：实验配置、数据集、模式对比、检索指标、token 消耗、失败案例、原始结果。
9. **Settings 后端与目录**：后端连接/诊断/依赖/认证、候选数/预算/日志、目录版本/同步/对齐。

核心机制（三级渐进式加载、会话隔离）延续，检索升级为**中英混合 Discovery Engine**（BM25 + 本地语义 + 领域/意图软路由 + RRF + 重排 + 可解释），且手动/自动加载统一为真实 agent 作用域。全量工具拥有可追溯的双语增强元数据。

## 环境要求

- DeepSeek Harness Desktop **v0.3.0-rc.4**（`engines.dsh: >=0.3.0-rc.1 <0.3.1`）
- Node.js ≥ 20、pnpm（corepack 可启用）
- `uv` / `uvx`（用于运行 ToolUniverse 后端；首次自动装包约 586MB 到隔离缓存）
- 多数数据库查询无需 API Key；部分工具需可选 Key（在后端环境配置，**不要在聊天粘贴**）

## 构建

```bash
pnpm install
pnpm build        # tsc 编译 host + 复制 client
pnpm verify       # typecheck + lint + build + test（统一验收入口）
```

## 安装到 DeepSeek Harness

方式一：源码 link（开发）

```bash
DSH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh"
"$DSH" plugin --profile <your-profile> add /path/to/bioworkbench-dsh
```

方式二：tgz 包（分发）

```bash
pnpm pack                                   # 生成 bioworkbench-dsh-0.1.0.tgz
"$DSH" plugin --profile <your-profile> add ./bioworkbench-dsh-0.1.0.tgz
```

安装后重启该 profile。右侧边栏出现 **BioWorkbench** 标签。建议用独立 profile 测试，避免影响日常桌面环境：

```bash
"$DSH" --profile bw-test --from-default-profile web --dump-config   # 从 web 模板建独立 profile
"$DSH" plugin --profile bw-test add ./bioworkbench-dsh-0.1.0.tgz
"$DSH" --profile bw-test --host 127.0.0.1 --port 3099 --no-open
```

## 使用

- **界面**：打开右侧边栏 BioWorkbench → 概览看统计与后端状态 → 设置里「测试连接」启动 ToolUniverse → 领域浏览搜索/加载工具 → 工具箱按任务发现并加载 → 活动看真实调用记录。
- **Agent 自主**：直接问生物医学问题（如"查 TP53 蛋白功能"），Agent 经系统提示词引导调用 `bioworkbench_find_tools` → `bioworkbench_load_tools` → 按名调用加载的工具，回答保留数据库来源。

## 验证与证据

```bash
pnpm verify                            # 76 项单元/集成/异常/工作台/检索/契约测试（统一验收入口）
node scripts/probe-stdio.mjs           # 真实 stdio 连接 + TP53 查询
node scripts/run-cases.mjs             # 7 领域真实执行案例
node scripts/run-research-cases.mjs    # 4 个多步骤科研案例 + 证据包
node scripts/test-isolation.mjs <url>  # 真实两会话隔离验证
node scripts/measure-tokens.mjs        # 真实会话 token 测量（多帧 zstd）
node benchmark/run-v2.mjs              # 120 任务三引擎检索对照
node scripts/model-compare.mjs <url> E-v0.2   # 真实模型对照实验
node scripts/ui-v2.mjs <url>           # 九视图 UI 测试 + 67 截图
node scripts/verify-v02.mjs <url>      # 独立 UI 复核（零溢出/零错误）
```

证据见 `artifacts/`（截图、案例、E2E、目录统计）与 `benchmark/results/`。验收见 `acceptance.json`。

## 已知限制

见 [docs/known-limitations.md](docs/known-limitations.md)。要点：v0.1 仅保证 Standard/native 模式；PTC 模式未验证；远程 OAuth MCP 后端未接入；503 工具未分类；目录基于本地源码快照并与后端对齐可用性。

## 许可证

MIT（见 LICENSE）。第三方依赖与上游来源见 THIRD_PARTY_NOTICES.md。
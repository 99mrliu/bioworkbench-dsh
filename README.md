# BioWorkbench

> 面向 DeepSeek Harness 的**领域感知型生物医学科研工具工作台**，基于 Harvard ToolUniverse。
> Domain-aware progressive tool discovery and loading for DeepSeek Harness, powered by ToolUniverse.

BioWorkbench 把 ToolUniverse 的 3000+ 生物医学科研工具组织成 12 个科研领域，让 Agent 用**极少的初始上下文**感知大量能力，按任务**渐进式发现并动态加载**所需工具，并提供可视化操作台。核心不是重新实现 ToolUniverse，而是为其加上领域路由、动态原生工具注入与操作界面。

## 核心机制（三级渐进式）

1. **领域感知**：初始仅暴露 5 个入口工具 + 领域概览（约 5.7KB），而非全部工具 Schema（全量约 3.5MB，缩减 99.84%）。
2. **候选发现**：`bioworkbench_find_tools` 将自然语言任务路由到相关领域，检索排序候选工具，无匹配时全局回退。
3. **动态加载**：`bioworkbench_load_tools` 获取工具完整 Schema，经 `agent.ctx.tools.register` 注册到**当前 Agent 的 scope**，下一步模型请求即可按原生名调用；执行代理到 ToolUniverse MCP。会话级隔离、预算控制、幂等、可卸载。

## 功能

- **Host 插件**：入口工具（status/domains/find_tools/load_tools/unload_tools）、HTTP API、入口 Skill `bioworkbench`、系统提示词。
- **ToolUniverse 适配层**：本地 stdio MCP（`uvx tooluniverse`，Compact Mode），连接/健康/Schema 规范化/代理执行/超时取消。
- **工具注册表**：3179 工具目录（后端 v4.2.10 对齐 2818 可用），12 领域多标签分类（84.2% 覆盖），关键词搜索。
- **Web 操作台**（右侧边栏）：概览 / 领域浏览 / Agent 工具箱 / 执行活动 / 设置，中英文、深浅主题自适应。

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
pnpm verify                       # 34 项单元/集成/异常测试
node scripts/probe-stdio.mjs      # 真实 stdio 连接 + TP53 查询
node scripts/run-cases.mjs        # 7 领域真实执行案例
node benchmark/run.mjs            # 24 任务四模式 benchmark
node scripts/ui-test.mjs "<url>"  # 无头 Chrome UI 测试 + 截图
node scripts/e2e-model.mjs "<url>"# 真实模型全链路 E2E
```

证据见 `artifacts/`（截图、案例、E2E、目录统计）与 `benchmark/results/`。验收见 `acceptance.json`。

## 已知限制

见 [docs/known-limitations.md](docs/known-limitations.md)。要点：v0.1 仅保证 Standard/native 模式；PTC 模式未验证；远程 OAuth MCP 后端未接入；503 工具未分类；目录基于本地源码快照并与后端对齐可用性。

## 许可证

MIT（见 LICENSE）。第三方依赖与上游来源见 THIRD_PARTY_NOTICES.md。
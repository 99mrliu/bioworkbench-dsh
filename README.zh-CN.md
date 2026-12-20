# BioWorkbench

[English](README.md) · [v0.3.0-hotfix.1 发布页](https://github.com/99mrliu/bioworkbench-dsh/releases/tag/v0.3.0-hotfix.1) · [许可证](LICENSE)

**BioWorkbench 是基于 ToolUniverse 与 DeepSeek Harness 构建的领域感知型生物医学科研插件。** 它通过渐进式工具发现与动态加载，让科研人员和 Agent 更便捷地使用科研数据库与科学工具，并对真实执行过程进行验证和追踪。

## 使用与复现教程

- [从零快速开始](docs/quickstart.md)
- [模型、后端与插件配置](docs/configuration.md)
- [工作台与 Agent 使用教程](docs/user-guide.md)
- [真实科研案例与示例提示词](docs/examples.md)
- [复现静态 Benchmark 与 EXP-01](docs/reproduce-experiments.md)
- [常见错误与排查](docs/troubleshooting.md)
- [外部用户可用性与可复现性审计记录（2026-12-20）](docs/external-user-audit.md)

项目不是重新实现 ToolUniverse，而是在其上增加轻量确定性检索、双语展示元数据、会话级动态加载、真实执行记录和可视化研究工作台。

![BioWorkbench 科研工作台](artifacts/screenshots/verify/verify-dashboard.png)

## 为什么采用渐进式加载？

一次性暴露全部工具 Schema 可以减少发现步骤，但会占用大量上下文并增加选择难度；只暴露少量固定工具虽然轻量，却限制科研覆盖范围。

| 方式 | 优点 | 代价 |
|---|---|---|
| 全量 Schema | 直接调用，无需发现 | 上下文大、选择困难、Schema 开销高 |
| 固定小工具集 | 上下文稳定且小 | 覆盖有限、路由易僵硬 |
| **渐进式加载** | 小入口上下文与 3,179 工具覆盖兼得 | 需要发现、加载和验证步骤 |

BioWorkbench 初始只提供 5 个入口工具和领域概览；随后通过字段加权 BM25 发现候选，仅把所需 Schema 动态注册到当前 Agent，再经 ToolUniverse 执行并记录证据。**默认运行不需要本地 Embedding、Cross-Encoder、向量数据库或其他模型服务。**

## 核心能力

- **3,179 个目录工具与 12 个科研领域**：基因组学、蛋白质组学、转录组学、单细胞、多组学、代谢组学、表观组学、疾病与表型、药物靶点、通路与网络、文献与证据、通用科学工具。目录对齐可用字段为 2,818，但这不等于此刻已逐一联网验证。
- **领域感知发现**：中文分词、别名、标识符边界、英文优先的 Agent 查询。原始工具 ID、英文描述、Schema 和执行接口始终为权威数据源；中文名称与摘要仅用于 UI 展示。
- **会话级渐进加载**：幂等加载/卸载、会话隔离、工具数量预算和 30,000 Schema Token 预算。
- **真实科研数据库执行**：通过本地 ToolUniverse stdio MCP（`uvx tooluniverse`）调用。
- **九视图工作台**：科研工作台、能力生态、能力图谱、会话工具箱、工具实验台、研究工作室、证据与活动、Benchmark Lab、后端设置。
- **可复用科研资产**：工具搜索、会话工具箱、工具组合、研究任务模板、结构化结果和证据包导出。

![会话工具箱](artifacts/screenshots/verify/verify-toolbox.png)

## 架构

```mermaid
flowchart LR
  U[科研人员或 Agent] --> E[5 个入口工具]
  E --> D[领域感知 BM25 发现]
  D --> L[仅加载所需 Schema]
  L --> A[会话级 Agent 工具]
  A --> M[ToolUniverse stdio MCP]
  M --> S[公开科研数据库]
  S --> R[结构化结果]
  R --> V[执行日志与证据包]
  V --> U
```

UI 与 Agent 共用统一发现引擎。UI 支持中英文检索；Agent 先把科研需求归一化为简洁英文科学查询。原始 ToolUniverse ID 和 Schema 不被改写。

详见 [Agent/UI 分层架构](docs/architecture-agent-ui-split.md) 与 [已知限制](docs/known-limitations.md)。

## 环境要求

- DeepSeek Harness Desktop `0.3.0-rc.x`（`engines.dsh: >=0.3.0-rc.1 <0.3.1`）
- Node.js 20+ 与 pnpm（可运行 `corepack enable`）
- 用于 ToolUniverse 后端的 `uv` / `uvx`（macOS 可执行 `brew install uv`）
- 后端安装和公开数据库查询所需的网络连接

首次执行 `uvx tooluniverse` 会向 uv 的隔离缓存下载后端依赖。插件本身不会下载检索模型。

## 安装

### 使用正式发布包

从 [v0.3.0-hotfix.1 发布页](https://github.com/99mrliu/bioworkbench-dsh/releases/tag/v0.3.0-hotfix.1) 下载 `bioworkbench-dsh-0.3.0.tgz`，然后执行：

```bash
# 可使用 PATH 中的 DSH CLI，也可显式指定桌面 CLI 路径
export DSH="${DSH:-dsh}"

# 先创建独立测试 profile，再安装插件
"$DSH" --profile bw-demo --from-default-profile web --dump-config
"$DSH" plugin --profile bw-demo add ./bioworkbench-dsh-0.3.0.tgz
"$DSH" --profile bw-demo --host 127.0.0.1 --port 3099 --no-open
```

如果 macOS 桌面应用位于默认路径，可设置：

```bash
export DSH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh"
```

使用发布页提供的 SHA256 校验安装包：

```bash
shasum -a 256 bioworkbench-dsh-0.3.0.tgz
```

### 从源码构建

```bash
git clone https://github.com/99mrliu/bioworkbench-dsh.git
cd bioworkbench-dsh
pnpm install --frozen-lockfile
pnpm verify
pnpm pack
"$DSH" plugin --profile bw-demo add ./bioworkbench-dsh-0.3.0.tgz
```

## 配置后端

1. 在 DSH 中打开 BioWorkbench 侧栏，进入 **后端设置**。
2. 选择本地 stdio 后端：命令 `uvx`，参数 `tooluniverse`。
3. 点击 **测试连接**，确认连接状态和后端版本。
4. 可选设置包括 `autoConnect`、`candidateLimit`（默认 10）、`loadBudget`（默认 40）、日志以及 30,000 Schema Token 预算。

多数公开工具无需 API Key。需要密钥的工具从后端环境读取；**不要把凭据粘贴到聊天、README、Issue 或 Git 历史中**。后端连接状态与某个数据库自身的密钥要求是两件事。

## 使用

### 可视化工作台

输入类似“查找人类 TP53 的已知蛋白结构与相关文献”的问题。检索本身只访问本地目录；只有明确点击“加入会话”或“执行”才会修改 Agent 或调用外部工具。

工作台支持工具详情、会话级加载、Schema 表单、真实执行、工具组合、研究任务复用和证据导出。

### Agent 工作流

直接提出生物医学问题，无需指定插件。典型流程为：

1. `bioworkbench_find_tools` 返回少量候选；
2. `bioworkbench_load_tools` 仅加载所需工具到当前 Agent；
3. Agent 按原生名称调用这些 ToolUniverse 工具；
4. 结果、来源标识与执行记录进入证据追踪。

示例：`查询 TP53 的 UniProt 功能注释和一个已测定的 PDB 结构。`

## 真实科研案例

EXP-01 提供三个带实拍、数据表和调用轨迹的精简案例：

- [跨物种 PAX6 同源核对](experiments/exp-01-agent-tool-activation/research-artifacts/B03.png)
- [PDB 4HHB 亚基分组](experiments/exp-01-agent-tool-activation/research-artifacts/B06.png)
- [咖啡因与茶碱分子式比较](experiments/exp-01-agent-tool-activation/research-artifacts/B13.png)

更完整的 TP53 案例联合使用 HGNC、Ensembl、NCBI Gene、UniProt、InterPro、RCSB PDB、Reactome 和 PubMed：

![TP53 多数据库案例](artifacts/v4-cases/raw/tp53-dossier.png)

详见 [EXP-01 报告](experiments/exp-01-agent-tool-activation/report.md)、[TP53 档案](artifacts/v4-cases/tp53-dossier/report.md) 和 [参赛演示](docs/demo-v04.md)。

## Benchmark 与解释边界

### 静态检索

| 指标 | 原生 ToolUniverse | BioWorkbench 轻量方案 |
|---|---:|---:|
| Recall@10 | 0.483 | 0.583 |
| MRR | 0.530 | 0.623 |
| nDCG | 0.445 | 0.523 |

**静态检索 frozen 集曾用于调参，不是完全独立测试集。** 详见 [检索实验审计](docs/benchmark-audit-v03.md)。

### EXP-01 真实 Agent 对照

| 指标 | 原生组 | BioWorkbench 组 |
|---|---:|---:|
| 主动工具发现率 | 87.5% | 100% |
| 平均动态加载具体工具数 | — | 3.7（最大同时加载 9 个） |
| 平均总 Token | 411.1K | 299.7K（下降约 27.1%） |
| 科研正样本完成 | 24/24 | 24/24 |
| 负样本误触发 | 0/6 | 0/6 |

解释时必须同时看到：主动发现率不等于插件触发率；两组科研任务完成率均为 100%；总 Token 包含缓存读取，不能换算为费用下降；BioWorkbench 的非缓存输入更高、平均耗时更长。该实验为小样本单次运行，没有盲法独立双评，不能外推为全面优势。完整协议和原始派生结果见 [EXP-01](experiments/exp-01-agent-tool-activation/)。

## 构建与验证

```bash
pnpm typecheck
pnpm lint
pnpm build
pnpm test
# 或运行完整验收入口
pnpm verify
```

仓库保留静态检索消融、真实 Agent 实验、测试代码和研究记录。公开历史中的长第三方原始响应以存储片段哈希替代，详见 [发布安全与脱敏说明](docs/release-security.md)。

## 卸载

从目标 profile 移除插件：

```bash
"$DSH" plugin --profile bw-demo remove bioworkbench-dsh
```

卸载不要求删除 uv 共享缓存或任何模型缓存。若创建了独立测试 profile，请按自己的 profile 管理流程仅处理该目录，不要误删共享 ToolUniverse 数据。

## 已知限制

- 当前完整验证主要覆盖 macOS 上 DSH native/Standard 模式；PTC 和远程 OAuth 后端尚未完整验证。
- 检索效果依赖任务与目录。默认 BM25 不承诺在所有设置下优于其他方案。
- 外部工具可用性、限流和提供方条款可能导致失败。数据库返回记录不自动等于正确科学结论，更不自动构成因果证明。
- 公开产物省略长原始数据库响应；需要完整独立复核时应重新执行公开查询。
- 可选语义检索与正式运行解耦，默认关闭；只有显式设置 `BIOWB_SEMANTIC=1` 并准备兼容依赖和索引时才启用。

完整说明见 [已知限制](docs/known-limitations.md)。

## 上游致谢与许可证

BioWorkbench 自身代码采用 [MIT 许可](LICENSE)。

- **ToolUniverse**：Apache-2.0，Harvard Medical School / mims-harvard。衍生目录保留来源与修改说明，固定修订 `285ae4debd6d1a51f575049aaea95685684dd731`。
- **DeepSeek Harness / Cordis**：MIT。
- **Model Context Protocol SDK**：MIT。
- **@huggingface/transformers**：MIT，仅用于开发期可选语义实验。
- 公开科研数据提供方见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)，包括 UniProt（CC BY 4.0）和 ChEMBL（CC BY-SA 3.0）。

上游 Apache-2.0 及适用的 Creative Commons 许可文本位于 [`licenses/`](licenses/)。

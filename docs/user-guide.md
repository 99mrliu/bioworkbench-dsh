# 工作台与研究流程使用教程

本文介绍 BioWorkbench 的可视化工作台和 Agent 使用方式。默认入口是 DSH 右侧边栏的 **BioWorkbench → 完整工作台**。

## 1. 九视图导航

| 视图 | 用途 | 常见操作 |
|---|---|---|
| 科研工作台 Dashboard | 研究入口、任务模板、目录与后端状态 | 输入科研问题、打开模板、查看最近活动 |
| 能力生态 Capabilities | 浏览 3179 个工具和 12 领域 | 中英搜索、筛选、查看 Schema、加入会话 |
| 能力图谱 Graph | 领域—数据源—工具关系 | 搜索节点、展开邻居、缩放、定位工具 |
| 会话工具箱 Toolbox | 当前 Agent 已加载工具 | 查看预算、加载/卸载、固定、清空 |
| 工具实验台 Playground | 用表单真实执行一个工具 | 填参数、执行、查看结构化返回、导出 |
| 研究工作室 Studio | 保存多步骤任务与工具组合 | 创建/编辑任务、导入导出组合、提交计划 |
| 证据与活动 Evidence | 查看调用时间轴和可追溯标识 | 查看参数/结果摘要、导出证据包 |
| Benchmark Lab | 查看静态检索消融与任务下钻 | 查看模式指标、失败案例、原始报告 |
| 后端设置 Settings | 管理后端与工作台预算 | `uvx tooluniverse`、测试连接、自动连接 |

![科研工作台](../artifacts/screenshots/verify/verify-dashboard.png)

## 2. 搜索与动态加载工具

### 从界面搜索

1. 在科研工作台输入问题，例如“查找人类 TP53 已知蛋白结构与文献”。
2. 点击 **发现研究工具**。这一步只读本地目录，不调用外部数据库。
3. 在结果中查看工具名、中文/英文摘要、领域、来源与可用性。
4. 点击工具详情可查看参数 Schema。
5. 只有点击 **加入会话** 才会修改当前 Agent；**执行/实验台** 才会调用外部工具。

中文名称和摘要是 UI 展示元数据。原始工具 ID、英文描述和 Schema 是权威定义，不会被翻译改写。

本地搜索是轻量词面 BM25 排序，不保证模糊语义查询的首条一定最相关。例如只写 `Find literature for EGFR in lung cancer` 时，首屏可能混入词面相近的工具；加入任务或数据库词（如 `PubMed EGFR lung cancer literature`）或直接写明 UniProt/HGNC/PDB 通常更稳定。发现阶段只返回候选和评分，不会自动调用外部数据库；请根据工具名、描述和详情选择。

### 验证会话隔离

界面右上方有其当前会话 ID。将同一工具加载到会话 A 后：

- 在会话 A 的“会话工具箱”中能看到已加载工具；
- 新建会话 B 后已加载数为 0，B 看不到 A 的工具；
- 返回会话 A 仍保持 A 的加载状态。

加载受默认 40 个工具和 30,000 Schema Token 双预算约束。达到预算时加载会明确失败，不会静默超限。

![会话工具箱](../artifacts/screenshots/verify/verify-toolbox.png)

## 3. 使用工具实验台

适合确认某个工具在当前后端是否真实可用。

1. 打开 **工具实验台**。
2. 选择或搜索工具，例如 `HGNC_fetch_gene_by_symbol`。
3. 表单会根据参数 Schema 生成 `symbol` 等字段。
4. 填写 `TP53`，点击执行。
5. 预期返回真实 HGNC 记录，包括 `HGNC:11998`、符号和名称；下方活动/证据区记录调用。
6. 如后端未连接，页面会提示连接状态；点击后端设置并测试连接。

常用可无额外 Key 验证的工具：`HGNC_fetch_gene_by_symbol`、`UniProt_get_function_by_accession`、`PubMed_search_articles`、`ChEMBL_search_molecules`。上游维护、限流和网络错误仍可能发生。

![工具实验台](../artifacts/screenshots/verify/verify-playground.png)

## 4. 研究任务与工具组合

**研究工作室**提供任务模板，例如基因/蛋白功能调查、已知结构检索、文献证据整理。

- 点击模板查看研究步骤与建议工具。
- 创建任务后可编辑标题、问题、计划和关联工具组合。
- 能力组合可导入/导出 JSON，便于在同类 profile 复用。
- “提交计划”把计划交给当前 Agent；是否调用工具仍由 Agent 与当前工具状态决定。

研究任务记录是本地工作流资产，不会自动变成已验证科学结论。仍需检查是否真实执行、是否返回来源。

![研究工作室](../artifacts/screenshots/verify/verify-studio.png)

## 5. 真实执行与证据追踪

每次经插件执行/代理调用都会记录到活动日志。**证据与活动**视图显示：

- 工具原始名、会话、时间和耗时；
- 请求参数摘要；
- 返回摘要和错误；
- 可导出的证据包。

证据包用于追溯来源与失败，不等同于科学正确性证明。数据库关联、计算互作和功能注释不是自动的因果验证。对重要结论，应回到原始记录核对 accession/PMID/DOI 和上下文。

## 6. 用自然语言驱动 Agent

推荐直接提出科研问题，而不要要求模型“调用某内部函数”。示例：

> 查询人类 TP53 的 HGNC、Ensembl、UniProt 标识，给出一个实验 PDB 结构、一个 Reactome 通路和一篇相关 PubMed 文献；逐项附来源。

一种正常的会话轨迹：

```text
bioworkbench_find_tools(query="HGNC TP53 ...")
bioworkbench_load_tools([...])
HGNC_fetch_gene_by_symbol(...)
UniProt_get_function_by_accession(...)
...
最终回答：带来源标识
```

`bioworkbench_find_tools` 返回候选，`bioworkbench_load_tools` 只加载所需工具，之后 Agent 才可按原始工具名调用。模型可能一次加载多个工具，也可能在后续步骤再发现；不同模型的行为不同。

Skill 会引导 Agent 把中文/英文需求归一化为简洁英文科学查询；中文 UI 搜索与 Agent 英文查询共用同一底层发现引擎，但展示字段不同。

## 7. 本地搜索与后端连接状态

页面上出现：

- **3,179**：本地目录工具数；
- **2,818**：目录对齐的可用性字段，不代表当前每一轮都逐工具联网验证；
- **Agent 在线**：DSH 推理进程可用；
- **后端未连接**：ToolUniverse 执行服务尚未连接。

后端未连接时，搜索和查看目录可用，真实工具调用不可用。到 **后端设置 → 测试连接**，配置见 [configuration.md](configuration.md)。

## 8. Benchmark Lab 与活动

Benchmark Lab 展示随仓库发布的静态检索实验记录，包括七模式消融、中英文分组和逐任务下钻。它用于查看已冻结结果，不是在浏览器里重新训练或实时打分。复跑方式见 [reproduce-experiments.md](reproduce-experiments.md)。

![Benchmark Lab](../artifacts/screenshots/verify/verify-benchmark.png)

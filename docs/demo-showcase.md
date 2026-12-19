# BioWorkbench v0.3.0 — 共创演示案例（基于真实运行）

以下案例均在**干净安装的 v0.3.0**（profile bw-clean2）上用真实 DeepSeek Harness Agent + 真实 ToolUniverse 后端跑通，证据来自会话日志地面真相（artifacts/e2e-v3/）。可直接用于科研插件共创活动演示。

## 演示一：中文文献调研（修复 v0.2 零召回的标志性案例）

**用户输入**：帮我查找关于 CRISPR 在癌症治疗中的最新研究文献，给出 2 篇论文的标题和 PMID。

- v0.2 实测：研究首页/会话工具箱对「查找文献」返回 **0 个候选**（中文整句成单 token、无中英映射、无语义召回）。
- v0.3 实测：Agent 主动触发并完整执行——
  1. `skill(bioworkbench)` 触发入口技能；
  2. `bioworkbench_status` 检查后端与目录覆盖；
  3. `bioworkbench_find_tools`（中英混合引擎：中文分词 + 标识符 + BM25 + 本地语义 + 领域软路由 + RRF + 重排）返回真实文献工具候选，含通道/原因/置信度；
  4. `bioworkbench_load_tools` 把 `PubMed_search_articles`、`PubMed_get_article` 按需注册进当前会话；
  5. 多次真实 `PubMed_search_articles`（自动改写为中英布尔检索式）→ 对命中结果逐个 `PubMed_get_article` 取详情；
  6. 输出带来源（PubMed/MEDLINE）的真实论文标题 + 真实 PMID（如 43065199、43078088），12 次工具结果成功、0 失败。
- 截图/记录：artifacts/e2e-v3/e2e-01.{png,json,txt}。

## 演示二：基因功能与蛋白结构（实体边界 + 多步）

**用户输入**：查询人类 TP53 基因的蛋白质功能和已知三维结构。

- 引擎把 `TP53` 识别为基因符号标识符（与相似医学缩写区分，如 EGFR≠eGFR），路由到 proteomics/genomics，召回 UniProt 条目查询与 RCSB PDB/AlphaFold 结构检索工具，而非病原或神经影像工具（重排惩罚）。
- Agent 渐进加载并真实执行：先取 UniProt 功能注释（P04637），再查已知 PDB 结构（如 1TUP p53-DNA 复合物），按需再发现下一步工具。
- 对比：v0.2 在同类中文任务上召回弱且可能错配实体；v0.3 中文 Recall@10 从 0.253 → 0.514。

## 演示三：跨领域≥3步证据整合（多数据库）

**用户输入**：针对人类 EGFR：给出 UniProt 功能、相关 PDB 结构、以及两篇最新文献，整合成证据。

- 一次自然语言任务跨 proteomics + literature_evidence 多领域，引擎返回跨域候选并标注各领域命中原因。
- Agent 分阶段发现 → 加载 → 执行 → 据结果再发现：UniProt(P00533) 功能 → PDB 结构 → PubMed 最新文献 → 汇总为带数据库来源与标识符的证据结论。
- 证据可经工作台「证据与活动」导出为证据包（research-task.json / tool-manifest.json / execution-log.jsonl / evidence.json / report.md / version.json）。

## 演示四：科研工作台产品体验（真实安装截图）

- **能力生态**：12 个中文科研领域卡片（基因组学 682、药物与靶点 636、疾病与表型 597…）+ 289 真实数据源。
- **能力图谱**：领域/资源/工具/模板真实目录关系，节点放大、标签防重叠、中文名搜索定位、点击下钻与加入会话。
- **Benchmark Lab**：真实展示 500 任务七模式消融（frozen Recall@10、MRR、nDCG、零召回、误推荐、P50/P95、中英分组、失败案例下钻、原始报告），安装后即可读，不填演示数据。

## 一句话定位（共创 pitch）

BioWorkbench 不重造 ToolUniverse，而是让数千个异构科研工具对**人类与 AI Agent 同时可发现、可理解、可调用、可验证**：中英混合统一检索 + 双语元数据 + 会话级渐进加载 + 真实证据与可复跑实验。

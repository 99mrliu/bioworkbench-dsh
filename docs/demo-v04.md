# BioWorkbench v0.4 — 真实参赛演示：从科研问题到证据包

本演示不需要现场编造数据。所有数字、标识和调用均来自 2026-12-19 的真实 DSH 会话；模型为 `stepfun/step-5` High，插件为 BioWorkbench v0.3.0，后端为 ToolUniverse v4.2.10。v0.4 是科学验证轮次，不改变插件版本号。

## 演示问题

> 建立人类 TP53 基因与蛋白质多维度知识档案：交叉查询基因、蛋白、结构域、PDB、Reactome 和 PubMed；每项事实给出来源、标识、查询参数和时间，失败与缺失不得隐瞒。

完整提示词见 `benchmark/v4/cases.jsonl` 的 `tp53-dossier`。

## 第一步：自然语言驱动真实发现

Agent 未收到“必须调用哪个数据库工具”的逐步指令，而是在 BioWorkbench profile 中自主执行：

- `bioworkbench_status`：确认目录和后端状态；
- `bioworkbench_find_tools`：按当前科研子任务发现候选；
- 随任务推进再次发现，而不是一次暴露全部 3000+ 工具 Schema。

原始会话可证明 `stepfun/step-5`、High、首个 turn 完成，session 为 `session-5f37330a-397d-4dab-9c88-9005a1c3fd47`。

## 第二步：渐进式动态加载

Agent 通过 `bioworkbench_load_tools` 按需加载实际所需工具。最终执行的科学工具包括：

- HGNC、Ensembl、NCBI Datasets：基因标准实体；
- UniProt：蛋白 accession、推荐名称、长度与功能；
- InterPro：结构域；
- RCSB PDB：实验结构；
- Reactome：通路；
- PubMed：文献题录。

原始轨迹共 39 次调用，其中 19 次科学工具调用。动态加载与执行证据见 `artifacts/v4-cases/raw/tp53-dossier.evidence.json`。

## 第三步：多数据库执行，不隐藏失败

按唯一 callId、结果体和 HTTP 状态复核，19 次科学调用中 **12 次成功、7 次失败、0 次未知**。部分 UniProt、InterPro、PDBe 和 RCSB 调用发生连接错误；Agent 使用成功的替代端点或重试补齐核心事实，失败仍保留在轨迹中。

这里要避免一个演示误区：传输层 `isError=false` 不等于科学工具成功，结果体中的 `status=error` 也必须计为失败。

## 第四步：展示结构化科研结果

| 维度 | 真实结果 | 主要来源 |
|---|---|---|
| 基因 | TP53；tumor protein p53；HGNC:11998 | HGNC |
| 其他基因标识 | NCBI Gene 7157；ENSG00000141510；17p13.1 | NCBI Gene、Ensembl、HGNC |
| 蛋白 | P04637 / P53_HUMAN；Cellular tumor antigen p53；393 aa | UniProtKB/Swiss-Prot |
| 功能 | 数据库注释为多功能转录因子，涉及细胞周期阻滞、DNA 修复和凋亡 | UniProt FUNCTION |
| DNA 结合结构域 | IPR011615；Pfam 集成签名 PF00870；残基 100–288 | InterPro |
| 实验结构 | PDB 3D06；R249S p53 核心结构域；X 射线 1.2 Å | RCSB PDB |
| 通路 | TP53 Regulates Transcription of Genes Involved in G1 Cell Cycle Arrest；R-HSA-6804116 | Reactome |
| 文献 | Deep CRISPR mutagenesis characterizes the functional diversity of TP53 mutations；PMID 39774325；DOI 10.1038/s41588-024-02039-4 | PubMed |

解释边界：3D06 不是野生型全长 TP53；UniProt 功能、Reactome 映射和数据库关联不表述为本次实验因果验证；PMID 全文未读。

## 第五步：导出可复用证据包

打开展示以下文件即可证明结果不是聊天文本拼接：

- `artifacts/v4-cases/tp53-dossier/case.json`：24 条标准化记录；
- `artifacts/v4-cases/tp53-dossier/records.csv`：同一记录集的表格形式；
- `artifacts/v4-cases/tp53-dossier/evidence.json`：记录到真实 callId 与关键摘录的映射；
- `artifacts/v4-cases/tp53-dossier/execution-trace.json` 与 `.csv`：39 次调用的参数、时间、错误与截断状态；
- `artifacts/v4-cases/tp53-dossier/report.md`：复核后的研究报告；
- `artifacts/v4-cases/tp53-dossier/quality.json`：Schema、完整性、去重、跨库一致性、来源、第二来源与不确定性检查。

质量状态为 **partial**：所有 24 条记录都有直接工具证据，但 16 条尚无第二独立数据库来源。这是质量分层，不是查询失败。

## 另外两个可展示案例

- **EGFR/NSCLC**：15 条记录、42 次调用，覆盖 EGFR 标识、osimertinib、ChEMBL 机制、疾病关联、WikiPathways/STRING、PubMed；质量 `partial`，保留 6 次科学调用失败和单源/截断限制。见 `artifacts/v4-cases/egfr-nsclc-evidence/report.md`。
- **人肺单细胞数据**：17 条记录、31 次调用，严格得到 3 个合格且不重复的人肺 scRNA-seq 数据集：GSE227136（与 CELLxGENE f14bc322…为同一逻辑数据集）、CELLxGENE 350237e0…、GSE190889；质量 `pass`。见 `artifacts/v4-cases/human-lung-single-cell-survey/report.md`。

## 对照实验如何讲

首轮 60×2 真实 A/B 任务中，两组主动工具调用率均为 100%，最终科研任务完成率均为 **56/60（93.3%）**。BioWorkbench 的相关工具选择率为 **100% vs 96.7%**，专用工具至少一次正常返回率为 **96.7% vs 86.7%**，但没有提高本轮最终回答完成率。

总 Token（含缓存口径）从 41,420,452 降至 17,526,882，输出 Token 从 151,035 降至 100,404；输入 Token 则从 3,233,961 增至 3,891,246，耗时中位数从 28.5 秒增至 33.5 秒。因此正确讲法是“工具可靠性与部分上下文指标改善”，不是“全面优于原生”。

第二轮六领域代表任务中，12 个配对有 11 个保持成功；B 组 `v4-pw-01` 将 Reactome 原始 46 条误写为 54 条，已如实记为部分正确。详见 `artifacts/v4-step5/REPORT.md` 与 `artifacts/v4-step5/retry/REPEAT.md`。

## 工作台与安装收尾

正式包在全新 `bw-v4-final` profile 安装 93 个包并成功启动。Dashboard、能力生态、图谱、工具箱、实验台、研究工作室、证据、Benchmark Lab、设置九视图全部真实打开，零横向溢出、零控制台/页面错误；Benchmark Lab 显示真实数据。验收记录见 `artifacts/v4-final/acceptance.json`。

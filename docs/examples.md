# 真实科研案例与示例提示词

以下问题可直接输入 DSH 对话。它们依赖公开数据库实时返回；数据库更新、限流、网络或 provider 变化可能导致结果不同。请把回答与来源记录一起核对，而不是只复制模型总结。

## 案例 1：TP53 多数据库知识档案

> 建立人类 TP53 基因与蛋白质的多维知识档案。请实际查询 HGNC、Ensembl 或 NCBI Gene、UniProt、InterPro、PDB、Reactome 和 PubMed，每项事实给出数据库、标识符、查询工具和来源。无法获得或来源不一致时明确标注。

历史真实运行覆盖：

- HGNC：`TP53`、tumor protein p53、`HGNC:11998`、17p13.1；
- NCBI Gene：`7157`；
- Ensembl：`ENSG00000141510`；
- UniProt：`P04637` / P53_HUMAN、393 aa、多功能转录因子功能注释；
- InterPro：`IPR011615`（DNA-binding domain），集成 Pfam `PF00870`，条目边界 100–288；
- PDB：`3D06`，R249S p53 核心结构域、X-ray 1.2 Å；
- Reactome：`R-HSA-6804116`，TP53 调控 G1 细胞周期阻滞相关基因转录；
- PubMed：`39774325`，DOI `10.1038/s41588-024-02039-4`。

注意：`3D06` 不是野生型全长 TP53；历史档案 24 条记录中 16 条只有单一数据库来源，质量结论为 `partial`。详见 [TP53 报告](../artifacts/v4-cases/tp53-dossier/report.md)。

![TP53 案例](../artifacts/v4-cases/raw/tp53-dossier.png)

## 案例 2：EGFR 与非小细胞肺癌药靶证据

> 整合人类 EGFR 与 NSCLC 的实体标识、药物/靶点记录、通路或互作以及一篇直接相关 PubMed 文献。区分数据库关联、计算预测和实验因果，不要把 ChEMBL 或 Open Targets 记录写成因果证明。

可核对的历史标识包括 EGFR `P00533`、`ENSG00000146648`、`HGNC:3236`、ChEMBL 靶点 `CHEMBL203`、osimertinib 相关 ChEMBL 分子/盐形式记录，以及 PubMed `31562956`、`31564718`。不同 ChEMBL 查询端点可能返回母体/盐形式或不同字段覆盖，应保留差异，不要自行合并。

历史运行遇到 HGNC/UniProt/Ensembl 直查失败、KEGG/Open Targets 超时；成功调用与失败都保留。该案例质量结论为 `partial`，详见 [EGFR 报告](../artifacts/v4-cases/egfr-nsclc-evidence/report.md)。

## 案例 3：人类肺组织单细胞数据集调查

> 调查人类肺组织的公开 scRNA-seq 或 snRNA-seq 数据集。至少使用两类来源并给出三个真实、不重复的数据集，列出 accession/稳定 ID、标题、物种、肺组织关系、单细胞类型、可获得的平台/规模、来源链接。不要把 bulk、其他物种或混合组织算作核心结果。

历史严格计数得到三个逻辑数据集：

1. GEO `GSE227136`，与 CELLxGENE `f14bc322-1322-4184-8d16-409557525ea5` 是同一逻辑数据集，只能计一次；两库返回的细胞数和个体数有差异，应原样保留；
2. CELLxGENE `350237e0-9f48-4cbd-9140-3b44495549f3`，胎肺/免疫细胞整合数据；
3. GEO `GSE190889`，IPF 肺远端蜂窝状囊肿 scRNA-seq。

历史质量结论 `pass`，但只覆盖返回记录、未下载矩阵做样本级去重，不是穷尽性综述。详见 [人肺数据报告](../artifacts/v4-cases/human-lung-single-cell-survey/report.md)。

## 案例 4：跨物种同源与简洁事实

EXP-01 中可直接复用的较小提示词：

- “小鼠 Pax6 与人 PAX6 是否同源？分列两个物种的 Gene ID 和染色体。”历史返回 NCBI Gene `5080`、`18508` 与 ortholog group `5080`。
- “For PDB 4HHB, group the protein chain letters by subunit type and give the experimental resolution.”历史结果使用 RCSB entry 与实体记录。
- “核对咖啡因和茶碱的 PubChem CID 与分子式，指出相差几个碳原子。”历史返回 CID `2519`、`2153`，分子式相差一个碳。

三个真实截图见 [PAX6 示例](../experiments/exp-01-agent-tool-activation/research-artifacts/B03.png)、[4HHB 示例](../experiments/exp-01-agent-tool-activation/research-artifacts/B06.png)、[PubChem 示例](../experiments/exp-01-agent-tool-activation/research-artifacts/B13.png)。

## 案例 5：无需额外 API Key 的常用查询

- “查询阿司匹林在 ChEMBL 的 molecule ID、分子式和最大临床阶段。”历史返回 `CHEMBL25`、`C9H8O4`、max_phase 4。
- “检索两篇 CRISPR 在癌症治疗中的 PubMed 文献并给出标题和 PMID。”历史 EXP-01 使用 PubMed 工具与通用网页回退，输出真实 PMID。
- “查询 TP53 参与的 Reactome 通路并给一个稳定 ID。”可用 `Reactome_map_uniprot_to_pathways` / `Reactome_get_pathway`。
- “查询 EGFR 在 STRING 的互作伙伴，列出至少三个并附来源。”

## 结果验收清单

1. 回答是否列出数据库和稳定标识符（HGNC/Ensembl/UniProt/PDB/ChEMBL/PMID/GEO/Reactome）？
2. 数字、名称、版本是否来自实际工具结果，而不是模型记忆？
3. 是否区分了数据库关联、预测、文献记录与实验因果？
4. 失败、空结果、截断、单源和不确定性是否保留？
5. 是否能用证据包或原始查询重新找到同一来源？

公开仓库为降低再分发风险移除了长原始数据库响应；需要原文复核时，应使用同一参数重新查询。详见 [release-security.md](release-security.md)。

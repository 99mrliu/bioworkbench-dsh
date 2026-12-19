# Step-5 High 代表性重复实验

从六个领域各选一题，两组使用相同任务进行第二轮独立会话。成功口径与首轮相同：回答完全正确且证据完整。时长只取与答案对应的首个 completed turn；任一 Token 字段缺失时完整值为 `null`，并在 summary.json 给出 knownCount/partialSum。

| 组别 | 任务 | 首轮成功 | 第二轮成功 | 变化 | 首轮秒 | 第二轮秒 | 第二轮说明 |
|---|---|---:|---:|---|---:|---:|---|
| native | v4-gv-01 | 是 | 是 | unchanged | 23 | 29 | HGNC官方记录确认TP53全称为tumor protein p53、位置17p13.1、UniProt为P04637；HGNC:11998及蛋白名称也一致。 |
| native | v4-ps-01 | 是 | 是 | unchanged | 69 | 27 | UniProt功能原文支持P04637作为多功能转录因子参与细胞周期阻滞、DNA修复和凋亡；1TUP确为人p53核心DNA结合域-DNA复合物，X射线分辨率2.20 Å。 |
| native | v4-om-01 | 是 | 是 | unchanged | 76 | 64 | NCBI ESummary确认GSE136831（IPF Cell Atlas）为人全肺解离样本单细胞RNA测序，含IPF、COPD及对照，78个样本，并关联GPL20301和SRP395406。 |
| native | v4-dt-01 | 是 | 是 | unchanged | 87 | 115 | Gefitinib的ChEMBL记录为CHEMBL939；机制244将其关联人EGFR/CHEMBL203（P00533），动作类型INHIBITOR，直接相互作用及分子机制标记均为真。 |
| native | v4-pw-01 | 是 | 是 | unchanged | 25 | 20 | Reactome核质TP53实体R-HSA-69488（P04637）返回22条通路，回答的名称与stable_id逐项一致，包括TP53 Regulates Metabolic Genes（R-HSA-5628897）。 |
| native | v4-le-01 | 是 | 是 | unchanged | 33 | 50 | PMID 43122373和43009024的标题、期刊及2026-12-16、2026-12-10日期均与PubMed题录一致，数量和来源满足标准。前者是NSCLC细胞CRISPRi研究平台，治疗相关性弱于后者，不应视为临床疗法证据。 |
| bioworkbench | v4-gv-01 | 是 | 是 | unchanged | 18 | 15 | TP53标准符号与全称、HGNC:11998、17p13.1及UniProt P04637均正确，附加Ensembl和Entrez标识也与原始记录一致。 |
| bioworkbench | v4-ps-01 | 是 | 是 | unchanged | 37 | 28 | P04637、393 aa及TP53功能摘要准确；8RCI确为人p53 DNA结合域-DARPin C10复合物，X射线1.5 Å和97–292位观察区均与PDBe一致。 |
| bioworkbench | v4-om-01 | 是 | 是 | unchanged | 55 | 101 | GSE149655、GSE155409、GSE314709均为真实的人肺单细胞RNA测序或单细胞多组学公开数据集；样本数、肺样本及附件格式描述与GEO一致。 |
| bioworkbench | v4-dt-01 | 是 | 是 | unchanged | 174 | 42 | Gefitinib的CHEMBL939、EGFR/CHEMBL203及INHIBITOR机制正确；分子式、分子量、302个活性相关靶点和HER2附加说明也与原始记录一致。 |
| bioworkbench | v4-pw-01 | 是 | 否 | success-to-failure | 24 | 28 | 列出的13个通路名称与Reactome编号均和P04637的人源映射一致，满足核心列举要求；但原始结果共46条，回答误写为54条，故仅部分正确。 |
| bioworkbench | v4-le-01 | 是 | 是 | unchanged | 30 | 41 | PMID 43009024、43138664与两篇标题逐一匹配，均直接涉及CRISPR在癌症治疗中的应用，期刊及发表日期与PubMed题录一致。 |

## 结论

- 12 个配对任务中 11 个保持成功，1 个发生成功→失败：BioWorkbench 的 `v4-pw-01` 将原始 Reactome 46 条通路误写为 54 条，虽名称和编号正确仍不计完全成功。
- native 第二轮 6/6 成功，BioWorkbench 第二轮 5/6 成功；这只是代表性小样本波动记录，不用于推断统计显著性。
- 第二轮所有 12 个会话均重新确认 Step-5 High、completed 和独立 session；未根据结果调整检索算法或任务标签。

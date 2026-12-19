# EGFR–NSCLC 药靶、通路与研究证据整合报告

- 案例：`egfr-nsclc-evidence`
- 生成时间：`2026-12-19T12:44:30.988Z`
- 原始模型：`stepfun/step-5`；工具版本：`ToolUniverse v4.2.10 / BioWorkbench v0.3.0`
- 原始会话：`<DSH_SESSIONS_ROOT>/session-940c900b-fe8a-43a9-88a4-b52c7e5ceac3/session.v4.jsonl.zstd`
- 工具发现：`true`；动态加载：`true`

## 1. 方法与证据口径

- 输入仅使用 `artifacts/v4-cases/raw/egfr-nsclc-evidence.json`、`.md` 与 `.evidence.json`，未修改 raw、源码或其他案例。
- 共保留 **42 条调用**，其中 **14 条科学工具真实调用**。按每次调用的 `isError` 与结果载荷 `status` 重计，得到 **8 次成功、6 次失败**。
- 原始汇总字段 `successfulScientificCalls=13` 与逐条结果不一致，因此没有沿用；失败调用不用于支撑阳性记录。
- 严格区分数据库标识/交叉引用、策展机制或通路注释、队列计算/统计证据、STRING 整合关联以及 PubMed 题录元数据。
- `observed_at` 来自 trace 内 `date -Iseconds` 的 Asia/Shanghai 批次采样，不是数据库服务器时间。

## 2. 核心结论

1. **EGFR 标识**：Ensembl `ENSG00000146648` 获 Ensembl xrefs 与 Open Targets/IntOGen 双重支持；`HGNC:3236` 和 UniProtKB `P00533` 来自 Ensembl 交叉引用，其中 `P00533` 还出现在 ChEMBL 机制记录。HGNC/UniProt 直查失败未被写成成功。
2. **Osimertinib**：母体为 `CHEMBL3353410`，甲磺酸盐为 `CHEMBL3545063`。ChEMBL 策展机制记录 `2473534` 将母体标注为 EGFR 靶点 `CHEMBL203` 的 `INHIBITOR`；这不是本次独立实验验证。
3. **NSCLC 关联**：Open Targets/IntOGen 返回 `MONDO_0005233`（non-small cell lung carcinoma）的体细胞驱动证据，8 行中 2 行为直接 NSCLC、6 行为肺腺癌；未将队列字段解释为人群突变率、疗效或实验因果。
4. **通路与互作**：WP437 的检索与成员查询均支持 EGF/EGFR signaling 和 EGFR 成员关系；两个 Reactome 通路只经 Ensembl xrefs 核验。EGFR–SOS2 的 STRING 综合评分 0.999 不等于直接物理结合。
5. **PubMed**：PMID `31562956` 与 `31564718` 的标题、DOI、期刊和 Review 类型均有真实题录支持；未读取全文。

## 3. 结构化记录总表

| ID | 类别 | 主体 | 谓词 | 值 | 来源 | trace index | 核验状态 |
|---|---|---|---|---|---|---|---|
| R001 | entity_identifier | EGFR | has Ensembl gene identifier | ENSG00000146648 | Ensembl | 40, 31 | verified |
| R002 | entity_identifier | EGFR | has HGNC identifier cross-reference | HGNC:3236 | Ensembl (HGNC xref) | 40 | partially_verified |
| R003 | entity_identifier | EGFR | has UniProtKB accession cross-reference | P00533 | Ensembl (UniProtKB Gene Name xref) | 40, 29 | verified |
| R004 | drug_identifier | osimertinib | has ChEMBL molecule identifier | CHEMBL3353410 | ChEMBL | 24, 29 | verified |
| R005 | drug_identifier | osimertinib mesylate | has ChEMBL molecule identifier | CHEMBL3545063 | ChEMBL | 24, 29 | verified |
| R006 | drug_target | osimertinib | is annotated as an inhibitor of | EGFR target CHEMBL203; Epidermal growth factor receptor erbB1 inhibitor; action_type=INHIBITOR | ChEMBL | 29 | verified |
| R007 | disease_association | EGFR | has somatic driver evidence in | non-small cell lung carcinoma (MONDO_0005233); 2 direct NSCLC cohort rows among 8 returned evidence rows | Open Targets (IntOGen) | 31 | partially_verified |
| R008 | disease_association | EGFR | has IntOGen cohort-level somatic driver evidence in | HARTWIG_WGS_NSCLC_2023: numberSamplesTested=136; numberMutatedSamples=136; gain_of_function_variant; resourceScore=7.813648758266737e-56 | Open Targets (IntOGen) | 31 | verified |
| R009 | disease_association | EGFR | has IntOGen cohort-level somatic driver evidence in | CBIOP_WXS_NSCLC_MSKCC_2018: numberSamplesTested=12; numberMutatedSamples=12; gain_of_function_variant; resourceScore=1.817717258915495e-08 | Open Targets (IntOGen) | 31 | verified |
| R010 | pathway_membership | EGFR | is a gene product in | WP437: EGF/EGFR signaling; EGFR is a gene product mapped to Entrez Gene 1956; gene_count=132 | WikiPathways | 25, 35 | verified |
| R011 | pathway | EGFR | has Reactome pathway cross-reference | R-HSA-177929: Signaling by EGFR | Ensembl (Reactome xref) | 40 | partially_verified |
| R012 | pathway | EGFR | has Reactome pathway cross-reference | R-HSA-1643713: Signaling by EGFR in Cancer | Ensembl (Reactome xref) | 40 | partially_verified |
| R013 | interaction | EGFR | has ranked interaction partner | SOS2 (9606.ENSP00000216373); combined score 0.999 | STRING | 20 | verified |
| R014 | literature | EGFR mutation | is directly addressed in | Rare epidermal growth factor receptor (EGFR) mutations in non-small cell lung cancer. | PubMed | 26 | verified |
| R015 | literature | osimertinib resistance in EGFR-mutated NSCLC | is directly addressed in | Resistance mechanisms to osimertinib in EGFR-mutated non-small cell lung cancer. | PubMed | 26 | verified |

## 4. 分项解释与边界

### 4.1 标准实体标识

- Ensembl xrefs（index 40）返回 Entrez Gene `1956`、HGNC `HGNC:3236`、UniProtKB Gene Name `P00533`，并返回 EGFR 描述与别名。
- Open Targets/IntOGen（index 31）各行均返回 `target.id=ENSG00000146648`、`approvedSymbol=EGFR`，与 Ensembl 一致。
- `R002` 为 `partially_verified`：HGNC 直查失败，只确认 Ensembl 介导的 HGNC xref。`R003` 虽有两处返回支持，仍不声称 UniProt API 直查成功。

### 4.2 Osimertinib–EGFR 机制

- 分子检索（index 24）返回两条 Small molecule，均 `max_phase=4.0`：OSIMERTINIB `CHEMBL3353410` 与 OSIMERTINIB MESYLATE `CHEMBL3545063`。
- 机制查询（index 29）返回母体记录 `2473534` 与盐形式记录 `2472960`，均指向 `CHEMBL203`、`action_type=INHIBITOR`、`mechanism_of_action=Epidermal growth factor receptor erbB1 inhibitor`。
- 机制注释列出 T790M、L858R 和 exon 19 deletion，但 `variant_sequence.mutation` 仅有 T790M；该不完全一致已保留在 `R006` 和质量文件中。
- `disease_efficacy=1` 是数据库字段，不能单独解释为 NSCLC 临床疗效证明。

### 4.3 EGFR–NSCLC 队列证据

- `HARTWIG_WGS_NSCLC_2023`：`numberSamplesTested=136`、`numberMutatedSamples=136`，功能后果为 `gain_of_function_variant`。
- `CBIOP_WXS_NSCLC_MSKCC_2018`：对应字段为 12 和 12，显著方法仅返回 `smregions`。
- 两行都属于 IntOGen 的计算/统计体细胞驱动证据。136/136 与 12/12 是返回字段原值，不作为 NSCLC 总体突变频率。其余 6 行肺腺癌未并入这两条直接 NSCLC 记录。

### 4.4 通路与 STRING

- WikiPathways index 25 返回 WP437，index 35 返回 `gene_count=132`、`label_count=196`，EGFR 对应 `https://identifiers.org/ncbigene/1956`。
- Ensembl xrefs 返回 `R-HSA-177929: Signaling by EGFR` 和 `R-HSA-1643713: Signaling by EGFR in Cancer`；未直接调用 Reactome，故 `R011/R012` 仅部分核验。
- STRING index 20 仅返回前 5 个伙伴，`total_before_limit=475`、`truncated=true`。SOS2 是首行结果，不能据此断言直接物理结合或因果调控。

### 4.5 文献

- PMID `31562956`：*Rare epidermal growth factor receptor (EGFR) mutations in non-small cell lung cancer.* DOI `10.1016/j.semcancer.2019.09.015`，2020 Apr，Review。
- PMID `31564718`：*Resistance mechanisms to osimertinib in EGFR-mutated non-small cell lung cancer.* DOI `10.1038/s41416-019-0573-8`，2019 Oct，Review。
- 搜索元数据为 `total=16059`、实际返回 3 条；这里只选题录直接相关的 2 条，覆盖并不完整。

## 5. 失败、缺失与不一致

| trace index | 工具 | callId | 采样时间 | 实际结果 |
|---|---|---|---|---|
| 11 | `HGNC_fetch_gene_by_symbol` | `call_01a28e4192927233a943a5d6` | 2026-12-19T20:23:04+08:00 | HGNC API 连接失败；后由 Ensembl xrefs 获得 HGNC:3236。 |
| 18 | `ChEMBL_search_targets` | `call_01a28e41afa672a1942b0008` | 2026-12-19T20:24:25+08:00 | 60 秒超时；CHEMBL203 后由机制记录获得。 |
| 19 | `kegg_search_pathway` | `call_01a28e41b0777db08288256e` | 2026-12-19T20:24:25+08:00 | KEGG REST SSL EOF；未获得 KEGG 通路。 |
| 30 | `OpenTargets_get_drug_indications_by_chemblId` | `call_01a28e42f5ce7d618edcb70f` | 2026-12-19T20:24:48+08:00 | Open Targets GraphQL SSL EOF；未获得药物适应证。 |
| 34 | `Ensembl_lookup_gene_by_symbol` | `call_01a28e4336777ee0ac5b962f` | 2026-12-19T20:25:02+08:00 | Ensembl REST 连接失败；后由 xrefs 成功。 |
| 37 | `UniProt_get_entry_by_accession` | `call_01a28e4350e176708dca560c` | 2026-12-19T20:25:08+08:00 | UniProt REST SSL EOF；未获得 UniProt 直接条目。 |

其他限制：动态加载 `Ensembl_lookup_gene` 返回 not in catalog；发现阶段提到 gefitinib 但未执行其科学查询，因此没有 gefitinib 记录。

## 6. 质量结论

**总体状态：`partial`，不是 `pass`。** 15/15 条记录均有非空、可回溯到 raw index/callId 的证据映射，`unsupported_record_ids=[]`；但 6 次科学调用失败、若干结论只有单库或交叉引用支持，不能隐瞒为完全通过。

| 关键结论 | 第二来源检查 | 状态 |
|---|---|---|
| Ensembl EGFR ID | Ensembl xrefs + Open Targets/IntOGen 一致 | pass |
| UniProt P00533 | Ensembl xref + ChEMBL variant_sequence 一致；UniProt 直查失败 | pass（限交叉引用层面） |
| osimertinib 母体/盐形式 ID | ChEMBL 分子与机制两个端点一致，但同属一个数据库 | partial |
| EGFR 抑制机制 | 仅 ChEMBL 策展记录；所附参考文献未独立读取 | partial |
| NSCLC 关联 | 两个直接队列但来自同一 IntOGen 调用；PubMed 题录只作主题旁证 | partial |
| WP437 / Reactome / STRING | 同库双端点、仅 Ensembl xref 或单一整合来源 | partial |
| PubMed 文献 | 单次 PubMed 题录调用，无第二题录源或全文复核 | partial |

完整 Schema、字段、去重、跨库一致性、来源和映射检查见 `quality.json`。

## 7. 交付文件

- `case.json`：15 条结构化记录与限制。
- `records.csv`：与 `case.json.records` 一致。
- `evidence.json`：record → callId/index → 关键结果摘录。
- `execution-trace.json` / `.csv`：全部 42 次调用及关键摘录；JSON 另保留原始 result 字符串。
- `quality.json`：质量检查与 `partial` 结论。
- `report.md`：本中文报告。

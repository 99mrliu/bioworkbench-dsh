# 人类肺组织公开单细胞转录组数据集调查

- case_id：`human-lung-single-cell-survey`
- 产物生成时间：2026-12-19T20:37:33+08:00
- 原始模型：`stepfun/step-5`
- 原始工具版本：`ToolUniverse v4.2.10 / BioWorkbench v0.3.0`（按 raw evidence 原样保留）
- 原始会话：`<DSH_SESSIONS_ROOT>/session-7536b905-c51b-43fd-9b06-6b0a0f6642e0/session.v4.jsonl.zstd`

## 1. 审核结论

**严格核心计数为 3 个真实、互不重复的人肺 scRNA-seq 数据集，质量状态为 pass。** 三类合格条件——人类、肺组织关系、scRNA-seq/snRNA-seq——均逐项由原始工具返回支持；核心集合中没有 bulk、其他物种、其他组织或单纯类器官数据集。

实际使用了 **CELLxGENE Discovery 与 NCBI GEO 两类来源**。`GSE227136` 与 CELLxGENE dataset `f14bc322-1322-4184-8d16-409557525ea5` 由 CELLxGENE 的 `RAW_DATA` 链接直接关联，属于同一逻辑数据集，**只计一次**，不是两个目标。

本审核没有直接沿用原始回答的“4 个目标”：混合鼻/气道且整合 49 个来源数据集的 HLCA full 不进入严格核心计数；改从同一原始 trace 的 GEO 检索结果中纳入证据直接的 `GSE190889`。这不是新增网络检索，也不是凭既有知识补数。

原始会话共 31 个调用事件，其中数据库/科学工具调用 17 次，未超过 24 次限制；工具发现、动态加载、状态、todo 和本地时间调用也全部收录在 `execution-trace.json/.csv`。科学调用的实际观察区间为 2026-12-19T12:26:38.594Z 至 2026-12-19T12:28:48.349Z。

## 2. 合格数据集

| 核心编号 | 稳定标识与来源 | 标题 | 物种与肺组织关系 | 类型 | 实际返回的平台 | 实际返回的规模 | PMID / DOI |
|---|---|---|---|---|---|---|---|
| 1 | [GEO GSE227136](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE227136)；[CELLxGENE f14bc322-…](https://cellxgene.cziscience.com/e/f14bc322-1322-4184-8d16-409557525ea5.cxg/) | CELLxGENE：Single-cell RNA-seq analysis of Interstitial Lung Disease (ILD) subtypes；GEO：Cell type-specific and disease-associated eQTL in the human lung | 两库均为 `Homo sapiens`；CELLxGENE 组织仅 `lung`，GEO 摘要明确 `primary human lung tissue` | scRNA-seq | CELLxGENE：10x 5' v1、10x 5' v2；GEO：GPL `24676`，平台名称未返回 | CELLxGENE：471,905 cells、描述为 114 人；GEO：475,047 cells、116 人、127 GSM | PMID `36993211`、`38548990`、`42231150`；DOI `10.1038/s41588-024-01702-0` |
| 2 | [CELLxGENE 350237e0-…](https://cellxgene.cziscience.com/e/350237e0-9f48-4cbd-9140-3b44495549f3.cxg/) | Fetal lung + Pan-fetal immune | `Homo sapiens` / NCBITaxon:9606；dataset 组织仅 `lung` / UBERON:0002048；描述明确为人胚胎及胎肺 | scRNA-seq；`is_primary_data=[true,false]`，含整合数据 | 10x 3' v2、10x 5' transcription profiling、10x 5' v1 | 670,749 cells；供体数未返回 | PMID 未返回；DOI `10.1126/sciimmunol.adf9988` |
| 3 | [GEO GSE190889](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE190889) | Single cell RNA Sequencing Identifies G-protein Coupled Receptor 87 as a Basal Cell Marker Expressed in Distal Honeycomb Cysts in Idiopathic Pulmonary Fibrosis | `Homo sapiens`；标题和摘要明确 IPF lung、distal honeycomb cysts，样本为 IPF/Control | scRNA-seq | 未返回 | 6 GSM（`samples_returned=6`、未截断）；细胞数未返回 | PMID `35604813`；DOI 未返回 |

### 2.1 逐项合格性核验

1. **GSE227136 / CELLxGENE f14bc322-…**
   - 人类：CELLxGENE 返回 `Homo sapiens`、NCBITaxon:9606；GEO 返回 `taxon=Homo sapiens`。
   - 肺：CELLxGENE dataset 仅标 `lung`；GEO 摘要直接写明来自原代人肺组织。
   - 单细胞：CELLxGENE 标题为 single-cell RNA-seq，GEO 摘要明确使用 scRNA-seq。
   - 跨库：CELLxGENE `RAW_DATA` 链接为 GSE227136。两库的标题、细胞数（471,905 vs 475,047）和个体数（114 vs 116）不一致；本报告不合并、平均或擅自解释这些数字，差异不影响“人肺 scRNA-seq”的类别判定。
2. **CELLxGENE 350237e0-…**
   - 人类与肺：dataset 返回 `Homo sapiens` 和唯一组织标签 `lung`；collection 描述明确研究 human embryonic and fetal lung immune cells。
   - 单细胞：同一描述明确使用 scRNA-seq。
   - 范围：这是含整合成分的数据对象，不能把 670,749 解释为供体数；供体数保持缺失。返回的 `E-MTAB-11528` 只是 RAW_DATA 链接，未独立查询 BioStudies，也不另计一个目标。
3. **GSE190889**
   - 人类：GEO 检索条目返回 `organism=Homo sapiens`。
   - 肺：标题直接定位 IPF 的 distal honeycomb cysts，摘要明确 IPF 是肺疾病并讨论 IPF lung；6 个样本标题分别为 IPF 或 Control。
   - 单细胞：标题直接写 `Single cell RNA Sequencing`。
   - 证据边界：本案例只取得 GEO 检索级元数据，未获得该 accession 的二次 ESummary 详情；平台、细胞数和 DOI 均不补写。

## 3. 真实查询参数、时间与证据定位

以下时间均为 raw trace 的 `observedAt`，不是估计区间。完整结果仍保存在 raw evidence；逐记录关键摘录见 `evidence.json`。

| 数据集 | 工具与真实参数 | observed_at | callId |
|---|---|---|---|
| GSE227136 / f14bc322-… | `CxGDisc_get_collection({"collection_id":"07e12576-b41b-4350-adfc-059bfc4328ea"})` | 2026-12-19T12:28:01.060Z | `call_01a28e45eed57071926d7ec4` |
| GSE227136 | `geo_get_dataset_info({"dataset_id":"GSE227136"})` | 2026-12-19T12:28:36.749Z | `call_01a28e46768e79e084d7a998` |
| 350237e0-… | `CxGDisc_get_collection({"collection_id":"ec329aed-22bc-4d6e-8935-8282dcb1acac"})` | 2026-12-19T12:28:17.716Z | `call_01a28e46389a70c09cb9baec` |
| GSE190889 | `GEO_search_rnaseq_datasets({"organism":"Homo sapiens","query":"interstitial lung disease single-cell RNA-seq subtypes","limit":15})` | 2026-12-19T12:28:34.491Z | `call_01a28e4675a47e539d43a72f` |

发现阶段实际执行了 `bioworkbench_find_tools`，动态加载阶段实际执行了三次 `bioworkbench_load_tools`；因此 `discovery_used=true`、`dynamic_load_used=true`。

## 4. 确定排除或保守未计数的候选

“保守未计数”表示记录可能含合格的人肺单细胞成分，但本案例不利用混合设计或整合重叠来扩充核心数量；不等于断言该记录没有任何肺数据。

| 候选 | 处理 | 核验理由与证据 |
|---|---|---|
| CELLxGENE `9f222629-9e39-47d0-b83f-e08d610c7479`（HLCA full） | 保守未计数 | 同时含 `lung`、`lung parenchyma`、`nose`、`respiratory airway`；描述为 49 个来源数据集的整合图谱。严格核心避免混入其他组织及潜在来源重叠。call `call_01a28e45efbe7751b11bbf1a`。 |
| CELLxGENE `066943a2-fdac-4b29-b348-40cede398e4e`（HLCA core） | 保守未计数 | 含 `lung parenchyma`、`nose`、`respiratory airway`，`is_primary_data=[false]`；与 HLCA 整合体系重叠。call `call_01a28e45efbe7751b11bbf1a`。 |
| CELLxGENE `f72958f5-7f42-4ebb-98da-445b0c6de516`（Azimuth Human - Lung v2 HLCA） | 保守未计数 | collection 明确为整合/映射数据，dataset `is_primary_data=[false]`，组织含鼻和气道；不作为独立原始研究凑数。call `call_01a28e45ee1b7f40a047856d`。 |
| `GSE143706` | 保守未计数 | 标题和摘要确有人正常/IPF airway/lung scRNA-seq，但摘要同时涉及 organoid 和 ALI cultures；13 是 series 总 GSM 数，未逐样本证明均为原代肺组织。call `call_01a28e46ae7a73b1a83edef7`。 |
| `GSE274199` | 保守未计数 | 摘要确有 freshly collected lung tissue 的 scRNA-seq，但 69 个 GSM 混合 RNA、TCR、BCR、ATAC 等，GPL 为 `34281;24676`；不将 series 总数当作纯 scRNA-seq 样本数。call `call_01a28e46aed879c3964e28ab`。 |
| `GSE137026` | 排除 | 摘要明确是体外 invasive/non-invasive lung fibroblast assay，不作为原代肺组织核心数据。call `call_01a28e4675a47e539d43a72f`。 |
| `GSE303413` | 排除 | 标题明确 `[bulk RNA-seq]`，摘要明确 bulk RNA sequencing。call `call_01a28e46398174508085948d`。 |
| `GSE352100` | 排除 | 返回样本标题为 human midbrain single-nucleus RNA seq，属于中脑而非肺。call `call_01a28e44b66575a182b3878f`。 |
| `GSE313903` | 排除 | `organism=Homo sapiens; Mus musculus`，为人/小鼠混合设计，不作为纯人类目标。call `call_01a28e46398174508085948d`。 |
| `GSE246650` | 排除 | 标题为人 iPSC 衍生 respiratory organoids，不是原代肺组织。call `call_01a28e46398174508085948d`。 |
| `GSE310318` | 排除 | 标题和摘要均为 human iPSC-derived lung organoids 的 scRNA-seq，不计为原代肺组织。call `call_01a28e46398174508085948d`。 |

## 5. 缺失、不确定性与失败调用

- `GSE227136`：GEO 的 `platformtitle` 为空，所以仅保留 GPL `24676`；平台可读名称缺失。三个 PMID 与各分析批次的一一对应关系未逐篇核验。
- 胎肺 dataset：供体数、PMID 未返回；`E-MTAB-11528` 未做第二来源独立验证。
- `GSE190889`：平台、细胞数、DOI 未返回；只有检索级 GEO 证据。`null` 均表示本次响应未返回，不表示现实世界中不存在。
- SCXA `SCXA_list_experiments` 超时；HCA `hca_search_projects` 返回 SSL 错误；两个复杂 GEO 查询失败；`GEO_get_dataset_details` 对 227136 和 274199 返回 not found。这些调用未提供目标事实证据，但完整保留在执行轨迹。
- CELLxGENE 只检查 124 个肺匹配中的前 30 个，本调查不是穷尽性系统综述。
- 去重覆盖 accession、稳定 ID 和已返回的跨库 RAW_DATA 别名；未下载矩阵或逐样本数据，不能声称排除了所有整合数据之间潜在的样本级重叠。

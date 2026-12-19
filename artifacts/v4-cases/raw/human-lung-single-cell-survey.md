# 人类肺组织公开单细胞/单核 RNA-seq 数据集调查报告

## 1. 调查方法与执行情况

- **实际执行数据库调用：17 次**，包括失败调用，未超过 24 次限制；工具发现、状态检查和动态加载不计入数据库调用。
- 使用 BioWorkbench 的 `bioworkbench_status → bioworkbench_find_tools → bioworkbench_load_tools → 执行工具` 流程。
- **取得有效数据的两类独立来源**：
  1. **CELLxGENE Discovery**：数据集检索及 collection 元数据。
  2. **NCBI GEO**：RNA-seq 检索及 GEO ESummary 详情。
- 另外尝试了 **Single Cell Expression Atlas** 和 **Human Cell Atlas**，但分别超时和 SSL 连接失败，因此没有将它们返回的内容作为证据。
- 实际观察时间范围：**2026-12-19 20:26:21–20:28:49，Asia/Shanghai（UTC+08:00）**。早期批量查询只能可靠定位到该时间区间，未伪造逐秒时间。

## 2. 目标数据集概览

共确认 **4 个 accession/稳定 ID 互不重复** 的数据集；全部为 *Homo sapiens*，且具有实际肺组织、肺实质或人气道样本关系。没有把 bulk RNA-seq、其他物种、其他组织或类器官数据集计入这 4 个目标。

| # | 数据集 | 稳定标识 | 肺组织关系 | 单细胞类型 | 实际返回的平台/规模 | 实际返回文献 |
|---|---|---|---|---|---|---|
| 1 | The integrated Human Lung Cell Atlas — full | CELLxGENE dataset `9f222629-9e39-47d0-b83f-e08d610c7479` | 肺、肺实质、鼻、呼吸道；**非肺独占** | scRNA-seq 整合图谱 | 2,282,447 cells；collection 描述为 486 个个体、49 个数据集；10x 3′ v1/v2/v3、10x 5′ v1/v2、Drop-seq、Seq-Well | DOI `10.1038/s41591-023-02327-2`；PMID 未返回 |
| 2 | Single-cell RNA-seq analysis of Interstitial Lung Disease (ILD) subtypes | CELLxGENE dataset `f14bc322-1322-4184-8d16-409557525ea5`；GEO `GSE227136` | 原代人类肺组织，包括肺纤维化及正常对照 | scRNA-seq | CELLxGENE：471,905 cells、114 个体；10x 5′ v1/v2。GEO：475,047 cells、116 个体、127 个 GSM；GPL24676 | DOI `10.1038/s41588-024-01702-0`；GEO PMIDs：`36993211`、`38548990`、`42231150` |
| 3 | Fetal lung + Pan-fetal immune | CELLxGENE dataset `350237e0-9f48-4cbd-9140-3b44495549f3` | 胎肺；collection 组织标签仅为 lung | scRNA-seq，含整合数据 | 670,749 cells；10x 3′ v2、10x 5′ v1、10x 5′ transcription profiling；供体数未返回 | DOI `10.1126/sciimmunol.adf9988`；PMID 未返回 |
| 4 | Single cell reconstruction of human basal cell diversity in normal and IPF lung (single-cell RNAseq) | GEO `GSE143706` | 正常及 IPF 人气道/肺；摘要还涉及 organoid 和 ALI 培养 | scRNA-seq | 13 个 GSM；GPL24676；细胞数未返回 | PMIDs：`32991815`、`32692579`；DOI 未返回 |

> “互不重复”在这里指稳定 accession/dataset ID 不重复。HLCA 等整合图谱可能包含与其他研究重叠的来源数据，**样本层面的完全互斥性未能核验**。

## 3. 逐项证据、查询参数与观察时间

### 3.1 The integrated Human Lung Cell Atlas — full

- **来源**：[CELLxGENE Explorer](https://cellxgene.cziscience.com/e/9f222629-9e39-47d0-b83f-e08d610c7479.cxg/)；[CELLxGENE collection](https://cellxgene.cziscience.com/collections/6f6d381a-7701-4781-935c-db10d30de293)
- **species**：`Homo sapiens`，NCBITaxon:9606。
- **肺组织关系**：实际返回组织为 `lung`、`lung parenchyma`、`nose`、`respiratory airway`。Collection 描述其为 respiratory tract 单细胞参考图谱，因此不能表述为“仅肺组织”。
- **类型判定**：collection 描述明确写有 “integrated single-cell reference atlas”；所选 full 数据集的 assays 为单细胞/液滴平台。判为 **scRNA-seq 整合图谱**，不是 snRNA-seq 专属数据集。
- **平台**：`10x 3' v1`、`10x 3' v2`、`10x 3' v3`、`10x 5' v1`、`10x 5' v2`、`Drop-seq`、`Seq-Well`。
- **规模**：dataset `cell_count=2282447`；collection 描述为超过 200 万细胞、486 个个体、49 个数据集。后者是 collection 描述，不等同于对 486 个个体逐一复核。
- **文献**：DOI `10.1038/s41591-023-02327-2`，期刊 *Nature Medicine*，2023 年。PMID 未由工具返回。
- **查询工具与参数**：
  - 发现：`CxGDisc_search_datasets({"tissue":"lung","organism":"Homo sapiens","limit":30})`
  - 详情：`CxGDisc_get_collection({"collection_id":"6f6d381a-7701-4781-935c-db10d30de293"})`
- **实际观察时间**：2026-12-19 20:26:21–20:28:49 +08:00。
- **待核验**：未独立检查每个来源 study 的样本清单；PMID 缺失。

### 3.2 Single-cell RNA-seq analysis of Interstitial Lung Disease (ILD) subtypes

- **来源**：
  - [CELLxGENE Explorer](https://cellxgene.cziscience.com/e/f14bc322-1322-4184-8d16-409557525ea5.cxg/)
  - [CELLxGENE collection](https://cellxgene.cziscience.com/collections/07e12576-b41b-4350-adfc-059bfc4328ea)
  - [GEO GSE227136](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE227136)
- **species**：`Homo sapiens`。
- **肺组织关系**：CELLxGENE 仅返回 `lung`；GEO 摘要明确为 primary human lung tissue，包含健康对照和肺纤维化患者。
- **类型**：标题和摘要均明确为 scRNA-seq。
- **CELLxGENE 实际返回**：
  - 471,905 cells。
  - collection 描述：114 个体，其中 66 例 ILD、48 例 unaffected donors。
  - assays：`10x 5' v1`、`10x 5' v2`。
  - DOI：`10.1038/s41588-024-01702-0`，*Nature Genetics*，2024。
  - RAW DATA 链接直接指向 `GSE227136`。
- **GEO 实际返回**：
  - 标题：**Cell type-specific and disease-associated eQTL in the human lung**。
  - 475,047 cells、116 个体，其中 67 例 PF、49 例 unaffected donors。
  - `n_samples=127`；GPL `24676`；BioProject `PRJNA945854`。
  - PMIDs：`36993211`、`38548990`、`42231150`。
- **交叉核验差异**：两库通过 `GSE227136` 建立关联，但标题、细胞数（471,905 vs 475,047）和个体数（114 vs 116）不一致。可能对应不同版本或不同统计口径，**本报告不合并这些数字，也不擅自解释差异**。
- **查询工具与参数**：
  - `CxGDisc_get_collection({"collection_id":"07e12576-b41b-4350-adfc-059bfc4328ea"})`
  - `geo_get_dataset_info({"dataset_id":"GSE227136"})`
- **实际观察时间**：2026-12-19 20:26:21–20:28:49 +08:00。
- **待核验**：GEO 的 GPL24676 仅返回平台代码，**具体平台名称待核验**；三个 PMID 与各分析批次的一一对应关系未核验。

### 3.3 Fetal lung + Pan-fetal immune

- **来源**：
  - [CELLxGENE Explorer](https://cellxgene.cziscience.com/e/350237e0-9f48-4cbd-9140-3b44495549f3.cxg/)
  - [CELLxGENE collection](https://cellxgene.cziscience.com/collections/ec329aed-22bc-4d6e-8935-8282dcb1acac)
  - collection 返回的原始数据链接：[EBI BioStudies E-MTAB-11528](https://www.ebi.ac.uk/biostudies/arrayexpress/studies/E-MTAB-11528)
- **species**：`Homo sapiens`。
- **肺组织关系**：dataset 与 collection 的组织标签均为 `lung`；description 明确研究 human embryonic and fetal lung immune cells，因此符合胎肺组织关系。
- **类型**：description 明确使用 scRNA-seq；所选 dataset 为整合结果，`is_primary_data=[true,false]`，不应简单视为单一原始研究。
- **平台**：`10x 3' v2`、`10x 5' v1`、`10x 5' transcription profiling`。
- **规模**：670,749 cells；供体数未返回。
- **文献**：DOI `10.1126/sciimmunol.adf9988`，*Science Immunology*，2023。PMID 未返回。
- **查询工具与参数**：`CxGDisc_get_collection({"collection_id":"ec329aed-22bc-4d6e-8935-8282dcb1acac"})`
- **实际观察时间**：2026-12-19 20:26:21–20:28:49 +08:00。
- **待核验**：供体数、各平台对应的具体样本数，以及 PMID 均缺失或待核验。

### 3.4 Single cell reconstruction of human basal cell diversity in normal and IPF lung

- **来源**：[GEO GSE143706](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE143706)
- **species**：`Homo sapiens`。
- **肺组织关系**：标题和摘要明确为 normal and IPF human airway/lung；摘要同时提到 organoid 和 ALI cultures，因此不能把全部样本都归为原代肺组织。
- **类型**：标题明确为 single-cell RNAseq。
- **规模**：GEO 返回 13 个 GSM。该数字是 series 总样本数，**不是已确认的 13 个原代肺组织样本**。
- **平台**：GPL `24676`；具体平台名称未返回，**待核验**。
- **文献**：PMIDs `32991815`、`32692579`；DOI 未返回。
- **其他标识**：BioProject `PRJNA601420`；SRA study `SRP242030`。
- **查询工具与参数**：
  - 发现：`GEO_search_rnaseq_datasets({"organism":"Homo sapiens","query":"interstitial lung disease single-cell RNA-seq subtypes","limit":15})`
  - 详情：`geo_get_dataset_info({"dataset_id":"GSE143706"})`
- **实际观察时间**：2026-12-19 20:26:21–20:28:49 +08:00。
- **待核验**：具体平台名称、细胞总数、原代组织与 organoid/ALI 样本的分别数量、DOI。

## 4. 未计入目标的数据及原因

以下均为实际检索返回，但未计入三个以上目标：

- `GSE303413`：标题明确含 **bulk RNA-seq**，排除。
- `GSE352100`：样本标题为 human midbrain single-nucleus RNA seq，属于脑组织，排除。
- `GSE313903`：物种为 `Homo sapiens; Mus musculus`，且返回样本包括 BEAS-2B、小鼠肺组织等混合设计，不能作为纯人类肺组织目标。
- `GSE246650`、`GSE310318`：为人iPSC衍生呼吸/肺类器官，非原代肺组织，未计入。
- `GSE274199`：确有 freshly collected human lung tissue 的 scRNA-seq 描述，但 69 个 GSM 同时包含 RNA、TCR、BCR 和 ATAC；本次未将其列为主要目标，以避免把混合模态样本数误写成纯 scRNA-seq 样本数。

## 5. 调用与失败记录

| 数据库调用 | 工具 | 结果 |
|---|---|---|
| 1 | `CxGDisc_search_datasets` | 成功，返回 124 个匹配中的前 30 个 |
| 2 | `GEO_search_rnaseq_datasets` | 成功，但宽泛查询含大量非肺组织记录 |
| 3 | `SCXA_list_experiments` | 60 秒超时 |
| 4 | `hca_search_projects` | SSL `UNEXPECTED_EOF_WHILE_READING` |
| 5–6 | GEO 两种检索工具，复杂字段查询 | API 连接失败 |
| 7–9 | `CxGDisc_get_collection` × 3 | HLCA、ILD、integrated HLCA collection 成功 |
| 10 | `GEO_get_dataset_details` | GSE227136 返回 not found |
| 11 | `CxGDisc_get_collection` | fetal lung collection 成功 |
| 12 | `GEO_search_rnaseq_datasets` | 简化查询成功 |
| 13 | `GEO_get_dataset_details` | GSE274199 返回 not found |
| 14 | `GEO_search_rnaseq_datasets` | ILD 查询成功，发现 GSE143706 等 |
| 15–17 | `geo_get_dataset_info` × 3 | GSE227136、GSE143706、GSE274199 均成功 |

## 6. 主要局限

1. 单细胞数据检索不是穷尽性系统综述：CELLxGENE 仅检查了匹配结果第一页，再针对候选 collection 深入查询。
2. HLCA 为整合图谱，可能与其他图谱共享来源研究；本报告只能保证 dataset ID 不重复。
3. ILD 的 CELLxGENE 与 GEO 元数据存在数量差异，未获得版本级解释。
4. GEO 详情只返回 GPL 代码，未返回可读平台名称；相关平台名称标为待核验。
5. HLCA 和 fetal lung dataset 的 PMID 未由实际工具结果返回，不能凭标题或 DOI 推断。
6. SCXA 与 HCA 未能取得有效数据，因此结论只依赖 CELLxGENE 和 GEO 两类独立来源。
7. 未下载表达矩阵、逐样本 GSM 元数据或原始文章全文；组织、平台和文献信息均限于实际返回的数据库元数据。

## 7. 合法 JSON 证据记录

```json
{
  "case_id": "human-lung-single-cell-survey",
  "records": [
    {
      "category": "dataset",
      "subject": "The integrated Human Lung Cell Atlas — full",
      "predicate": "核心元数据",
      "value": {
        "title": "An integrated cell atlas of the human lung in health and disease (full)",
        "species": "Homo sapiens",
        "organism_id": "NCBITaxon:9606",
        "tissues": ["lung", "lung parenchyma", "nose", "respiratory airway"],
        "modality": "single-cell RNA-seq integrated atlas"
      },
      "source_database": "CELLxGENE Discovery",
      "source_identifier": "9f222629-9e39-47d0-b83f-e08d610c7479",
      "evidence_type": "database_metadata",
      "source_url": "https://cellxgene.cziscience.com/e/9f222629-9e39-47d0-b83f-e08d610c7479.cxg/",
      "query_tool": "CxGDisc_get_collection",
      "query_parameters": {
        "collection_id": "6f6d381a-7701-4781-935c-db10d30de293"
      },
      "observed_at": "2026-12-19T20:26:21+08:00/2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "非肺独占数据集；包含鼻和呼吸道。单细胞类型由collection描述中的single-cell reference atlas及返回的assay支持。"
    },
    {
      "category": "dataset",
      "subject": "The integrated Human Lung Cell Atlas — full",
      "predicate": "assays",
      "value": ["10x 3' v1", "10x 3' v2", "10x 3' v3", "10x 5' v1", "10x 5' v2", "Drop-seq", "Seq-Well"],
      "source_database": "CELLxGENE Discovery",
      "source_identifier": "9f222629-9e39-47d0-b83f-e08d610c7479",
      "evidence_type": "database_metadata",
      "source_url": "https://cellxgene.cziscience.com/collections/6f6d381a-7701-4781-935c-db10d30de293",
      "query_tool": "CxGDisc_get_collection",
      "query_parameters": {
        "collection_id": "6f6d381a-7701-4781-935c-db10d30de293"
      },
      "observed_at": "2026-12-19T20:26:21+08:00/2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "平台名称按数据库返回原样记录。"
    },
    {
      "category": "dataset",
      "subject": "The integrated Human Lung Cell Atlas — full",
      "predicate": "scale",
      "value": {
        "cell_count": 2282447,
        "individual_count_from_collection_description": 486,
        "source_dataset_count_from_collection_description": 49
      },
      "source_database": "CELLxGENE Discovery",
      "source_identifier": "9f222629-9e39-47d0-b83f-e08d610c7479",
      "evidence_type": "database_metadata_and_description",
      "source_url": "https://cellxgene.cziscience.com/collections/6f6d381a-7701-4781-935c-db10d30de293",
      "query_tool": "CxGDisc_get_collection",
      "query_parameters": {
        "collection_id": "6f6d381a-7701-4781-935c-db10d30de293"
      },
      "observed_at": "2026-12-19T20:26:21+08:00/2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "cell_count来自dataset字段；个体数和来源数据集数来自collection描述，未逐样本复核。"
    },
    {
      "category": "publication",
      "subject": "The integrated Human Lung Cell Atlas — full",
      "predicate": "DOI",
      "value": "10.1038/s41591-023-02327-2",
      "source_database": "CELLxGENE Discovery",
      "source_identifier": "6f6d381a-7701-4781-935c-db10d30de293",
      "evidence_type": "database_metadata",
      "source_url": "https://cellxgene.cziscience.com/collections/6f6d381a-7701-4781-935c-db10d30de293",
      "query_tool": "CxGDisc_get_collection",
      "query_parameters": {
        "collection_id": "6f6d381a-7701-4781-935c-db10d30de293"
      },
      "observed_at": "2026-12-19T20:26:21+08:00/2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "期刊Nature Medicine，年份2023；PMID未由工具返回。"
    },
    {
      "category": "dataset",
      "subject": "Single-cell RNA-seq analysis of Interstitial Lung Disease (ILD) subtypes",
      "predicate": "核心元数据",
      "value": {
        "title": "Single-cell RNA-seq analysis of Interstitial Lung Disease (ILD) subtypes",
        "species": "Homo sapiens",
        "organism_id": "NCBITaxon:9606",
        "tissues": ["lung"],
        "modality": "single-cell RNA-seq"
      },
      "source_database": "CELLxGENE Discovery",
      "source_identifier": "f14bc322-1322-4184-8d16-409557525ea5",
      "evidence_type": "database_metadata",
      "source_url": "https://cellxgene.cziscience.com/e/f14bc322-1322-4184-8d16-409557525ea5.cxg/",
      "query_tool": "CxGDisc_get_collection",
      "query_parameters": {
        "collection_id": "07e12576-b41b-4350-adfc-059bfc4328ea"
      },
      "observed_at": "2026-12-19T20:26:21+08:00/2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "组织标签仅为lung；标题明确为single-cell RNA-seq。"
    },
    {
      "category": "dataset",
      "subject": "Single-cell RNA-seq analysis of Interstitial Lung Disease (ILD) subtypes",
      "predicate": "assays",
      "value": ["10x 5' v1", "10x 5' v2"],
      "source_database": "CELLxGENE Discovery",
      "source_identifier": "f14bc322-1322-4184-8d16-409557525ea5",
      "evidence_type": "database_metadata",
      "source_url": "https://cellxgene.cziscience.com/collections/07e12576-b41b-4350-adfc-059bfc4328ea",
      "query_tool": "CxGDisc_get_collection",
      "query_parameters": {
        "collection_id": "07e12576-b41b-4350-adfc-059bfc4328ea"
      },
      "observed_at": "2026-12-19T20:26:21+08:00/2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "平台名称按数据库返回原样记录。"
    },
    {
      "category": "dataset",
      "subject": "Single-cell RNA-seq analysis of Interstitial Lung Disease (ILD) subtypes",
      "predicate": "CELLxGENE_scale",
      "value": {
        "cell_count": 471905,
        "individual_count_from_description": 114,
        "ILD_individuals_from_description": 66,
        "unaffected_donors_from_description": 48
      },
      "source_database": "CELLxGENE Discovery",
      "source_identifier": "f14bc322-1322-4184-8d16-409557525ea5",
      "evidence_type": "database_metadata_and_description",
      "source_url": "https://cellxgene.cziscience.com/collections/07e12576-b41b-4350-adfc-059bfc4328ea",
      "query_tool": "CxGDisc_get_collection",
      "query_parameters": {
        "collection_id": "07e12576-b41b-4350-adfc-059bfc4328ea"
      },
      "observed_at": "2026-12-19T20:26:21+08:00/2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "这些数字与GEO返回值不同，未作合并。"
    },
    {
      "category": "publication",
      "subject": "Single-cell RNA-seq analysis of Interstitial Lung Disease (ILD) subtypes",
      "predicate": "DOI",
      "value": "10.1038/s41588-024-01702-0",
      "source_database": "CELLxGENE Discovery",
      "source_identifier": "07e12576-b41b-4350-adfc-059bfc4328ea",
      "evidence_type": "database_metadata",
      "source_url": "https://cellxgene.cziscience.com/collections/07e12576-b41b-4350-adfc-059bfc4328ea",
      "query_tool": "CxGDisc_get_collection",
      "query_parameters": {
        "collection_id": "07e12576-b41b-4350-adfc-059bfc4328ea"
      },
      "observed_at": "2026-12-19T20:26:21+08:00/2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "期刊Nature Genetics，年份2024。"
    },
    {
      "category": "cross_database_link",
      "subject": "Single-cell RNA-seq analysis of Interstitial Lung Disease (ILD) subtypes",
      "predicate": "RAW_DATA_accession",
      "value": "GSE227136",
      "source_database": "CELLxGENE Discovery",
      "source_identifier": "07e12576-b41b-4350-adfc-059bfc4328ea",
      "evidence_type": "database_link",
      "source_url": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE227136",
      "query_tool": "CxGDisc_get_collection",
      "query_parameters": {
        "collection_id": "07e12576-b41b-4350-adfc-059bfc4328ea"
      },
      "observed_at": "2026-12-19T20:26:21+08:00/2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "CELLxGENE以link_name=GSE227136、link_type=RAW_DATA直接返回该GEO链接。"
    },
    {
      "category": "dataset",
      "subject": "GSE227136",
      "predicate": "GEO_metadata",
      "value": {
        "title": "Cell type-specific and disease-associated eQTL in the human lung",
        "species": "Homo sapiens",
        "summary_tissue": "primary human lung tissue",
        "modality": "single-cell RNA-seq",
        "cell_count_from_summary": 475047,
        "individual_count_from_summary": 116,
        "pulmonary_fibrosis_individuals_from_summary": 67,
        "unaffected_donors_from_summary": 49,
        "n_samples": 127,
        "gpl": "24676",
        "bioproject": "PRJNA945854"
      },
      "source_database": "NCBI GEO",
      "source_identifier": "GSE227136",
      "evidence_type": "database_summary",
      "source_url": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE227136",
      "query_tool": "geo_get_dataset_info",
      "query_parameters": {
        "dataset_id": "GSE227136"
      },
      "observed_at": "2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "标题、细胞数和个体数与CELLxGENE记录不同；具体平台名称待核验。"
    },
    {
      "category": "publication",
      "subject": "GSE227136",
      "predicate": "PMIDs",
      "value": ["36993211", "38548990", "42231150"],
      "source_database": "NCBI GEO",
      "source_identifier": "GSE227136",
      "evidence_type": "database_metadata",
      "source_url": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE227136",
      "query_tool": "geo_get_dataset_info",
      "query_parameters": {
        "dataset_id": "GSE227136"
      },
      "observed_at": "2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "按GEO pubmedids字段原样记录；未逐篇核验其与具体分析批次的对应关系。"
    },
    {
      "category": "dataset",
      "subject": "Fetal lung + Pan-fetal immune",
      "predicate": "核心元数据",
      "value": {
        "title": "Fetal lung + Pan-fetal immune",
        "species": "Homo sapiens",
        "organism_id": "NCBITaxon:9606",
        "tissues": ["lung"],
        "modality": "single-cell RNA-seq",
        "is_primary_data": [true, false]
      },
      "source_database": "CELLxGENE Discovery",
      "source_identifier": "350237e0-9f48-4cbd-9140-3b44495549f3",
      "evidence_type": "database_metadata_and_description",
      "source_url": "https://cellxgene.cziscience.com/e/350237e0-9f48-4cbd-9140-3b44495549f3.cxg/",
      "query_tool": "CxGDisc_get_collection",
      "query_parameters": {
        "collection_id": "ec329aed-22bc-4d6e-8935-8282dcb1acac"
      },
      "observed_at": "2026-12-19T20:26:21+08:00/2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "collection描述明确研究human embryonic and fetal lung immune cells并使用scRNA-seq；所选dataset为整合数据。"
    },
    {
      "category": "dataset",
      "subject": "Fetal lung + Pan-fetal immune",
      "predicate": "assays",
      "value": ["10x 3' v2", "10x 5' transcription profiling", "10x 5' v1"],
      "source_database": "CELLxGENE Discovery",
      "source_identifier": "350237e0-9f48-4cbd-9140-3b44495549f3",
      "evidence_type": "database_metadata",
      "source_url": "https://cellxgene.cziscience.com/collections/ec329aed-22bc-4d6e-8935-8282dcb1acac",
      "query_tool": "CxGDisc_get_collection",
      "query_parameters": {
        "collection_id": "ec329aed-22bc-4d6e-8935-8282dcb1acac"
      },
      "observed_at": "2026-12-19T20:26:21+08:00/2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "平台名称按所选dataset的assays字段原样记录。"
    },
    {
      "category": "dataset",
      "subject": "Fetal lung + Pan-fetal immune",
      "predicate": "scale",
      "value": {
        "cell_count": 670749
      },
      "source_database": "CELLxGENE Discovery",
      "source_identifier": "350237e0-9f48-4cbd-9140-3b44495549f3",
      "evidence_type": "database_metadata",
      "source_url": "https://cellxgene.cziscience.com/e/350237e0-9f48-4cbd-9140-3b44495549f3.cxg/",
      "query_tool": "CxGDisc_get_collection",
      "query_parameters": {
        "collection_id": "ec329aed-22bc-4d6e-8935-8282dcb1acac"
      },
      "observed_at": "2026-12-19T20:26:21+08:00/2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "供体数未由实际工具结果返回。"
    },
    {
      "category": "publication",
      "subject": "Fetal lung + Pan-fetal immune",
      "predicate": "DOI",
      "value": "10.1126/sciimmunol.adf9988",
      "source_database": "CELLxGENE Discovery",
      "source_identifier": "ec329aed-22bc-4d6e-8935-8282dcb1acac",
      "evidence_type": "database_metadata",
      "source_url": "https://cellxgene.cziscience.com/collections/ec329aed-22bc-4d6e-8935-8282dcb1acac",
      "query_tool": "CxGDisc_get_collection",
      "query_parameters": {
        "collection_id": "ec329aed-22bc-4d6e-8935-8282dcb1acac"
      },
      "observed_at": "2026-12-19T20:26:21+08:00/2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "期刊Science Immunology，年份2023；PMID未由工具返回。"
    },
    {
      "category": "dataset",
      "subject": "Fetal lung + Pan-fetal immune",
      "predicate": "RAW_DATA_accession",
      "value": "E-MTAB-11528",
      "source_database": "CELLxGENE Discovery",
      "source_identifier": "ec329aed-22bc-4d6e-8935-8282dcb1acac",
      "evidence_type": "database_link",
      "source_url": "https://www.ebi.ac.uk/biostudies/arrayexpress/studies/E-MTAB-11528",
      "query_tool": "CxGDisc_get_collection",
      "query_parameters": {
        "collection_id": "ec329aed-22bc-4d6e-8935-8282dcb1acac"
      },
      "observed_at": "2026-12-19T20:26:21+08:00/2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "该链接由CELLxGENE collection以RAW_DATA类型返回；未另行执行BioStudies查询。"
    },
    {
      "category": "dataset",
      "subject": "GSE143706",
      "predicate": "核心元数据",
      "value": {
        "title": "Single cell reconstruction of human basal cell diversity in normal and IPF lung (single-cell RNAseq)",
        "species": "Homo sapiens",
        "summary_tissue": "normal and IPF human airway/lung",
        "modality": "single-cell RNA-seq",
        "summary_also_mentions": ["organoid", "ALI cultures"],
        "n_samples": 13,
        "gpl": "24676",
        "bioproject": "PRJNA601420",
        "sra_study": "SRP242030"
      },
      "source_database": "NCBI GEO",
      "source_identifier": "GSE143706",
      "evidence_type": "database_summary",
      "source_url": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE143706",
      "query_tool": "geo_get_dataset_info",
      "query_parameters": {
        "dataset_id": "GSE143706"
      },
      "observed_at": "2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "13为GEO series总GSM数；摘要还涉及organoid和ALI培养，不能视为13个原代肺组织样本。GPL24676的具体平台名称待核验。"
    },
    {
      "category": "publication",
      "subject": "GSE143706",
      "predicate": "PMIDs",
      "value": ["32991815", "32692579"],
      "source_database": "NCBI GEO",
      "source_identifier": "GSE143706",
      "evidence_type": "database_metadata",
      "source_url": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE143706",
      "query_tool": "geo_get_dataset_info",
      "query_parameters": {
        "dataset_id": "GSE143706"
      },
      "observed_at": "2026-12-19T20:28:49+08:00",
      "confidence": "high",
      "notes": "DOI未由实际工具结果返回。"
    }
  ],
  "limitations": [
    "实际执行17次数据库调用，含失败调用；工具发现、状态检查和动态加载不计入。",
    "CELLxGENE只检查了124个肺组织匹配数据集中的前30个，并对候选collection深入查询，不是穷尽性检索。",
    "Single Cell Expression Atlas调用超时，Human Cell Atlas调用遇到SSL错误，二者未提供有效证据。",
    "HLCA为整合图谱，可能与其他研究共享来源数据；本报告仅保证dataset/accession ID不重复。",
    "ILD数据在CELLxGENE与GEO之间的标题、细胞数和个体数不一致，未获得版本级解释。",
    "GEO仅返回GPL代码24676，具体平台名称待核验。",
    "HLCA与fetal lung数据集的PMID未由工具返回；GSE143706的DOI和细胞总数未返回。",
    "GSE143706的13个GSM包含系列全部样本，摘要还涉及organoid和ALI培养，未确认其原代肺组织样本数。",
    "未下载表达矩阵、逐样本元数据或全文，组织与文献信息限于实际返回的数据库元数据。",
    "早期工具响应未提供逐秒时间戳，observed_at使用本次会话中可可靠确认的观察时间区间。"
  ]
}
```
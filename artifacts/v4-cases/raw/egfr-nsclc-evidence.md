Need final. Ensure no claim direct HGNC/UniProt succeeded. Mention direct calls failed but Ensembl xrefs successful. Could say "标准实体标识：通过 Ensembl xrefs 获得". Good.

Let's craft final in Chinese with citations as URLs. No file links. JSON long but okay.

Need legal JSON code block. Ensure all strings double quotes, no raw newlines within strings, no trailing commas. Could include Chinese in strings. `query_parameters` object. `confidence` maybe "high" or "medium". Good.

Let's ensure report actual observation times: use exact from bash. For HGNC failure approx 20:23:04. We don't include record. Failure table mention "约20:23:04（调用前采样）". For ChEMBL target/KEGG at 20:24:25. ChEMBL timeout returned ~20:25:25 but we can say "20:24:25 发起；60s 超时". Good. For OT indications at 20:24:48. Ensembl lookup at 20:25:02. UniProt 20:25:08. All honest.

Need mention `OpenTargets_target_disease_evidence` returned `disease.id MONDO_0005233` and evidence row diseases also MONDO_0005061. Good.

Need maybe source URLs in report:
- [Ensembl xrefs](https://rest.ensembl.org/xrefs/id/ENSG00000146648)
- [ChEMBL molecule](https://www.ebi.ac.uk/chembl/api/data/molecule.json?limit=5&format=json&only=molecule_chembl_id%2Cpref_name%2Cmolecule_type%2Cmax_phase&pref_name__icontains=osimertinib) long. Could just link ChEMBL API base or molecule page `https://www.ebi.ac.uk/chembl/explore/compound/CHEMBL3353410`. But user asked source URL; in JSON use returned URL. In report table use "ChEMBL API molecule.json" link to returned exact URL maybe long but okay.
- [ChEMBL mechanism](https://www.ebi.ac.uk/chembl/api/data/mechanism.json?limit=20&format=json&parent_molecule_chembl_id=CHEMBL3353410)
- [OpenTargets GraphQL](https://api.platform.opentargets.org/api/v4/graphql)
- [WikiPathways WP437](https://identifiers.org/wikipathways/WP437_r141382)
- [STRING API](https://string-db.org/api/json/interaction_partners)
- PubMed links.

Could keep report not too verbose.

Let's produce.
# EGFR–NSCLC 药靶、通路与研究证据整合报告

## 1. 方法与证据口径

- 使用 **BioWorkbench / ToolUniverse 4.2.10**，先后完成工具发现、按需动态加载和真实数据库调用。
- 共执行 **14 次数据库工具调用**，其中 8 次成功、6 次失败，低于 22 次上限。
- 观测时间均为 **Asia/Shanghai 本地时间**；并行调用使用同批次 `date -Iseconds` 采样时间，并非数据库服务器时间。
- 下文严格区分：
  - **数据库标识/交叉引用**
  - **策展机制或通路注释**
  - **计算/统计预测**
  - **文献元数据**
- 本报告没有把数据库关联写成因果，也没有把 STRING 关联写成直接物理结合。

---

## 2. 核心结果

| 类别 | 实际观察结果 | 数据库与来源标识 | 查询工具与参数 | 观测时间 | 证据性质 |
|---|---|---|---|---|---|
| 标准实体标识 | EGFR 的 Ensembl 基因 ID 为 **ENSG00000146648** | Ensembl；`ENSG00000146648` | `ensembl_get_xrefs`；`{"id":"ENSG00000146648","object_type":"gene"}` | 2026-12-19T20:25:19+08:00 | 数据库标识/交叉引用 |
| HGNC 标识 | Ensembl 交叉引用返回 **HGNC:3236**，别名 `ERBB`、`ERBB1`、`ERRP` | Ensembl 的 HGNC xref；`HGNC:3236` | 同上 | 2026-12-19T20:25:19+08:00 | 数据库交叉引用；非 HGNC API 直查 |
| UniProt 标识 | Ensembl 交叉引用返回 **UniProtKB P00533** | Ensembl 的 UniProtKB Gene Name xref；`P00533` | 同上 | 2026-12-19T20:25:19+08:00 | 数据库交叉引用；非 UniProt API 直查 |
| 药物标识 | Osimertinib 的 ChEMBL ID 为 **CHEMBL3353410**；另返回甲磺酸盐 **CHEMBL3545063** | ChEMBL；`CHEMBL3353410`、`CHEMBL3545063` | `ChEMBL_search_molecules`；`{"query":"osimertinib","limit":5,"fields":["molecule_chembl_id","pref_name","molecule_type","max_phase"]}` | 2026-12-19T20:24:39+08:00 | 数据库实体标识 |
| 药物–靶点机制 | Osimertinib 关联 EGFR 靶点 **CHEMBL203**，作用类型 `INHIBITOR`，机制为 “Epidermal growth factor receptor erbB1 inhibitor” | ChEMBL；机制记录 `2473534`，靶点 `CHEMBL203` | `ChEMBL_get_drug_mechanisms`；`{"drug_chembl_id":"CHEMBL3353410","limit":20}` | 2026-12-19T20:24:48+08:00 | ChEMBL 策展机制注释 |
| NSCLC 疾病关联 | Open Targets/IntOGen 返回 EGFR 与 **non-small cell lung carcinoma（MONDO_0005233）** 的体细胞驱动证据；8 条记录中 2 条为直接 NSCLC 队列，6 条为肺腺癌队列 | Open Targets/IntOGen；`ENSG00000146648`、`MONDO_0005233` | `OpenTargets_target_disease_evidence`；`{"gene_symbol":"EGFR","disease_name":"non-small cell lung cancer"}` | 2026-12-19T20:24:48+08:00 | 基于队列的计算/统计驱动证据 |
| WikiPathways 通路 | 检索到 **WP437：EGF/EGFR signaling** | WikiPathways；`WP437` | `WikiPathways_search`；`{"query":"EGFR","organism":"Homo sapiens","limit":10}` | 2026-12-19T20:24:39+08:00 | 策展通路检索 |
| 通路成员确认 | WP437 基因产物列表包含 **EGFR**，交叉引用为 Entrez Gene `1956`；共 132 个基因产物 | WikiPathways；`WP437`、Entrez Gene `1956` | `WikiPathways_get_pathway_genes`；`{"pathway_id":"WP437","code":"L"}` | 2026-12-19T20:25:02+08:00 | 策展通路成员关系 |
| Reactome 通路 | Ensembl 交叉引用返回 **R-HSA-177929：Signaling by EGFR**，以及 **R-HSA-1643713：Signaling by EGFR in Cancer** | Ensembl 的 Reactome xref；`R-HSA-177929`、`R-HSA-1643713` | `ensembl_get_xrefs`；`{"id":"ENSG00000146648","object_type":"gene"}` | 2026-12-19T20:25:19+08:00 | 通路交叉引用；未单独调用 Reactome |
| STRING 互作 | EGFR 排名首位的伙伴为 **SOS2**，STRING ID `9606.ENSP00000216373`，综合评分 `0.999` | STRING；`9606.ENSP00000275493`–`9606.ENSP00000216373` | `STRING_get_interaction_partners`；`{"identifiers":"EGFR","species":9606,"limit":5,"required_score":700}` | 2026-12-19T20:24:25+08:00 | 计算/整合互作关联 |
| 直接相关文献 | **“Rare epidermal growth factor receptor (EGFR) mutations in non-small cell lung cancer.”**；PMID **31562956**；DOI **10.1016/j.semcancer.2019.09.015** | PubMed；PMID `31562956` | `PubMed_search_articles`；`{"query":"EGFR mutation AND non-small cell lung cancer","limit":3,"sort":"relevance"}` | 2026-12-19T20:24:39+08:00 | 文献元数据；文章类型为 Review |
| Osimertinib 耐药文献 | **“Resistance mechanisms to osimertinib in EGFR-mutated non-small cell lung cancer.”**；PMID **31564718**；DOI **10.1038/s41416-019-0573-8** | PubMed；PMID `31564718` | 同上 | 2026-12-19T20:24:39+08:00 | 文献元数据；文章类型为 Review |

---

## 3. 分项解读

### 3.1 EGFR 标准实体

成功的 Ensembl 交叉引用查询返回：

- Ensembl：`ENSG00000146648`
- HGNC：`HGNC:3236`
- UniProtKB：`P00533`
- Entrez Gene：`1956`

Open Targets/IntOGen 结果也独立返回 `target.id = ENSG00000146648`、`approvedSymbol = EGFR`，与 Ensembl 标识一致。

**边界：** HGNC、Ensembl 符号查询和 UniProt 直接条目查询均曾失败；因此 `HGNC:3236` 与 `P00533` 是通过 **Ensembl xrefs** 获得的交叉引用，不冒充相应机构 API 直查成功。

### 3.2 Osimertinib–EGFR 药物靶点关系

ChEMBL 分子检索确认：

- Osimertinib：`CHEMBL3353410`
- Osimertinib mesylate：`CHEMBL3545063`

ChEMBL 机制查询返回两条记录：

- 母体记录 `2473534`：`molecule_chembl_id = CHEMBL3353410`
- 盐形式记录 `2472960`：`molecule_chembl_id = CHEMBL3545063`，`parent_molecule_chembl_id = CHEMBL3353410`
- 两者均指向靶点 **`CHEMBL203`**
- `action_type = INHIBITOR`
- `mechanism_of_action = Epidermal growth factor receptor erbB1 inhibitor`
- `direct_interaction = 1`
- `disease_efficacy = 1`
- `molecular_mechanism = 1`

机制注释写明：不可逆结合某些 EGFR 突变形式，包括 **T790M、L858R 和 exon 19 deletion**。

**边界：** 这是 ChEMBL 策展机制记录，不等于本次研究独立完成了实验验证；`disease_efficacy = 1` 也不能单独解释为 NSCLC 临床疗效证明。此外，记录的 `variant_sequence.mutation` 字段只显示 **T790M**，与注释中列出的其他突变不完全一致，已如实保留。

### 3.3 EGFR 与 NSCLC 的疾病关联

Open Targets/IntOGen 返回：

- 目标：EGFR，`ENSG00000146648`
- 疾病：non-small cell lung carcinoma，`MONDO_0005233`
- 总记录数：8，全部返回，无截断
- 直接 NSCLC 队列：
  - `HARTWIG_WGS_NSCLC_2023`：`numberSamplesTested = 136`，`numberMutatedSamples = 136`，功能后果注释为 `gain_of_function_variant`
  - `CBIOP_WXS_NSCLC_MSKCC_2018`：`numberSamplesTested = 12`，`numberMutatedSamples = 12`，功能后果注释为 `gain_of_function_variant`
- 其余 6 条为肺腺癌 `MONDO_0005061`，包括 TCGA、CPTAC、Broad 等队列。

**边界：** 这些字段描述返回队列中的统计驱动证据，**不能**解释为 NSCLC 人群突变率、治疗反应率或因果证明。

### 3.4 通路与互作

- **WikiPathways WP437：EGF/EGFR signaling**
  - 通路成员查询确认 EGFR 存在，Entrez Gene ID 为 `1956`。
- **Reactome R-HSA-177929：Signaling by EGFR**
  - 通过 Ensembl xrefs 获得；同时获得 `R-HSA-1643713：Signaling by EGFR in Cancer`。
- **STRING**
  - EGFR–SOS2 综合评分 `0.999`。
  - 查询共返回前 5 个伙伴，但数据库总伙伴数为 475，结果不完整。

**边界：** 通路成员关系是功能注释；STRING 评分是整合关联证据，不能直接等同于物理结合或因果调控。

### 3.5 文献证据

本次选择两篇标题直接关联 EGFR 突变与 NSCLC 的 PubMed 文献：

1. **PMID 31562956**  
   *Rare epidermal growth factor receptor (EGFR) mutations in non-small cell lung cancer.*  
   DOI：`10.1016/j.semcancer.2019.09.015`  
   文章类型：Review。

2. **PMID 31564718**  
   *Resistance mechanisms to osimertinib in EGFR-mutated non-small cell lung cancer.*  
   DOI：`10.1038/s41416-019-0573-8`  
   文章类型：Review。

**边界：** 两篇均为综述，本次只核验了 PubMed 元数据，没有读取全文，也没有将其当作原始实验研究。

---

## 4. 失败、缺失与不一致

| 工具 | 参数 | 观测时间 | 实际结果 |
|---|---|---|---|
| `HGNC_fetch_gene_by_symbol` | `{"symbol":"EGFR"}` | 约 2026-12-19T20:23:04+08:00 | HGNC API 连接失败；后由 Ensembl xrefs 获得 `HGNC:3236` |
| `ChEMBL_search_targets` | `{"pref_name__contains":"EGFR","organism":"Homo sapiens","limit":10}` | 2026-12-19T20:24:25+08:00 发起 | 60 秒超时；后由机制记录获得 `CHEMBL203` |
| `kegg_search_pathway` | `{"keyword":"EGFR"}` | 2026-12-19T20:24:25+08:00 | KEGG REST SSL EOF 错误；未获得 KEGG 通路 |
| `OpenTargets_get_drug_indications_by_chemblId` | `{"chemblId":"CHEMBL3353410"}` | 2026-12-19T20:24:48+08:00 | Open Targets GraphQL SSL EOF 错误；未获得该药物适应证记录 |
| `Ensembl_lookup_gene_by_symbol` | `{"symbol":"EGFR","species":"human","limit":10}` | 2026-12-19T20:25:02+08:00 | Ensembl REST 连接失败；后由 `ensembl_get_xrefs` 成功 |
| `UniProt_get_entry_by_accession` | `{"accession":"P00533","compact":true,"comment_limit":10,"feature_limit":20,"include_publications":false,"reference_limit":5}` | 2026-12-19T20:25:08+08:00 | UniProt REST SSL EOF 错误；仅获得交叉引用和 ChEMBL 变体序列中的 `P00533` |

其他不一致：

- 工具发现结果曾列出 `Ensembl_lookup_gene`，但动态加载返回 “not in catalog”；改用 `ensembl_get_xrefs`。
- ChEMBL 机制注释列出 T790M、L858R、exon 19 deletion，但 `variant_sequence.mutation` 仅显示 T790M。
- Open Targets 结果包含 NSCLC 与肺腺癌两类疾病记录，未将肺腺癌结果全部泛化为全部 NSCLC。

---

## 5. 结论

在本次实际工具结果范围内，可以确认：

1. **EGFR** 的标准标识包括 Ensembl `ENSG00000146648`、HGNC `HGNC:3236`、UniProtKB `P00533`。
2. **Osimertinib（CHEMBL3353410）** 在 ChEMBL 中被策展为 EGFR 靶点 **CHEMBL203** 的抑制剂。
3. EGFR 与 **NSCLC（MONDO_0005233）** 存在 Open Targets/IntOGen 队列层面的计算驱动证据，并有多篇直接相关 PubMed 综述。
4. EGFR 参与 **WikiPathways WP437** 和 **Reactome R-HSA-177929** 等信号通路，并在 STRING 中与 SOS2 等蛋白形成高评分关联。

这些结果支持“EGFR–NSCLC–osimertinib”的药物靶点与研究关联网络，但**不构成新的因果证明或独立实验验证**。

---

## 6. 合法 JSON

```json
{
  "case_id": "egfr-nsclc-evidence",
  "records": [
    {
      "category": "entity_identifier",
      "subject": "EGFR",
      "predicate": "has Ensembl gene identifier",
      "value": "ENSG00000146648",
      "source_database": "Ensembl",
      "source_identifier": "ENSG00000146648",
      "evidence_type": "database identifier/cross-reference",
      "source_url": "https://rest.ensembl.org/xrefs/id/ENSG00000146648",
      "query_tool": "ensembl_get_xrefs",
      "query_parameters": {
        "id": "ENSG00000146648",
        "object_type": "gene"
      },
      "observed_at": "2026-12-19T20:25:19+08:00",
      "confidence": "high",
      "notes": "OpenTargets_target_disease_evidence also returned target.id=ENSG00000146648 and approvedSymbol=EGFR. Direct Ensembl symbol lookup failed, but the xrefs query succeeded."
    },
    {
      "category": "entity_identifier",
      "subject": "EGFR",
      "predicate": "has HGNC identifier cross-reference",
      "value": "HGNC:3236",
      "source_database": "Ensembl (HGNC xref)",
      "source_identifier": "HGNC:3236",
      "evidence_type": "database cross-reference",
      "source_url": "https://rest.ensembl.org/xrefs/id/ENSG00000146648",
      "query_tool": "ensembl_get_xrefs",
      "query_parameters": {
        "id": "ENSG00000146648",
        "object_type": "gene"
      },
      "observed_at": "2026-12-19T20:25:19+08:00",
      "confidence": "high",
      "notes": "The returned HGNC row lists synonyms ERBB, ERBB1 and ERRP. The direct HGNC API call failed, so this is an Ensembl-mediated cross-reference."
    },
    {
      "category": "entity_identifier",
      "subject": "EGFR",
      "predicate": "has UniProtKB accession cross-reference",
      "value": "P00533",
      "source_database": "Ensembl (UniProtKB Gene Name xref)",
      "source_identifier": "P00533",
      "evidence_type": "database cross-reference",
      "source_url": "https://rest.ensembl.org/xrefs/id/ENSG00000146648",
      "query_tool": "ensembl_get_xrefs",
      "query_parameters": {
        "id": "ENSG00000146648",
        "object_type": "gene"
      },
      "observed_at": "2026-12-19T20:25:19+08:00",
      "confidence": "high",
      "notes": "ChEMBL mechanism record 2473534 also contains variant_sequence.accession=P00533. The direct UniProt API call failed."
    },
    {
      "category": "drug_identifier",
      "subject": "osimertinib",
      "predicate": "has ChEMBL molecule identifier",
      "value": "CHEMBL3353410",
      "source_database": "ChEMBL",
      "source_identifier": "CHEMBL3353410",
      "evidence_type": "database entity identifier",
      "source_url": "https://www.ebi.ac.uk/chembl/api/data/molecule.json?limit=5&format=json&only=molecule_chembl_id%2Cpref_name%2Cmolecule_type%2Cmax_phase&pref_name__icontains=osimertinib",
      "query_tool": "ChEMBL_search_molecules",
      "query_parameters": {
        "query": "osimertinib",
        "limit": 5,
        "fields": [
          "molecule_chembl_id",
          "pref_name",
          "molecule_type",
          "max_phase"
        ]
      },
      "observed_at": "2026-12-19T20:24:39+08:00",
      "confidence": "high",
      "notes": "The search returned two molecules: OSIMERTINIB CHEMBL3353410 and OSIMERTINIB MESYLATE CHEMBL3545063; both were small molecules with max_phase 4.0."
    },
    {
      "category": "drug_target",
      "subject": "osimertinib",
      "predicate": "is annotated as an inhibitor of",
      "value": "EGFR target CHEMBL203; Epidermal growth factor receptor erbB1 inhibitor; action_type=INHIBITOR",
      "source_database": "ChEMBL",
      "source_identifier": "mechanism record 2473534; target CHEMBL203",
      "evidence_type": "curated mechanism-of-action annotation",
      "source_url": "https://www.ebi.ac.uk/chembl/api/data/mechanism.json?limit=20&format=json&parent_molecule_chembl_id=CHEMBL3353410",
      "query_tool": "ChEMBL_get_drug_mechanisms",
      "query_parameters": {
        "drug_chembl_id": "CHEMBL3353410",
        "limit": 20
      },
      "observed_at": "2026-12-19T20:24:48+08:00",
      "confidence": "high",
      "notes": "Parent record 2473534 has direct_interaction=1, disease_efficacy=1 and molecular_mechanism=1. The mechanism comment states irreversible binding to certain mutant EGFR forms including T790M, L858R and exon 19 deletion, while variant_sequence.mutation contains only T790M. Salt record 2472960 was also returned. This is not independent experimental validation."
    },
    {
      "category": "disease_association",
      "subject": "EGFR",
      "predicate": "has somatic driver evidence in",
      "value": "non-small cell lung carcinoma (MONDO_0005233); 2 direct NSCLC cohort rows among 8 returned evidence rows",
      "source_database": "Open Targets (IntOGen)",
      "source_identifier": "ENSG00000146648; MONDO_0005233; HARTWIG_WGS_NSCLC_2023; CBIOP_WXS_NSCLC_MSKCC_2018",
      "evidence_type": "computational/statistical somatic driver evidence from cohort data",
      "source_url": "https://api.platform.opentargets.org/api/v4/graphql",
      "query_tool": "OpenTargets_target_disease_evidence",
      "query_parameters": {
        "gene_symbol": "EGFR",
        "disease_name": "non-small cell lung cancer"
      },
      "observed_at": "2026-12-19T20:24:48+08:00",
      "confidence": "medium",
      "notes": "HARTWIG_WGS_NSCLC_2023 returned numberSamplesTested=136 and numberMutatedSamples=136; CBIOP_WXS_NSCLC_MSKCC_2018 returned 12 and 12. Both rows annotate gain_of_function_variant. Six other rows concern lung adenocarcinoma MONDO_0005061. These counts are cohort evidence fields, not population incidence, treatment response or causal proof."
    },
    {
      "category": "pathway",
      "subject": "EGFR",
      "predicate": "is associated with pathway",
      "value": "WP437: EGF/EGFR signaling",
      "source_database": "WikiPathways",
      "source_identifier": "WP437",
      "evidence_type": "curated pathway search result",
      "source_url": "https://identifiers.org/wikipathways/WP437_r141382",
      "query_tool": "WikiPathways_search",
      "query_parameters": {
        "query": "EGFR",
        "organism": "Homo sapiens",
        "limit": 10
      },
      "observed_at": "2026-12-19T20:24:39+08:00",
      "confidence": "high",
      "notes": "The search returned six human WikiPathways records, including WP437, WP5673, WP4806, WP4483 and WP3873."
    },
    {
      "category": "pathway_membership",
      "subject": "EGFR",
      "predicate": "is a gene product in",
      "value": "WP437: EGF/EGFR signaling; Entrez Gene 1956",
      "source_database": "WikiPathways",
      "source_identifier": "WP437; Entrez Gene 1956",
      "evidence_type": "curated pathway membership",
      "source_url": "https://identifiers.org/wikipathways/WP437_r141382",
      "query_tool": "WikiPathways_get_pathway_genes",
      "query_parameters": {
        "pathway_id": "WP437",
        "code": "L"
      },
      "observed_at": "2026-12-19T20:25:02+08:00",
      "confidence": "high",
      "notes": "The pathway contains 132 distinct gene products. The EGFR gene product is cross-referenced to https://identifiers.org/ncbigene/1956. Pathway membership is not causal proof."
    },
    {
      "category": "pathway",
      "subject": "EGFR",
      "predicate": "has Reactome pathway cross-reference",
      "value": "R-HSA-177929: Signaling by EGFR",
      "source_database": "Ensembl (Reactome xref)",
      "source_identifier": "R-HSA-177929",
      "evidence_type": "curated pathway cross-reference",
      "source_url": "https://rest.ensembl.org/xrefs/id/ENSG00000146648",
      "query_tool": "ensembl_get_xrefs",
      "query_parameters": {
        "id": "ENSG00000146648",
        "object_type": "gene"
      },
      "observed_at": "2026-12-19T20:25:19+08:00",
      "confidence": "high",
      "notes": "The same xrefs response also returned R-HSA-1643713 Signaling by EGFR in Cancer and R-HSA-1236382 Constitutive Signaling by Ligand-Responsive EGFR Cancer Variants. Reactome was not queried directly."
    },
    {
      "category": "interaction",
      "subject": "EGFR",
      "predicate": "has ranked interaction partner",
      "value": "SOS2 (9606.ENSP00000216373); combined score 0.999",
      "source_database": "STRING",
      "source_identifier": "9606.ENSP00000275493; 9606.ENSP00000216373",
      "evidence_type": "computational/integrated interaction association",
      "source_url": "https://string-db.org/api/json/interaction_partners",
      "query_tool": "STRING_get_interaction_partners",
      "query_parameters": {
        "identifiers": "EGFR",
        "species": 9606,
        "limit": 5,
        "required_score": 700
      },
      "observed_at": "2026-12-19T20:24:25+08:00",
      "confidence": "medium",
      "notes": "SOS2 was the first of five returned partners. STRING reported 475 total partners before the client-side limit, so the result is truncated. A high STRING score does not by itself establish direct physical binding or causality."
    },
    {
      "category": "literature",
      "subject": "EGFR mutation",
      "predicate": "is directly addressed in",
      "value": "Rare epidermal growth factor receptor (EGFR) mutations in non-small cell lung cancer.",
      "source_database": "PubMed",
      "source_identifier": "PMID 31562956; DOI 10.1016/j.semcancer.2019.09.015",
      "evidence_type": "bibliographic metadata; review article",
      "source_url": "https://pubmed.ncbi.nlm.nih.gov/31562956/",
      "query_tool": "PubMed_search_articles",
      "query_parameters": {
        "query": "EGFR mutation AND non-small cell lung cancer",
        "limit": 3,
        "sort": "relevance"
      },
      "observed_at": "2026-12-19T20:24:39+08:00",
      "confidence": "high",
      "notes": "Published in Seminars in Cancer Biology, 2020 Apr. PubMed article types include Journal Article, Research Support, Non-U.S. Gov't and Review. Full text was not retrieved."
    },
    {
      "category": "literature",
      "subject": "osimertinib resistance in EGFR-mutated NSCLC",
      "predicate": "is directly addressed in",
      "value": "Resistance mechanisms to osimertinib in EGFR-mutated non-small cell lung cancer.",
      "source_database": "PubMed",
      "source_identifier": "PMID 31564718; DOI 10.1038/s41416-019-0573-8",
      "evidence_type": "bibliographic metadata; review article",
      "source_url": "https://pubmed.ncbi.nlm.nih.gov/31564718/",
      "query_tool": "PubMed_search_articles",
      "query_parameters": {
        "query": "EGFR mutation AND non-small cell lung cancer",
        "limit": 3,
        "sort": "relevance"
      },
      "observed_at": "2026-12-19T20:24:39+08:00",
      "confidence": "high",
      "notes": "Published in British Journal of Cancer, 2019 Oct. PubMed classifies it as a Review. Full text was not retrieved."
    }
  ],
  "limitations": [
    "Fourteen database tool calls were executed, including six failures, within the requested limit of 22.",
    "Direct HGNC, Ensembl symbol-lookup and UniProt entry queries failed; HGNC:3236 and UniProtKB P00533 were obtained through Ensembl cross-references, and P00533 was also present in a ChEMBL variant sequence record.",
    "The ChEMBL target search timed out; target CHEMBL203 was obtained from the successful ChEMBL mechanism query instead.",
    "The KEGG pathway search and Open Targets drug-indication query failed with SSL EOF errors; no facts from those failed calls are included in records.",
    "Open Targets/IntOGen evidence is computational/statistical driver evidence from returned cohorts, not causal proof, population incidence or treatment-response evidence.",
    "STRING scores represent integrated association evidence and do not necessarily indicate direct physical interaction.",
    "The two selected PubMed articles are reviews; only bibliographic metadata was verified, not full text or primary experimental results.",
    "The ChEMBL mechanism comment lists T790M, L858R and exon 19 deletion, but the variant_sequence.mutation field contains only T790M; both parent and salt mechanism records were returned.",
    "The STRING result is limited to the top five of 475 partners, and the WikiPathways search returned six hits; neither exploration is exhaustive.",
    "Open Targets returned two direct NSCLC rows and six lung adenocarcinoma rows; lung adenocarcinoma findings were not generalized to all NSCLC.",
    "Observed_at values are Asia/Shanghai batch sampling times for tool execution, not database server timestamps; parallel calls may share a batch timestamp."
  ]
}
```
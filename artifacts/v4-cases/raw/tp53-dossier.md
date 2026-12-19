# 人类 TP53 基因与蛋白质多维知识档案

## 一、执行概况

- **数据库执行调用：19 次**，包含失败与重试，未超过 20 次限制；工具发现、动态加载和本地时间读取不计入数据库调用。
- 成功获得证据的独立来源：**HGNC、Ensembl、NCBI Gene、UniProtKB/Swiss-Prot、InterPro/Pfam、RCSB PDB、Reactome、PubMed**，共 8 类。
- **观察时间定义**：工具响应未提供逐次请求时间戳，因此 `observed_at` 统一记录为本次从实际工具返回结果中提取并核对证据的报告时间：**2026-12-19T20:24:57+08:00**。数据库执行发生于本次会话约 20:22–20:24（Asia/Shanghai）之间。
- 以下“关联”仅表示数据库记录、通路成员映射或结构注释，**不表示本次研究独立实验验证了因果机制**。

## 二、查询工具与参数索引

| 查询编号 | 查询工具 | 实际参数 |
|---|---|---|
| Q1 | `HGNC_fetch_gene_by_symbol` | `{"symbol":"TP53"}` |
| Q2 | `Ensembl_lookup_gene_by_symbol` | `{"symbol":"TP53","species":"human","external_db":"HGNC","limit":50,"offset":0}` |
| Q3 | `NCBIDatasets_get_gene_by_symbol` | `{"symbol":"TP53","taxon":"human","species":"human","organism":"human"}` |
| Q4 | `UniProt_get_entry_by_accession` | `{"accession":"P04637","compact":true,"include_publications":false,"comment_limit":10,"comment_offset":0,"feature_limit":30,"feature_offset":0,"reference_limit":10,"reference_offset":0,"publication_source":"computational","publication_limit":25,"publication_cursor":null}` |
| Q5 | `InterPro_get_protein_domains` | `{"protein_id":"P04637"}` |
| Q6 | `RCSBAdvSearch_search_structures` | `{"query":"Cellular tumor antigen p53","organism":"Homo sapiens","polymer_description":"Cellular tumor antigen p53","experimental_method":"X-RAY DIFFRACTION","max_resolution":3,"min_deposition_date":null,"rows":5,"start":0,"sort_by":"resolution"}` |
| Q7 | `get_protein_metadata_by_pdb_id` | `{"pdb_id":"3D06"}` |
| Q8 | `Reactome_map_uniprot_to_pathways` | `{"uniprot_id":"P04637"}` |
| Q9 | `PubMed_search_articles` | `{"query":"TP53[Title/Abstract] AND tumor suppressor[Title/Abstract]","limit":3,"max_results":3,"sort":"relevance","datetype":"pdat","mindate":"1979/01/01","maxdate":"2026/12/19","include_abstract":true}` |

## 三、核心事实与逐项证据

| 类别 | 事实 | 实际观察值 | 数据库与来源标识 | 查询工具及参数 | 观察时间 |
|---|---|---|---|---|---|
| 基因标识 | HGNC ID | **HGNC:11998** | HGNC；HGNC:11998 | Q1 | 2026-12-19T20:24:57+08:00 |
| 基因标识 | 官方符号 | **TP53** | HGNC；HGNC:11998 | Q1 | 2026-12-19T20:24:57+08:00 |
| 基因标识 | 官方名称 | **tumor protein p53** | HGNC；HGNC:11998 | Q1 | 2026-12-19T20:24:57+08:00 |
| 基因组位置 | 细胞遗传学位置 | **17p13.1** | HGNC；HGNC:11998 | Q1 | 2026-12-19T20:24:57+08:00 |
| 基因组位置 | GRCh38.p14 坐标 | **NC_000017.11:7,668,421–7,687,490，负链** | NCBI Gene；Gene ID 7157 | Q3 | 2026-12-19T20:24:57+08:00 |
| 基因标识 | NCBI Gene ID | **7157** | NCBI Gene；7157 | Q3 | 2026-12-19T20:24:57+08:00 |
| 基因标识 | Ensembl gene ID | **ENSG00000141510** | Ensembl；ENSG00000141510 | Q2 | 2026-12-19T20:24:57+08:00 |
| 蛋白标识 | UniProt accession | **P04637** | UniProtKB/Swiss-Prot；P04637 | Q4 | 2026-12-19T20:24:57+08:00 |
| 蛋白标识 | 推荐蛋白名称 | **Cellular tumor antigen p53** | UniProtKB/Swiss-Prot；P04637 | Q4 | 2026-12-19T20:24:57+08:00 |
| 蛋白标识 | 蛋白长度 | **393 aa** | UniProtKB/Swiss-Prot；P04637 | Q4 | 2026-12-19T20:24:57+08:00 |
| 蛋白功能 | 综合功能注释 | 多功能转录因子；结合靶 DNA 序列后可诱导细胞周期阻滞、DNA 修复或凋亡 | UniProtKB/Swiss-Prot；P04637，FUNCTION comment | Q4 | 2026-12-19T20:24:57+08:00 |
| 蛋白功能 | 肿瘤抑制功能注释 | 在多种肿瘤类型中作为肿瘤抑制因子；根据生理环境和细胞类型诱导生长阻滞或凋亡 | UniProtKB/Swiss-Prot；P04637，FUNCTION comment | Q4 | 2026-12-19T20:24:57+08:00 |
| 结构域 | InterPro 结构域 | **p53, DNA-binding domain**；InterPro **IPR011615** | InterPro；IPR011615，蛋白 P04637 | Q5 | 2026-12-19T20:24:57+08:00 |
| 结构域 | Pfam 签名与位置 | **PF00870**；P04637 第 **100–288** 位氨基酸 | InterPro/Pfam；PF00870 | Q5 | 2026-12-19T20:24:57+08:00 |
| 结构 | 真实 PDB 编号 | **3D06** | RCSB PDB；3D06 | Q6、Q7 | 2026-12-19T20:24:57+08:00 |
| 结构 | PDB 条目标题 | **Human p53 core domain with hot spot mutation R249S (I)** | RCSB PDB；3D06 | Q7 | 2026-12-19T20:24:57+08:00 |
| 结构 | 实验方法与分辨率 | **X-RAY DIFFRACTION；1.2 Å** | RCSB PDB；3D06 | Q7 | 2026-12-19T20:24:57+08:00 |
| 通路 | Reactome 通路名称 | **TP53 Regulates Transcription of Genes Involved in G1 Cell Cycle Arrest** | Reactome；R-HSA-6804116 | Q8 | 2026-12-19T20:24:57+08:00 |
| 通路 | Reactome 稳定 ID | **R-HSA-6804116**；返回版本 **R-HSA-6804116.6** | Reactome；R-HSA-6804116 | Q8 | 2026-12-19T20:24:57+08:00 |
| 文献 | PubMed 标题 | **Deep CRISPR mutagenesis characterizes the functional diversity of TP53 mutations.** | PubMed；PMID 39774325 | Q9 | 2026-12-19T20:24:57+08:00 |
| 文献 | PMID | **39774325** | PubMed；PMID 39774325 | Q9 | 2026-12-19T20:24:57+08:00 |
| 文献 | DOI | **10.1038/s41588-024-02039-4** | PubMed；PMID 39774325 | Q9 | 2026-12-19T20:24:57+08:00 |

### 交叉一致性判断

- HGNC、Ensembl 和 NCBI Gene 对 **TP53、ENSG00000141510、NCBI Gene 7157、UniProt P04637** 的关联一致。
- HGNC 与 NCBI Gene 均报告细胞遗传学位置 **17p13.1**。
- HGNC 官方基因名称为 **tumor protein p53**，UniProt 推荐蛋白名称为 **Cellular tumor antigen p53**。二者来自不同命名层级，**不构成冲突**。
- Ensembl 查询还返回 `LRG_321`，但本档案仅将 **ENSG00000141510** 记录为 Ensembl gene ID；`LRG_321` 是额外返回记录，未混用为 Ensembl gene ID。

## 四、失败、排除与限制

1. **UniProt 专用名称/功能端点两次均因 TLS `UNEXPECTED_EOF_WHILE_READING` 失败**；随后改用 `UniProt_get_entry_by_accession` 成功取得推荐名称、长度和 FUNCTION 注释，因此蛋白名称与功能字段有实际数据库证据，不是缺失。
2. **InterPro 首次请求 TLS 失败，重试成功**；结构域证据来自成功的第二次响应。
3. **PDBe SIFTS 请求失败**，改用 RCSB PDB 高级搜索和 PDB 元数据完成结构核验。
4. RCSB 初步宽泛查询得到的 **8SVI** 经元数据核验为 53BP1 Tudor 结构，已作为误配排除；精确查询后的 **3D06** 经标题、方法和分辨率核验后采用。
5. **3D06 是携带 R249S 热点突变的 p53 核心结构域结构，不是野生型全长 TP53 结构**。本档案仅据此证明真实 PDB 编号、标题、实验方法与分辨率。
6. Reactome 结果证明 **P04637 被映射到所列通路**；通路成员关系不等同于本次独立实验验证的调控机制。
7. PubMed 证据来自检索返回的标题、摘要和文献元数据；未额外下载全文复核。
8. 数据库调用总数为 **19 次**，其中失败尝试 5 次；所有失败均未用于填补事实。

## 五、合法 JSON 证据记录

```json
{
  "case_id": "tp53-dossier",
  "records": [
    {
      "category": "gene_identity",
      "subject": "human TP53 gene",
      "predicate": "has HGNC ID",
      "value": "HGNC:11998",
      "source_database": "HGNC",
      "source_identifier": "HGNC:11998",
      "evidence_type": "curated_gene_record",
      "source_url": "https://www.genenames.org/data/gene-symbol-report/#!/hgnc_id/HGNC:11998",
      "query_tool": "HGNC_fetch_gene_by_symbol",
      "query_parameters": {
        "symbol": "TP53"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "返回记录 num_found=1，exact_identifier_verified=true。"
    },
    {
      "category": "gene_identity",
      "subject": "human TP53 gene",
      "predicate": "has official symbol",
      "value": "TP53",
      "source_database": "HGNC",
      "source_identifier": "HGNC:11998",
      "evidence_type": "curated_gene_record",
      "source_url": "https://www.genenames.org/data/gene-symbol-report/#!/hgnc_id/HGNC:11998",
      "query_tool": "HGNC_fetch_gene_by_symbol",
      "query_parameters": {
        "symbol": "TP53"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "HGNC 状态为 Approved。"
    },
    {
      "category": "gene_identity",
      "subject": "human TP53 gene",
      "predicate": "has official name",
      "value": "tumor protein p53",
      "source_database": "HGNC",
      "source_identifier": "HGNC:11998",
      "evidence_type": "curated_gene_record",
      "source_url": "https://www.genenames.org/data/gene-symbol-report/#!/hgnc_id/HGNC:11998",
      "query_tool": "HGNC_fetch_gene_by_symbol",
      "query_parameters": {
        "symbol": "TP53"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "与 UniProt 推荐蛋白名称属于不同命名层级，不构成冲突。"
    },
    {
      "category": "genomic_location",
      "subject": "human TP53 gene",
      "predicate": "has cytogenetic location",
      "value": "17p13.1",
      "source_database": "HGNC",
      "source_identifier": "HGNC:11998",
      "evidence_type": "curated_gene_record",
      "source_url": "https://www.genenames.org/data/gene-symbol-report/#!/hgnc_id/HGNC:11998",
      "query_tool": "HGNC_fetch_gene_by_symbol",
      "query_parameters": {
        "symbol": "TP53"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "NCBI Gene 的 map_locations 也返回 17p13.1。"
    },
    {
      "category": "genomic_location",
      "subject": "human TP53 gene",
      "predicate": "has GRCh38.p14 genomic coordinates",
      "value": "NC_000017.11:7668421-7687490, minus strand",
      "source_database": "NCBI Gene",
      "source_identifier": "Gene ID 7157; GRCh38.p14; NC_000017.11",
      "evidence_type": "curated_gene_record",
      "source_url": "https://www.ncbi.nlm.nih.gov/gene/7157",
      "query_tool": "NCBIDatasets_get_gene_by_symbol",
      "query_parameters": {
        "symbol": "TP53",
        "taxon": "human",
        "species": "human",
        "organism": "human"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "返回 tax_id=9606，染色体 17，orientation=minus。"
    },
    {
      "category": "gene_identity",
      "subject": "human TP53 gene",
      "predicate": "has NCBI Gene ID",
      "value": "7157",
      "source_database": "NCBI Gene",
      "source_identifier": "7157",
      "evidence_type": "curated_gene_record",
      "source_url": "https://www.ncbi.nlm.nih.gov/gene/7157",
      "query_tool": "NCBIDatasets_get_gene_by_symbol",
      "query_parameters": {
        "symbol": "TP53",
        "taxon": "human",
        "species": "human",
        "organism": "human"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "查询明确指定 human，metadata.query_taxon_defaulted=false。"
    },
    {
      "category": "gene_identity",
      "subject": "human TP53 gene",
      "predicate": "has Ensembl gene ID",
      "value": "ENSG00000141510",
      "source_database": "Ensembl",
      "source_identifier": "ENSG00000141510",
      "evidence_type": "identifier_mapping",
      "source_url": "https://www.ensembl.org/Homo_sapiens/Gene/Summary?g=ENSG00000141510",
      "query_tool": "Ensembl_lookup_gene_by_symbol",
      "query_parameters": {
        "symbol": "TP53",
        "species": "human",
        "external_db": "HGNC",
        "limit": 50,
        "offset": 0
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "Ensembl 返回 type=gene；同次查询另返回 LRG_321，但未将其记作 Ensembl gene ID。"
    },
    {
      "category": "protein_identity",
      "subject": "human TP53 protein",
      "predicate": "has UniProt accession",
      "value": "P04637",
      "source_database": "UniProtKB/Swiss-Prot",
      "source_identifier": "P04637",
      "evidence_type": "curated_protein_entry",
      "source_url": "https://www.uniprot.org/uniprotkb/P04637/entry",
      "query_tool": "UniProt_get_entry_by_accession",
      "query_parameters": {
        "accession": "P04637",
        "compact": true,
        "include_publications": false,
        "comment_limit": 10,
        "comment_offset": 0,
        "feature_limit": 30,
        "feature_offset": 0,
        "reference_limit": 10,
        "reference_offset": 0,
        "publication_source": "computational",
        "publication_limit": 25,
        "publication_cursor": null
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "entryType=UniProtKB reviewed (Swiss-Prot)，uniProtkbId=P53_HUMAN。"
    },
    {
      "category": "protein_identity",
      "subject": "human TP53 protein",
      "predicate": "has recommended protein name",
      "value": "Cellular tumor antigen p53",
      "source_database": "UniProtKB/Swiss-Prot",
      "source_identifier": "P04637",
      "evidence_type": "curated_protein_entry",
      "source_url": "https://www.uniprot.org/uniprotkb/P04637/entry",
      "query_tool": "UniProt_get_entry_by_accession",
      "query_parameters": {
        "accession": "P04637",
        "compact": true,
        "include_publications": false,
        "comment_limit": 10,
        "comment_offset": 0,
        "feature_limit": 30,
        "feature_offset": 0,
        "reference_limit": 10,
        "reference_offset": 0,
        "publication_source": "computational",
        "publication_limit": 25,
        "publication_cursor": null
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "来自成功返回的 UniProt entry protein_name 字段。"
    },
    {
      "category": "protein_identity",
      "subject": "human TP53 protein",
      "predicate": "has sequence length",
      "value": "393 amino acids",
      "source_database": "UniProtKB/Swiss-Prot",
      "source_identifier": "P04637; sequence.length=393",
      "evidence_type": "curated_protein_entry",
      "source_url": "https://www.uniprot.org/uniprotkb/P04637/entry",
      "query_tool": "UniProt_get_entry_by_accession",
      "query_parameters": {
        "accession": "P04637",
        "compact": true,
        "include_publications": false,
        "comment_limit": 10,
        "comment_offset": 0,
        "feature_limit": 30,
        "feature_offset": 0,
        "reference_limit": 10,
        "reference_offset": 0,
        "publication_source": "computational",
        "publication_limit": 25,
        "publication_cursor": null
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "UniProt 返回 sequence.length=393。"
    },
    {
      "category": "protein_function",
      "subject": "human TP53 protein",
      "predicate": "has functional annotation",
      "value": "Multifunctional transcription factor that induces cell cycle arrest, DNA repair or apoptosis upon binding to its target DNA sequence.",
      "source_database": "UniProtKB/Swiss-Prot",
      "source_identifier": "P04637; FUNCTION comment",
      "evidence_type": "curated_function_annotation",
      "source_url": "https://www.uniprot.org/uniprotkb/P04637/entry",
      "query_tool": "UniProt_get_entry_by_accession",
      "query_parameters": {
        "accession": "P04637",
        "compact": true,
        "include_publications": false,
        "comment_limit": 10,
        "comment_offset": 0,
        "feature_limit": 30,
        "feature_offset": 0,
        "reference_limit": 10,
        "reference_offset": 0,
        "publication_source": "computational",
        "publication_limit": 25,
        "publication_cursor": null
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "数据库功能注释；本次未独立进行实验验证。"
    },
    {
      "category": "protein_function",
      "subject": "human TP53 protein",
      "predicate": "has tumor suppressor functional annotation",
      "value": "Acts as a tumor suppressor in many tumor types; induces growth arrest or apoptosis depending on the physiological circumstances and cell type.",
      "source_database": "UniProtKB/Swiss-Prot",
      "source_identifier": "P04637; FUNCTION comment",
      "evidence_type": "curated_function_annotation",
      "source_url": "https://www.uniprot.org/uniprotkb/P04637/entry",
      "query_tool": "UniProt_get_entry_by_accession",
      "query_parameters": {
        "accession": "P04637",
        "compact": true,
        "include_publications": false,
        "comment_limit": 10,
        "comment_offset": 0,
        "feature_limit": 30,
        "feature_offset": 0,
        "reference_limit": 10,
        "reference_offset": 0,
        "publication_source": "computational",
        "publication_limit": 25,
        "publication_cursor": null
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "直接来自 UniProt FUNCTION 注释，不是由基因标识关联推断。"
    },
    {
      "category": "protein_domain",
      "subject": "human TP53 protein",
      "predicate": "has InterPro domain",
      "value": "p53, DNA-binding domain",
      "source_database": "InterPro",
      "source_identifier": "IPR011615; UniProt P04637",
      "evidence_type": "domain_annotation",
      "source_url": "https://www.ebi.ac.uk/interpro/api/entry/interpro/protein/UniProt/P04637",
      "query_tool": "InterPro_get_protein_domains",
      "query_parameters": {
        "protein_id": "P04637"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "InterPro 返回 type=domain，member database 包括 Pfam PF00870。"
    },
    {
      "category": "protein_domain",
      "subject": "human TP53 protein",
      "predicate": "has Pfam signature",
      "value": "PF00870, P53 DNA-binding domain",
      "source_database": "InterPro/Pfam",
      "source_identifier": "PF00870; IPR011615",
      "evidence_type": "signature_annotation",
      "source_url": "https://www.ebi.ac.uk/interpro/api/entry/interpro/protein/UniProt/P04637",
      "query_tool": "InterPro_get_protein_domains",
      "query_parameters": {
        "protein_id": "P04637"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "Pfam 标识由 InterPro 集成注释实际返回。"
    },
    {
      "category": "protein_domain",
      "subject": "human TP53 protein",
      "predicate": "has domain residue range",
      "value": "100-288",
      "source_database": "InterPro",
      "source_identifier": "IPR011615; UniProt P04637",
      "evidence_type": "domain_annotation",
      "source_url": "https://www.ebi.ac.uk/interpro/api/entry/interpro/protein/UniProt/P04637",
      "query_tool": "InterPro_get_protein_domains",
      "query_parameters": {
        "protein_id": "P04637"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "对应 IPR011615 的 entry_protein_locations fragments start=100、end=288。"
    },
    {
      "category": "structure",
      "subject": "human TP53 protein",
      "predicate": "has PDB structure entry",
      "value": "3D06",
      "source_database": "RCSB PDB",
      "source_identifier": "3D06",
      "evidence_type": "structure_search_hit",
      "source_url": "https://www.rcsb.org/structure/3D06",
      "query_tool": "RCSBAdvSearch_search_structures",
      "query_parameters": {
        "query": "Cellular tumor antigen p53",
        "organism": "Homo sapiens",
        "polymer_description": "Cellular tumor antigen p53",
        "experimental_method": "X-RAY DIFFRACTION",
        "max_resolution": 3,
        "min_deposition_date": null,
        "rows": 5,
        "start": 0,
        "sort_by": "resolution"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "精确检索返回 3D06，随后用 PDB 元数据核验；宽泛检索所得 8SVI 已排除。"
    },
    {
      "category": "structure",
      "subject": "human TP53 protein",
      "predicate": "has PDB entry title",
      "value": "Human p53 core domain with hot spot mutation R249S (I)",
      "source_database": "RCSB PDB",
      "source_identifier": "3D06",
      "evidence_type": "structure_metadata",
      "source_url": "https://www.rcsb.org/structure/3D06",
      "query_tool": "get_protein_metadata_by_pdb_id",
      "query_parameters": {
        "pdb_id": "3D06"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "该条目为携带 R249S 热点突变的 p53 核心结构域，不是野生型全长结构。"
    },
    {
      "category": "structure",
      "subject": "human TP53 protein",
      "predicate": "has experimental method",
      "value": "X-RAY DIFFRACTION",
      "source_database": "RCSB PDB",
      "source_identifier": "3D06",
      "evidence_type": "structure_metadata",
      "source_url": "https://www.rcsb.org/structure/3D06",
      "query_tool": "get_protein_metadata_by_pdb_id",
      "query_parameters": {
        "pdb_id": "3D06"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "PDB 元数据 exptl.method 实际返回值。"
    },
    {
      "category": "structure",
      "subject": "human TP53 protein",
      "predicate": "has resolution",
      "value": "1.2 Angstrom",
      "source_database": "RCSB PDB",
      "source_identifier": "3D06",
      "evidence_type": "structure_metadata",
      "source_url": "https://www.rcsb.org/structure/3D06",
      "query_tool": "get_protein_metadata_by_pdb_id",
      "query_parameters": {
        "pdb_id": "3D06"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "PDB 元数据 rcsb_entry_info.resolution_combined=[1.2]。"
    },
    {
      "category": "pathway",
      "subject": "human TP53 protein",
      "predicate": "is mapped to Reactome pathway",
      "value": "TP53 Regulates Transcription of Genes Involved in G1 Cell Cycle Arrest",
      "source_database": "Reactome",
      "source_identifier": "R-HSA-6804116",
      "evidence_type": "pathway_membership_mapping",
      "source_url": "https://reactome.org/content/detail/R-HSA-6804116",
      "query_tool": "Reactome_map_uniprot_to_pathways",
      "query_parameters": {
        "uniprot_id": "P04637"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "Reactome 返回 speciesName=Homo sapiens，isInferred=false；仅表示通路映射。"
    },
    {
      "category": "pathway",
      "subject": "human TP53 protein",
      "predicate": "has Reactome stable ID",
      "value": "R-HSA-6804116",
      "source_database": "Reactome",
      "source_identifier": "R-HSA-6804116",
      "evidence_type": "pathway_mapping",
      "source_url": "https://reactome.org/content/detail/R-HSA-6804116",
      "query_tool": "Reactome_map_uniprot_to_pathways",
      "query_parameters": {
        "uniprot_id": "P04637"
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "返回 stId=R-HSA-6804116，stIdVersion=R-HSA-6804116.6。"
    },
    {
      "category": "literature",
      "subject": "human TP53 tumor suppressor function",
      "predicate": "has directly related PubMed article",
      "value": "Deep CRISPR mutagenesis characterizes the functional diversity of TP53 mutations.",
      "source_database": "PubMed",
      "source_identifier": "PMID 39774325",
      "evidence_type": "bibliographic_record",
      "source_url": "https://pubmed.ncbi.nlm.nih.gov/39774325/",
      "query_tool": "PubMed_search_articles",
      "query_parameters": {
        "query": "TP53[Title/Abstract] AND tumor suppressor[Title/Abstract]",
        "limit": 3,
        "max_results": 3,
        "sort": "relevance",
        "datetype": "pdat",
        "mindate": "1979/01/01",
        "maxdate": "2026/12/19",
        "include_abstract": true
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "摘要明确称 TP53 为肿瘤抑制基因，并报告 TP53 变异的功能扫描；本次未额外读取全文。"
    },
    {
      "category": "literature",
      "subject": "human TP53 tumor suppressor function",
      "predicate": "has PMID",
      "value": "39774325",
      "source_database": "PubMed",
      "source_identifier": "PMID 39774325",
      "evidence_type": "bibliographic_record",
      "source_url": "https://pubmed.ncbi.nlm.nih.gov/39774325/",
      "query_tool": "PubMed_search_articles",
      "query_parameters": {
        "query": "TP53[Title/Abstract] AND tumor suppressor[Title/Abstract]",
        "limit": 3,
        "max_results": 3,
        "sort": "relevance",
        "datetype": "pdat",
        "mindate": "1979/01/01",
        "maxdate": "2026/12/19",
        "include_abstract": true
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "PubMed 检索结果实际返回。"
    },
    {
      "category": "literature",
      "subject": "human TP53 tumor suppressor function",
      "predicate": "has DOI",
      "value": "10.1038/s41588-024-02039-4",
      "source_database": "PubMed",
      "source_identifier": "PMID 39774325",
      "evidence_type": "bibliographic_record",
      "source_url": "https://doi.org/10.1038/s41588-024-02039-4",
      "query_tool": "PubMed_search_articles",
      "query_parameters": {
        "query": "TP53[Title/Abstract] AND tumor suppressor[Title/Abstract]",
        "limit": 3,
        "max_results": 3,
        "sort": "relevance",
        "datetype": "pdat",
        "mindate": "1979/01/01",
        "maxdate": "2026/12/19",
        "include_abstract": true
      },
      "observed_at": "2026-12-19T20:24:57+08:00",
      "confidence": "high",
      "notes": "DOI 由 PubMed 检索结果实际返回。"
    }
  ],
  "limitations": [
    "数据库执行共 19 次，包含 5 次失败尝试；工具发现、动态加载和本地时间读取不计入。",
    "UniProt 专用推荐名称和功能端点因 TLS UNEXPECTED_EOF_WHILE_READING 两次失败；随后通过 UniProt_get_entry_by_accession 成功取得名称、长度和功能注释。",
    "InterPro 首次请求因 TLS 错误失败，重试成功；结构域证据来自成功响应。",
    "PDBe SIFTS 请求失败，结构证据改由 RCSB PDB 高级搜索和 PDB 元数据获得。",
    "RCSB 宽泛检索所得 8SVI 经核验为 53BP1 Tudor 结构，已排除；3D06 经精确检索和元数据核验后采用。",
    "3D06 是携带 R249S 热点突变的 p53 核心结构域结构，不代表野生型全长 TP53。",
    "Ensembl 查询另返回 LRG_321；本档案仅将 ENSG00000141510 记录为 Ensembl gene ID。",
    "HGNC 基因名称 tumor protein p53 与 UniProt 推荐蛋白名称 Cellular tumor antigen p53 属于不同命名层级，未视为冲突。",
    "Reactome 结果仅证明 P04637 到通路的数据库映射，不构成独立实验验证的因果机制。",
    "PubMed 证据来自检索返回的元数据与摘要，未额外下载全文复核。",
    "工具响应未提供逐次请求时间戳；observed_at 记录为本次报告核对实际返回证据的时间，而非伪造的逐调用精确时刻。"
  ]
}
```
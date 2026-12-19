# BioWorkbench v0.3 Metadata Stratified Quality Check

Review status: pending manual evidence review

## Scope and method

- Sample size: **320 unique tools** (four non-overlapping strata of 80: common sources, long-tail sources, cross-domain tools, and previously unclassified tools).
- Coverage in this sample: **236 source categories** and **13 catalog domains**.
- Sampling is deterministic: SHA-256 ordering of immutable tool IDs, with round-robin selection within each stratum.
- Review compares `nameZh`, `nameEn`, and both summaries with the original tool ID, category, catalog description, and parameter evidence. Proper nouns and algorithm names are checked explicitly.
- This is metadata/evidence review, not execution testing of upstream tools.

## Naming accuracy

Manual review has not been marked complete; no accuracy percentage is claimed yet.

## Corpus and refinement statistics

- Corpus: 3179 records; LLM-refined: 860; deterministic rule only: 2319.
- Unknown species (explicitly flagged): 2577.
- Unknown subdomains (explicitly flagged): 2021.
- Missing dependency evidence (explicitly flagged): 3179.
- English summaries copied verbatim from the raw first description sentence: 0.

## Issues found

Pending completion of evidence review.

## Known limitations

- `species: ["unknown"]` means the catalog/schema did not provide sufficient support; it does not assert lack of organism support.
- The catalog has no `required_packages` fields, so absent dependency evidence remains explicitly uncertain rather than being interpreted as proof of no dependencies.
- `upstreamVersion` is the catalog-wide ToolUniverse backend version, not an independently verified version of each external resource.
- Stratified review estimates sampled metadata quality; it is not a claim that every unreviewed summary is flawless.

## Full stratified review ledger

| # | Stratum | Tool ID | Chinese display name | English display name | Verdict |
|---:|---|---|---|---|---|
| 1 | common-source | `ChEMBL_search_substructure` | ChEMBL 子结构检索 | ChEMBL substructure search | Pending |
| 2 | common-source | `ADA_list_standards_sections` | 列出 ADA 糖尿病诊疗标准章节 | List ADA Standards of Care sections | Pending |
| 3 | common-source | `MedicalTermNormalizer` | 获取 medical 术语 normalizer | Get medical term normalizer | Pending |
| 4 | common-source | `AlphaGenome_predict_interval` | 预测 AlphaGenome 基因组区间 | Predict AlphaGenome interval | Pending |
| 5 | common-source | `Boltz_delete_small_molecule_library_screen_data` | 删除 Boltz 小分子库筛选数据 | Delete Boltz small molecule library screen data | Pending |
| 6 | common-source | `BVBRC_search_pathways` | 检索 BV-BRC 代谢通路 | Search BV-BRC metabolic pathways | Pending |
| 7 | common-source | `cBioPortal_get_gene_panel_genes` | 获取 cBioPortal 基因 panel 基因 | Get cBioPortal gene panel genes | Pending |
| 8 | common-source | `civic_search_assertions` | CIViC 断言检索 | Search CIViC assertions | Pending |
| 9 | common-source | `ClinicalCalc_Wells_PE` | Wells 肺栓塞评分计算器 | Wells PE Score Calculator | Pending |
| 10 | common-source | `extract_clinical_trial_adverse_events` | 提取 ClinicalTrials.gov 临床试验不良事件 | Extract ClinicalTrials.gov clinical trial adverse events | Pending |
| 11 | common-source | `DNA_golden_gate_design` | Golden Gate设计 | Golden Gate Design | Pending |
| 12 | common-source | `EBIProteins_get_hpp_peptides` | 获取 EBI Proteins HPP 肽段证据 | Get EBI Proteins HPP peptide evidence | Pending |
| 13 | common-source | `ensembl_get_genetree` | 获取 Ensembl 基因树 | Get Ensembl gene tree | Pending |
| 14 | common-source | `Epidemiology_nnt` | 流行病学 NNT 与 NNH 计算 | Epidemiology NNT and NNH calculation | Pending |
| 15 | common-source | `GEO_search_chipseq_datasets` | 检索 GEO chipseq 数据集 | Search GEO chipseq datasets | Pending |
| 16 | common-source | `euhealthinfo_search_covid_19` | 检索 EU Health COVID-19 数据 | Search EU Health COVID-19 data | Pending |
| 17 | common-source | `FAERS_count_reactions_by_drug_event` | 按药物事件统计 openFDA FAERS 反应 | Count openFDA FAERS reactions by drug event | Pending |
| 18 | common-source | `FDA_get_active_ingredient_info_by_drug_name` | 按药物名称获取 openFDA Drug Label active 成分信息 | Get openFDA Drug Label active ingredient by drug name | Pending |
| 19 | common-source | `gnomad_search_genes` | 检索 gnomAD 基因 | Search gnomAD genes | Pending |
| 20 | common-source | `GTEx_get_tissue_sites` | 获取 GTEx 组织 sites | Get GTEx tissue sites | Pending |
| 21 | common-source | `CTFPHC_list_guidelines` | 列出 CTFPHC 指南 | List CTFPHC guidelines | Pending |
| 22 | common-source | `gwas_search_snps` | 检索 GWAS Catalog snps | Search GWAS Catalog snps | Pending |
| 23 | common-source | `HPA_get_comparative_expression_by_gene_and_cellline` | 按基因与 cellline获取 Human Protein Atlas comparative 表达 | Get Human Protein Atlas comparative expression by gene and cellline | Pending |
| 24 | common-source | `NvidiaNIM_openfold3` | 预测 nvidia NIM openfold3 | Predict nvidia NIM openfold3 | Pending |
| 25 | common-source | `OpenFDA_search_drug_enforcement` | 检索 openFDA 药物 enforcement | Search openFDA drug enforcement | Pending |
| 26 | common-source | `OpenNIH_funding_growth` | 计算 NIH RePORTER open NIH funding growth | Calculate NIH RePORTER open NIH funding growth | Pending |
| 27 | common-source | `OpenTargets_get_disease_ancestors_parents_by_efoId` | 按EFO 标识符获取 Open Targets 疾病祖先节点父节点 | Get Open Targets disease ancestors parents by EFO ID | Pending |
| 28 | common-source | `PubChem_get_compound_2D_image_by_CID` | 按CID获取 PubChem 化合物 2 d 图像 | Get PubChem compound 2 d image by CID | Pending |
| 29 | common-source | `get_sequence_lengths_by_pdb_id` | 按PDB 标识符获取 RCSB PDB 序列 lengths | Get RCSB PDB sequence lengths by PDB ID | Pending |
| 30 | common-source | `Reactome_get_diseases` | 获取 Reactome 疾病 | Get Reactome diseases | Pending |
| 31 | common-source | `get_pykalman_info` | 获取 pykalman 信息 | Get pykalman info | Pending |
| 32 | common-source | `get_dscribe_info` | 获取 dscribe 信息 | Get dscribe info | Pending |
| 33 | common-source | `get_pyranges_info` | 获取 pyranges 信息 | Get pyranges info | Pending |
| 34 | common-source | `get_deepxde_info` | 获取 deepxde 信息 | Get deepxde info | Pending |
| 35 | common-source | `get_numpy_info` | 获取 numpy 信息 | Get numpy info | Pending |
| 36 | common-source | `get_scvelo_info` | 获取 scvelo 信息 | Get scvelo info | Pending |
| 37 | common-source | `get_nglview_info` | 获取 nglview 信息 | Get nglview info | Pending |
| 38 | common-source | `get_holoviews_info` | 获取 holoviews 信息 | Get holoviews info | Pending |
| 39 | common-source | `UniProt_get_entry_by_accession` | 按登录号获取 UniProt 蛋白条目 | Get UniProt protein entry by accession | Pending |
| 40 | common-source | `drugbank_get_drug_name_and_description_by_pathway_name` | 按通路名称获取 DrugBank 药物名称与描述 | Get drug name and description by pathway name | Pending |
| 41 | common-source | `ChEMBL_search_cell_lines` | 检索 Ch EMBL 细胞 lines | Search Ch EMBL cell lines | Pending |
| 42 | common-source | `AHA_ACC_get_guideline` | 获取 ACC/AHA/ADA/NCCN 指南 | Get ACC/AHA/ADA/NCCN guideline | Pending |
| 43 | common-source | `ProtocolOptimizer` | 获取 protocol optimizer | Get protocol optimizer | Pending |
| 44 | common-source | `AlphaGenome_atlas_lookup_variant` | 查询 AlphaGenome Atlas 变异 | Look up AlphaGenome Atlas variant | Pending |
| 45 | common-source | `Boltz_get_workspace_spending_limit` | 获取 Boltz 工作区 spending limit | Get Boltz workspace spending limit | Pending |
| 46 | common-source | `BVBRC_search_protein_structures` | 检索 BV-BRC 蛋白结构 | Search BV-BRC protein structures | Pending |
| 47 | common-source | `cBioPortal_get_patients` | 获取 cBioPortal 患者 | Get cBioPortal patients | Pending |
| 48 | common-source | `civic_get_assertion` | CIViC 断言获取 | Get CIViC assertion | Pending |
| 49 | common-source | `ClinicalCalc_Anion_Gap` | 血清阴离子间隙计算器 | ClinicalCalc Anion Gap Calculator | Pending |
| 50 | common-source | `ClinicalTrials_get_database_stats` | ClinicalTrials.gov 数据库统计 | ClinicalTrials.gov Database Statistics | Pending |
| 51 | common-source | `DNA_find_orfs` | 开放阅读框查找 | Open Reading Frame Finder | Pending |
| 52 | common-source | `EBIProteins_get_features` | 获取 EBI Proteins 蛋白质特征 | Get EBI Proteins protein features | Pending |
| 53 | common-source | `ensembl_get_xrefs` | 获取 Ensembl 交叉引用 | Get Ensembl xrefs | Pending |
| 54 | common-source | `Epidemiology_standardize` | 流行病学年龄标准化计算 | Epidemiology standardization | Pending |
| 55 | common-source | `ENCODE_search_microrna_experiments` | 检索 ENCODE microRNA 实验 | Search ENCODE microRNA experiments | Pending |
| 56 | common-source | `euhealthinfo_search_alcohol_tobacco_psychoactive_use` | 检索 EU Health 酒精、烟草与精神活性物质使用数据 | Search EU Health alcohol, tobacco and psychoactive substance use | Pending |
| 57 | common-source | `FAERS_count_additive_adverse_reactions` | 统计 openFDA FAERS additive 不良反应 | Count openFDA FAERS additive adverse reactions | Pending |
| 58 | common-source | `FDA_get_abuse_dependence_info_by_drug_name` | 按药物名称获取 openFDA Drug Label abuse dependence 信息 | Get openFDA Drug Label abuse dependence by drug name | Pending |
| 59 | common-source | `gnomad_get_variant` | 获取 gnomAD 变异 | Get gnomAD variant | Pending |
| 60 | common-source | `GTEx_get_single_nucleus_expression` | 获取 GTEx single nucleus 表达 | Get GTEx single nucleus expression | Pending |
| 61 | common-source | `PubMed_Guidelines_Search` | 检索 Pub Med Guidelines 记录 | Search Pub Med Guidelines records | Pending |
| 62 | common-source | `gwas_get_snps_for_gene` | 获取用于基因的GWAS Catalog snps | Get GWAS Catalog snps for gene | Pending |
| 63 | common-source | `HPA_get_rna_expression_in_specific_tissues` | 获取指定组织中的Human Protein Atlas RNA 表达 | Get Human Protein Atlas RNA expression in specific tissues | Pending |
| 64 | common-source | `NvidiaNIM_rfd4_proteina` | 获取 NVIDIA NIM rfd4 proteina | Get NVIDIA NIM rfd4 proteina | Pending |
| 65 | common-source | `OpenFDA_search_drug_labels` | 检索 openFDA 药物说明书 | Search openFDA drug labels | Pending |
| 66 | common-source | `OpenNIH_institution_concentration` | 计算 NIH RePORTER open NIH institution concentration | Calculate NIH RePORTER open NIH institution concentration | Pending |
| 67 | common-source | `OpenTargets_get_associated_targets_by_drug_chemblId` | 按药物 ChEMBL 标识符获取 Open Targets 相关靶点 | Get Open Targets associated targets by drug ChEMBL ID | Pending |
| 68 | common-source | `PubChem_get_compound_xrefs_by_CID` | 按CID获取 PubChem 化合物 xrefs | Get PubChem compound xrefs by CID | Pending |
| 69 | common-source | `get_ligand_smiles_by_chem_comp_id` | 按chem comp 标识符获取 RCSB PDB 配体 SMILES | Get RCSB PDB ligand SMILES by chem comp ID | Pending |
| 70 | common-source | `Reactome_get_event_ancestors` | 获取 Reactome 事件祖先节点 | Get Reactome event ancestors | Pending |
| 71 | common-source | `get_pymed_info` | 获取 pymed 信息 | Get pymed info | Pending |
| 72 | common-source | `get_openbabel_info` | 获取 openbabel 信息 | Get openbabel info | Pending |
| 73 | common-source | `get_deeptools_info` | 获取 deeptools 信息 | Get deeptools info | Pending |
| 74 | common-source | `get_schnetpack_info` | 获取 schnetpack 信息 | Get schnetpack info | Pending |
| 75 | common-source | `get_optlang_info` | 获取 optlang 信息 | Get optlang info | Pending |
| 76 | common-source | `get_cellrank_info` | 获取 cellrank 信息 | Get cellrank info | Pending |
| 77 | common-source | `get_openmm_info` | 获取 openmm 信息 | Get openmm info | Pending |
| 78 | common-source | `get_seaborn_info` | 获取 seaborn 信息 | Get seaborn info | Pending |
| 79 | common-source | `UniProt_get_features_by_accession` | 按登录号获取 UniProt 特征 | Get UniProt features by accession | Pending |
| 80 | common-source | `drugbank_get_safety_by_drug_name_or_drugbank_id` | 按名称或 DrugBank ID 获取药物安全性信息 | Get safety information by drug name or DrugBank ID | Pending |
| 81 | long-tail | `enrichr_gene_enrichment_analysis` | Enrichr 基因-通路连通性分析 | Enrichr gene enrichment connectivity analysis | Pending |
| 82 | long-tail | `humanbase_ppi_analysis` | 检索 Human Base humanbase ppi analysis | Retrieve Human Base humanbase ppi analysis | Pending |
| 83 | long-tail | `Addgene_search_plasmids` | 检索 Addgene 质粒目录 | Search Addgene plasmid catalog | Pending |
| 84 | long-tail | `AdverseEventPredictionQuestionGeneratorWithContext` | 预测 Adverse Event 不良事件预测 question generator 使用 context | Predict adverse event prediction question generator with context | Pending |
| 85 | long-tail | `AFLOW_get_material` | 获取 AFLOW material | Get AFLOW material | Pending |
| 86 | long-tail | `AFND_search_hla_allele_frequencies` | 检索 AFND hla 等位基因频率 | Search AFND hla allele frequencies | Pending |
| 87 | long-tail | `AgingCohort_search` | 检索 Aging Cohort 记录 | Search Aging Cohort records | Pending |
| 88 | long-tail | `AllenCellTypes_search_specimens` | 检索 Allen Cell Types specimens | Search Allen Cell Types specimens | Pending |
| 89 | long-tail | `AlphaFill_get_transplants` | 获取 AlphaFill 移植配体 | Get AlphaFill transplants | Pending |
| 90 | long-tail | `alphafold_get_prediction` | 获取 AlphaFold 三维结构预测 | Get AlphaFold prediction | Pending |
| 91 | long-tail | `AlphaMissense_get_variant_score` | 获取 AlphaMissense 错义变异分类 | Get AlphaMissense variant score | Pending |
| 92 | long-tail | `AMPSphere_get_amp` | 获取 AMPSphere 抗菌肽记录 | Get AMPSphere AMP record | Pending |
| 93 | long-tail | `Anaconda_search_packages` | 检索 Anaconda 软件包 | Search Anaconda packages | Pending |
| 94 | long-tail | `AntibodyRegistry_get_by_rrid` | 按 RRID 获取抗体记录 | Get Antibody Registry record by RRID | Pending |
| 95 | long-tail | `AOPWiki_get_key_event` | 获取 AOP-Wiki 关键事件 | Get AOP-Wiki key event | Pending |
| 96 | long-tail | `APPRIS_get_functional_annotations` | 获取 APPRIS 功能注释 | Get APPRIS functional annotations | Pending |
| 97 | long-tail | `ARCHS4_get_gene_expression` | 获取 ARCHS4 基因表达 | Get ARCHS4 gene expression | Pending |
| 98 | long-tail | `ArtIC_search_artworks` | 检索 ArtIC 艺术品 | Search ArtIC artworks | Pending |
| 99 | long-tail | `ArXiv_get_pdf_snippets` | 获取 arXiv 论文 PDF 片段 | Get arXiv PDF snippets | Pending |
| 100 | long-tail | `BacDive_get_strain` | 获取 BacDive 菌株表型 | Get BacDive strain | Pending |
| 101 | long-tail | `BAR_get_rnaseq_expression` | 获取 BAR RNA-seq 表达 | Get BAR RNA-seq expression | Pending |
| 102 | long-tail | `Bgee_get_gene_expression` | 获取 Bgee 基因表达数据 | Get Bgee gene expression | Pending |
| 103 | long-tail | `BGPT_search_paper_evidence` | 检索 BGPT 论文证据 | Search BGPT paper evidence | Pending |
| 104 | long-tail | `Bioconductor_get_package` | 获取 Bioconductor 软件包详情 | Get Bioconductor package details | Pending |
| 105 | long-tail | `BioGRIDORCS_get_screen` | 获取 BioGRID-ORCS 单个筛选结果 | Get BioGRID-ORCS screen results | Pending |
| 106 | long-tail | `BioRxiv_get_preprint` | 获取 bioRxiv 预印本 | Get bioRxiv preprint | Pending |
| 107 | long-tail | `BioRxiv_list_recent_preprints` | 列出 bioRxiv 近期预印本 | List recent bioRxiv preprints | Pending |
| 108 | long-tail | `BLAST_nucleotide_search` | BLAST 核苷酸序列检索 | BLAST nucleotide search | Pending |
| 109 | long-tail | `BOLDSystems_search_by_taxon` | 按分类单元检索 BOLD Systems 记录 | Search BOLD Systems records by taxon | Pending |
| 110 | long-tail | `BRCAExchange_search_variants` | 检索 BRCA Exchange 变异 | Search BRCA Exchange variants | Pending |
| 111 | long-tail | `BridgeDb_xrefs` | 映射 BridgeDb 跨数据库标识符 | Map BridgeDb cross-database identifiers | Pending |
| 112 | long-tail | `BugSigDB_search_signatures` | 检索 BugSigDB 微生物特征 | Search BugSigDB microbial signatures | Pending |
| 113 | long-tail | `CADD_get_variant_score` | 获取 CADD 变异评分 | Get CADD variant score | Pending |
| 114 | long-tail | `CancerPPD2_search_peptides` | 检索 CancerPPD 2.0 抗癌肽 | Search CancerPPD 2.0 anticancer peptides | Pending |
| 115 | long-tail | `CancerVar_classify_variant` | CancerVar 体细胞变异分类 | Classify CancerVar variant | Pending |
| 116 | long-tail | `Carbon_A_list_benchmark_genomes` | 列出 Carbon-A 基准基因组 | List Carbon-A benchmark genomes | Pending |
| 117 | long-tail | `cdc_data_aggregate` | 运行 CDC 数据聚合 | Run CDC data aggregate | Pending |
| 118 | long-tail | `CEDA_search_datasets` | 检索 CEDA 数据集 | Search CEDA datasets | Pending |
| 119 | long-tail | `CellModelPassports_get_model_datafiles` | Cell Model Passports 模型数据文件查询 | Cell Model Passports model data files | Pending |
| 120 | long-tail | `cellosaurus_search_cell_lines` | Cellosaurus 细胞系检索 | Cellosaurus search cell lines | Pending |
| 121 | long-tail | `CellPainting_get_screen_plates` | Cell Painting 筛选板列表 | Cell Painting get screen plates | Pending |
| 122 | long-tail | `Cellpose_segment_image` | Cellpose 图像分割 | Cellpose segment image | Pending |
| 123 | long-tail | `CellTypist_search_models` | CellTypist 模型检索 | CellTypist search models | Pending |
| 124 | long-tail | `CxGDisc_get_collection` | 获取 CELLxGENE Discover 集合详情 | Get CELLxGENE Discover collection details | Pending |
| 125 | long-tail | `ChannelsDB_get_channels_cofactor` | 获取 ChannelsDB 辅因子通道数据 | Get ChannelsDB cofactor channel data | Pending |
| 126 | long-tail | `Chem_sa_score` | 计算分子合成可及性评分 | Compute synthetic accessibility score | Pending |
| 127 | long-tail | `ClassyFire_classify_by_inchikey` | 按 InChIKey 进行 ClassyFire 化学分类 | Classify by InChIKey with ClassyFire | Pending |
| 128 | long-tail | `ClinGenAllele_lookup_hgvs` | 按 HGVS 查询 ClinGen Allele Registry | Look up ClinGen Allele Registry by HGVS | Pending |
| 129 | long-tail | `ClinGenAR_lookup_allele` | 按 HGVS 查询 ClinGen Allele Registry 等位基因 | Look up ClinGen Allele Registry allele by HGVS | Pending |
| 130 | long-tail | `ClinGen_dosage_by_gene` | 按基因获取 ClinGen 剂量敏感性 | Get ClinGen dosage sensitivity by gene | Pending |
| 131 | long-tail | `clinical_trial_ae_severity_test` | 临床试验不良事件严重程度统计检验 | Clinical trial adverse-event severity test | Pending |
| 132 | long-tail | `ClinVar_search_variants` | 检索 ClinVar 变异 | Search ClinVar Variants | Pending |
| 133 | long-tail | `ClinVar_get_submitted_records` | 获取 ClinVar 逐提交者记录 | Get ClinVar Submitted Records | Pending |
| 134 | long-tail | `ClusPro_submit_peptide_docking` | 提交 ClusPro 多肽对接任务 | Submit ClusPro Peptide Docking | Pending |
| 135 | long-tail | `CMSOpenPayments_search_payments` | 检索 CMS Open Payments 支付记录 | Search CMS Open Payments Payments | Pending |
| 136 | long-tail | `COCONUT_get_compound` | 获取 COCONUT 天然产物化合物 | Get COCONUT Compound | Pending |
| 137 | long-tail | `COD_get_structure` | 获取 Crystallography Open Database 结构记录 | Get Crystallography Open Database Structure | Pending |
| 138 | long-tail | `CodonUsage_get_optimal_codons` | 获取最优密码子 | Get optimal codons | Pending |
| 139 | long-tail | `Coexpression_modules` | 检测共表达模块 | Detect coexpression modules | Pending |
| 140 | long-tail | `CoL_get_children` | 获取 Catalogue of Life 子分类单元 | Get Catalogue of Life child taxa | Pending |
| 141 | long-tail | `Coloc_abf_test` | 贝叶斯共定位检验 | Bayesian colocalization test | Pending |
| 142 | long-tail | `ComplexPortal_get_complex` | 获取 Complex Portal 蛋白复合物详情 | Get Complex Portal complex details | Pending |
| 143 | long-tail | `gather_disease_profile` | 获取 Gather 疾病谱 | Get Gather disease profile | Pending |
| 144 | long-tail | `gather_drug_profile` | 获取 Gather 药物谱 | Get Gather drug profile | Pending |
| 145 | long-tail | `gather_gene_disease_associations` | 查询 Compound Gene Disease gather 基因疾病关联 | Query Compound Gene Disease gather gene disease associations | Pending |
| 146 | long-tail | `resolve_identifier_for_gene_or_protein` | 解析用于基因或蛋白的Compound Identifier 标识符 | Resolve Compound Identifier identifier for gene or protein | Pending |
| 147 | long-tail | `gather_target_profile` | 获取 Gather 靶点谱 | Get Gather target profile | Pending |
| 148 | long-tail | `annotate_variant_multi_source` | 多数据库变异综合注释 | Multi-source variant annotation | Pending |
| 149 | long-tail | `ConoServer_search_conopeptides` | 检索 ConoServer 芋螺肽 | Search ConoServer conopeptides | Pending |
| 150 | long-tail | `Consensus_search_papers` | 检索 Consensus 论文 | Search Consensus papers | Pending |
| 151 | long-tail | `CORE_search_papers` | 检索 CORE 开放获取论文 | Search CORE open-access papers | Pending |
| 152 | long-tail | `CORUM_get_complex` | 获取 CORUM 蛋白复合物 | Get CORUM complex | Pending |
| 153 | long-tail | `COSMIC_search_mutations` | 检索 COSMIC 突变 | Search COSMIC mutations | Pending |
| 154 | long-tail | `CoVSpectrum_lineage_mutations` | 获取 CoV-Spectrum 谱系突变 | Get CoV-Spectrum lineage mutations | Pending |
| 155 | long-tail | `CRAN_get_package` | 获取 CRAN 软件包元数据 | Get CRAN package metadata | Pending |
| 156 | long-tail | `CrystalStructure_validate` | 验证晶体结构密度 | Validate crystal structure density | Pending |
| 157 | long-tail | `CTIS_search_trials` | 检索 EU CTIS 试验 | Search EU CTIS trials | Pending |
| 158 | long-tail | `CTSLite_match_compounds` | 批量匹配 CTS-Lite 化合物 | Batch match CTS-Lite compounds | Pending |
| 159 | long-tail | `DANDI_get_dataset` | 获取 DANDI 数据集 | Get DANDI dataset | Pending |
| 160 | long-tail | `DataQuality_assess` | 评估表格数据质量 | Assess tabular data quality | Pending |
| 161 | cross-domain | `EnsemblPheno_get_by_region` | 按区域获取 Ensembl 表型关联 | Get Ensembl phenotype associations by region | Pending |
| 162 | cross-domain | `Pharos_get_target_ligands` | 获取 Pharos 靶点配体 | Get Pharos target ligands | Pending |
| 163 | cross-domain | `AlphaGenome_score_interval` | 评分 AlphaGenome 基因组区间 | Score AlphaGenome interval | Pending |
| 164 | cross-domain | `visualize_protein_structure_3d` | 可视化 蛋白结构 3d | Visualize protein structure 3d | Pending |
| 165 | cross-domain | `PubTator3_get_annotations` | 获取 PubTator 3 注释 | Get PubTator 3 annotations | Pending |
| 166 | cross-domain | `EMDB_get_publications` | 获取 EMDB 相关文献 | Get EMDB publications | Pending |
| 167 | cross-domain | `BRENDA_get_enzyme_info` | 获取 BRENDA 酶信息 | Get BRENDA enzyme info | Pending |
| 168 | cross-domain | `HuBMAP_get_sample` | 获取 HuBMAP 样本 | Get HuBMAP sample | Pending |
| 169 | cross-domain | `STRING_get_enrichment` | 获取 STRING enrichment | Get STRING enrichment | Pending |
| 170 | cross-domain | `HPA_get_subcellular_location` | 获取 Human Protein Atlas 亚细胞定位 | Get Human Protein Atlas subcellular location | Pending |
| 171 | cross-domain | `PanglaoDB_markers_for_cell_type` | 获取用于细胞 type的PanglaoDB markers | Get PanglaoDB markers for cell type | Pending |
| 172 | cross-domain | `DisGeNET_search_disease` | 检索 DisGeNET 疾病相关基因 | Search DisGeNET disease genes | Pending |
| 173 | cross-domain | `Boltz_estimate_protein_library_screen_cost` | 估算 Boltz 蛋白库筛选成本 | Estimate Boltz protein library screen cost | Pending |
| 174 | cross-domain | `AlphaGenome_atlas_scan_interval` | 扫描 AlphaGenome Atlas 区间 | Scan AlphaGenome Atlas interval | Pending |
| 175 | cross-domain | `HFInference_embed_text` | 生成 Hugging Face Inference HF inference embed text | Generate Hugging Face Inference HF inference embed text | Pending |
| 176 | cross-domain | `MGnify_search_studies` | 检索 MGnify 研究 | Search MGnify studies | Pending |
| 177 | cross-domain | `UniProtLocations_get_location` | 获取 UniProt Locations 定位 | Get UniProt Locations location | Pending |
| 178 | cross-domain | `KEGG_get_compound` | 获取 KEGG 化合物 | Get KEGG compound | Pending |
| 179 | cross-domain | `HuBMAP_search_datasets` | 检索 HuBMAP 数据集 | Search HuBMAP datasets | Pending |
| 180 | cross-domain | `OmniPath_get_ligand_receptor_interactions` | 获取 OmniPath 配体 receptor 相互作用 | Get OmniPath ligand receptor interactions | Pending |
| 181 | cross-domain | `HPA_get_cancer_prognostics_by_gene` | 按基因获取 Human Protein Atlas 癌症 prognostics | Get Human Protein Atlas cancer prognostics by gene | Pending |
| 182 | cross-domain | `PanglaoDB_cell_types_for_gene` | 获取用于基因的PanglaoDB 细胞 types | Get PanglaoDB cell types for gene | Pending |
| 183 | cross-domain | `OpenTargets_get_study_credible_sets` | 获取 Open Targets Genetics 研究 credible sets | Get Open Targets Genetics study credible sets | Pending |
| 184 | cross-domain | `CompTox_get_bioactivity_assays` | 获取 CompTox 生物活性测定记录 | Get CompTox bioactivity assays | Pending |
| 185 | cross-domain | `OmniPath_get_dorothea_regulon` | 获取 OmniPath dorothea regulon | Get OmniPath dorothea regulon | Pending |
| 186 | cross-domain | `get_scanorama_info` | 获取 scanorama 信息 | Get scanorama info | Pending |
| 187 | cross-domain | `EnsemblVEP_annotate_rsid` | 使用 Ensembl VEP 注释 rsID 变异 | Annotate Ensembl VEP rsID variant | Pending |
| 188 | cross-domain | `BiomarkerDiscoveryWorkflow` | 生物标志物发现工作流 | Biomarker discovery workflow | Pending |
| 189 | cross-domain | `kegg_list_organisms` | 列出 KEGG 生物体 | List KEGG organisms | Pending |
| 190 | cross-domain | `HuBMAP_get_dataset` | 获取 HuBMAP 数据集 | Get HuBMAP dataset | Pending |
| 191 | cross-domain | `InterProScan_get_job_results` | 获取 InterProScan job results | Get InterProScan job results | Pending |
| 192 | cross-domain | `HPA_get_gene_basic_info_by_ensembl_id` | 按Ensembl 标识符获取 Human Protein Atlas 基因基础信息 | Get Human Protein Atlas gene basic info by Ensembl ID | Pending |
| 193 | cross-domain | `SCXA_search_gene` | 检索 Single Cell Expression Atlas 基因 | Search Single Cell Expression Atlas gene | Pending |
| 194 | cross-domain | `CancerPrognosis_get_gene_expression` | 获取癌症预后基因表达 | Get Cancer Prognosis gene expression | Pending |
| 195 | cross-domain | `Boltz_delete_structure_binding_data` | 删除 Boltz 结构结合数据 | Delete Boltz structure binding data | Pending |
| 196 | cross-domain | `KEGG_get_brite_hierarchy` | 获取 KEGG BRITE brite hierarchy | Get KEGG BRITE brite hierarchy | Pending |
| 197 | cross-domain | `NCBIDatasets_suggest_taxonomy` | 检索 NCBI Datasets NCBI 数据集 suggest 分类学 | Search NCBI datasets suggest taxonomy | Pending |
| 198 | cross-domain | `CELLxGENE_get_embeddings` | 获取 CELLxGENE Census 细胞嵌入 | Get CELLxGENE Census embeddings | Pending |
| 199 | cross-domain | `CellAtlasApprox_data_sources` | 列出 Cell Atlas Approx 数据来源 | List Cell Atlas Approx data sources | Pending |
| 200 | cross-domain | `BMRB_search_by_keyword` | 按关键词检索 BMRB 条目 | Search BMRB entries by keyword | Pending |
| 201 | cross-domain | `HuBMAP_search_donors` | 检索 HuBMAP donors | Search HuBMAP donors | Pending |
| 202 | cross-domain | `InterProScan_scan_sequence` | 扫描 InterProScan 序列 | Scan InterProScan sequence | Pending |
| 203 | cross-domain | `HPA_search_genes_by_query` | 按query检索 Human Protein Atlas 基因 | Search Human Protein Atlas genes by query | Pending |
| 204 | cross-domain | `SCXA_list_experiments` | 列出 Single Cell Expression Atlas 实验 | List Single Cell Expression Atlas experiments | Pending |
| 205 | cross-domain | `KEGG_get_drug` | 获取 KEGG 药物 | Get KEGG drug | Pending |
| 206 | cross-domain | `PharmVar_get_alleles` | 获取 PharmVar 等位基因 | Get PharmVar alleles | Pending |
| 207 | cross-domain | `ENCODE_list_files` | 列出 ENCODE 文件 | List ENCODE files | Pending |
| 208 | cross-domain | `NeuroMorpho_get_literature` | 获取 NeuroMorpho 文献 | Get NeuroMorpho literature | Pending |
| 209 | cross-domain | `CELLxGENE_get_expression_data` | 获取 CELLxGENE Census 基因表达数据 | Get CELLxGENE Census expression data | Pending |
| 210 | cross-domain | `GlyGen_get_glycan` | 获取 GlyGen glycan | Get GlyGen glycan | Pending |
| 211 | cross-domain | `MetaboAnalyst_get_pathway_library` | 获取 MetaboAnalyst 通路 library | Get MetaboAnalyst pathway library | Pending |
| 212 | cross-domain | `HuBMAP_search_samples` | 检索 HuBMAP 样本 | Search HuBMAP samples | Pending |
| 213 | cross-domain | `HPA_get_protein_interactions_by_gene` | 按基因获取 Human Protein Atlas 蛋白相互作用 | Get Human Protein Atlas protein interactions by gene | Pending |
| 214 | cross-domain | `HPA_get_comprehensive_gene_details_by_ensembl_id` | 按Ensembl 标识符获取 Human Protein Atlas comprehensive 基因详细信息 | Get Human Protein Atlas comprehensive gene details by Ensembl ID | Pending |
| 215 | cross-domain | `DeepSpotM_predict_gene_expression` | DeepSpot-M 空间基因表达预测 | Predict spatial gene expression with DeepSpot-M | Pending |
| 216 | cross-domain | `GWASSumStats_get_region_associations` | 获取 GWAS Summary Statistics region 关联 | Get GWAS Summary Statistics region associations | Pending |
| 217 | cross-domain | `Boltz_get_small_molecule_library_screen` | 获取 Boltz small molecule library screen | Get Boltz small molecule library screen | Pending |
| 218 | cross-domain | `ENCODE_search_biosamples` | 检索 ENCODE 生物样本 | Search ENCODE biosamples | Pending |
| 219 | cross-domain | `NCBIDatasets_get_taxonomy` | 获取 NCBI Datasets 分类学 | Get NCBI Datasets taxonomy | Pending |
| 220 | cross-domain | `PeptideAtlas_get_observed_peptides` | 获取 PeptideAtlas observed peptides | Get PeptideAtlas observed peptides | Pending |
| 221 | cross-domain | `PathwayCommons_get_pathway` | 获取 Pathway Commons 通路 | Get Pathway Commons pathway | Pending |
| 222 | cross-domain | `BMRB_search_by_sequence` | 按序列检索 BMRB 条目 | Search BMRB entries by sequence | Pending |
| 223 | cross-domain | `HuBMAP_get_dataset_provenance` | 获取 HuBMAP 数据集 provenance | Get HuBMAP dataset provenance | Pending |
| 224 | cross-domain | `PDBe_KB_get_interface_residues` | 获取 PDBe-KB interface 残基 | Get PDBe-KB interface residues | Pending |
| 225 | cross-domain | `HPA_get_disease_expression_by_gene_tissue_disease` | 按基因组织疾病获取 Human Protein Atlas 疾病表达 | Get Human Protein Atlas disease expression by gene tissue disease | Pending |
| 226 | cross-domain | `ClinGen_get_gene_validity` | 获取 ClinGen 基因-疾病有效性 | Get ClinGen gene-disease validity | Pending |
| 227 | cross-domain | `Boltz_list_protein_library_screen_results` | 列出 Boltz 蛋白 library screen results | List Boltz protein library screen results | Pending |
| 228 | cross-domain | `ChIPAtlas_get_peak_data` | ChIP-Atlas 峰数据下载链接获取 | ChIP-Atlas peak data download links | Pending |
| 229 | cross-domain | `HFInference_fill_mask` | 预测 Hugging Face Inference HF inference fill mask | Predict Hugging Face Inference HF inference fill mask | Pending |
| 230 | cross-domain | `GDC_get_clinical_data` | 获取 GDC 临床 data | Get GDC clinical data | Pending |
| 231 | cross-domain | `Enrichr_gene_to_genesets` | 查询 Enrichr 基因所属基因集 | Look up Enrichr gene-set membership | Pending |
| 232 | cross-domain | `BMRB_get_entries_by_uniprot` | 按 UniProt 获取 BMRB 条目 | Get BMRB entries by UniProt | Pending |
| 233 | cross-domain | `HuBMAP_list_organs` | 列出 HuBMAP organs | List HuBMAP organs | Pending |
| 234 | cross-domain | `CORUM_get_similar_complexes` | 获取 CORUM 相似复合物 | Get CORUM similar complexes | Pending |
| 235 | cross-domain | `HPA_get_rna_expression_by_source` | 按source获取 Human Protein Atlas RNA 表达 | Get Human Protein Atlas RNA expression by source | Pending |
| 236 | cross-domain | `GeneNetwork_list_datasets` | 列出 GeneNetwork 数据集 | List GeneNetwork datasets | Pending |
| 237 | cross-domain | `PubChemBioAssay_get_concise_activity_table` | 获取 PubChem BioAssay concise 活性 table | Get PubChem BioAssay concise activity table | Pending |
| 238 | cross-domain | `ENCODE_search_experiments` | 检索 ENCODE 实验 | Search ENCODE experiments | Pending |
| 239 | cross-domain | `drugbank_get_drug_references_by_drug_name_or_id` | 按名称或 ID 获取 DrugBank 药物参考文献 | Get drug references by name or ID | Pending |
| 240 | cross-domain | `MGnify_list_biomes` | 列出 MGnify biomes | List MGnify biomes | Pending |
| 241 | unclassified | `Bioconductor_search_packages` | 检索 Bioconductor 软件包 | Search Bioconductor packages | Pending |
| 242 | unclassified | `CellModelPassports_get_sample_annotation` | Cell Model Passports 样本注释查询 | Cell Model Passports sample annotation | Pending |
| 243 | unclassified | `COCONUT_search_compounds` | 检索 COCONUT 天然产物化合物 | Search COCONUT Compounds | Pending |
| 244 | unclassified | `COD_search_structures` | 检索 Crystallography Open Database 结构 | Search Crystallography Open Database structures | Pending |
| 245 | unclassified | `CodonUsage_get_table` | 获取密码子使用表 | Get codon usage table | Pending |
| 246 | unclassified | `CoL_search_species` | 检索 Catalogue of Life 物种 | Search Catalogue of Life species | Pending |
| 247 | unclassified | `ComplexPortal_search_complexes` | 检索 Complex Portal 蛋白复合物 | Search Complex Portal complexes | Pending |
| 248 | unclassified | `ToolMetadataGenerationPipeline` | 计算 工具元数据 generation pipeline | Calculate tool metadata generation pipeline | Pending |
| 249 | unclassified | `CORE_get_fulltext_snippets` | 获取 CORE 全文片段 | Get CORE full-text snippets | Pending |
| 250 | unclassified | `CRAN_get_package_versions` | 获取 CRAN 软件包历史版本 | Get CRAN package versions | Pending |
| 251 | unclassified | `DataONE_search_datasets` | 检索 DataONE 数据集 | Search DataONE datasets | Pending |
| 252 | unclassified | `Dataverse_search_datasets` | 检索 Harvard Dataverse 数据集 | Search Harvard Dataverse datasets | Pending |
| 253 | unclassified | `DBAASP_search_peptides` | 检索 DBAASP 抗菌肽 | Search DBAASP peptides | Pending |
| 254 | unclassified | `DBLP_search_venues` | 检索 DBLP 会议与期刊 | Search DBLP venues | Pending |
| 255 | unclassified | `DegreesOfUnsaturation_calculate` | 计算不饱和度 | Calculate degrees of unsaturation | Pending |
| 256 | unclassified | `DepMap_get_gene_dependencies` | 获取 DepMap 基因依赖性 | Get DepMap gene dependencies | Pending |
| 257 | unclassified | `run_deseq2_analysis` | 运行 deseq2 analysis | Run deseq2 analysis | Pending |
| 258 | unclassified | `DHSProgram_get_data` | 获取 DHS Program 调查数据 | Get DHS Program data | Pending |
| 259 | unclassified | `DisProt_get_entry` | 获取 DisProt 条目 | Get DisProt entry | Pending |
| 260 | unclassified | `Sequence_dn_ds` | 计算 序列 dn ds | Compute Dn Ds sequence dn ds | Pending |
| 261 | unclassified | `DOAJ_search_articles` | DOAJ文章检索 | DOAJ Article Search | Pending |
| 262 | unclassified | `Dryad_get_dataset_files` | 获取 Dryad 数据集文件列表 | Get Dryad dataset files | Pending |
| 263 | unclassified | `DynaMut2_get_job` | 获取 DynaMut2 任务结果 | Get DynaMut2 job | Pending |
| 264 | unclassified | `EBI_build_phylogenetic_tree` | EBI 构建系统发育树 | Build phylogenetic tree with EBI | Pending |
| 265 | unclassified | `EBI_translate_sequence` | EBI 序列翻译 | Translate sequence with EBI | Pending |
| 266 | unclassified | `EBITaxonomy_get_by_id` | 按 NCBI Taxonomy ID 获取 EBI Taxonomy 记录 | Get EBI Taxonomy record by NCBI Taxonomy ID | Pending |
| 267 | unclassified | `eBird_get_taxon_groups` | 获取 eBird 鸟类分类群组 | Get eBird bird taxon groups | Pending |
| 268 | unclassified | `EGA_get_study_datasets` | 列出 EGA 研究的数据集 | List EGA study datasets | Pending |
| 269 | unclassified | `ELIXIRTeSS_search_materials` | 检索 ELIXIR TeSS 培训材料 | Search ELIXIR TeSS training materials | Pending |
| 270 | unclassified | `EMA_search_medicines` | 检索 EMA 集中授权药品 | Search EMA medicines | Pending |
| 271 | unclassified | `EMPIAR_search_entries` | 检索 EMPIAR 条目 | Search EMPIAR entries | Pending |
| 272 | unclassified | `ENAPortal_search_runs_fastq` | 检索 ENA Portal runs FASTQ | Search ENA Portal runs FASTQ | Pending |
| 273 | unclassified | `Enrichr_enrich` | 使用 Enrichr 进行基因集富集分析 | Perform gene set enrichment analysis with Enrichr | Pending |
| 274 | unclassified | `ERDDAP_search_datasets` | 检索 ERDDAP 数据集 | Search ERDDAP datasets | Pending |
| 275 | unclassified | `Eurostat_get_dataset` | 获取 Eurostat 数据集 | Get Eurostat dataset | Pending |
| 276 | unclassified | `EVE_get_gene_info` | 获取 EVE 基因信息 | Get EVE gene info | Pending |
| 277 | unclassified | `read_executed_notebook` | 检索 read executed notebook | Search Executed Notebook read executed notebook | Pending |
| 278 | unclassified | `FactorBook_get_peak_motifs` | 获取 Factorbook peak 基序 | Get Factorbook peak motifs | Pending |
| 279 | unclassified | `FAERS_calculate_disproportionality` | 计算 FAERS disproportionality | Calculate FAERS disproportionality | Pending |
| 280 | unclassified | `Fatcat_search_scholar` | 检索 Fatcat scholar | Search Fatcat scholar | Pending |
| 281 | unclassified | `FHIRTerminology_expand_valueset` | 获取 FHIR Terminology expand valueset | Get FHIR Terminology expand valueset | Pending |
| 282 | unclassified | `Figshare_get_article` | 获取 Figshare 文章 | Get Figshare article | Pending |
| 283 | unclassified | `download_file` | 下载文件 | Download file | Pending |
| 284 | unclassified | `FlyMine_search_genes` | 检索 FlyMine 基因 | Search FlyMine genes | Pending |
| 285 | unclassified | `Foldseek_get_result` | 获取 Foldseek result | Get Foldseek result | Pending |
| 286 | unclassified | `FoodDataCentral_search_foods` | 检索 USDA FoodData Central foods | Search USDA FoodData Central foods | Pending |
| 287 | unclassified | `FourDN_get_download_url` | 获取 4D Nucleome download URL | Get 4D Nucleome download URL | Pending |
| 288 | unclassified | `FPbase_search_by_spectrum` | 按spectrum检索 FPbase 记录 | Search FPbase records by spectrum | Pending |
| 289 | unclassified | `geant4_depth_dose_simulation` | 获取 Geant4 depth 剂量 simulation | Get Geant4 depth dose simulation | Pending |
| 290 | unclassified | `GlobalNames_data_sources` | 列出 Global Names global 名称 data sources | List global names data sources | Pending |
| 291 | unclassified | `gProfiler_convert_ids` | 转换 g:Profiler 标识符 | Convert g:Profiler IDs | Pending |
| 292 | unclassified | `GTDB_search_taxon` | 检索 GTDB 分类单元 | Search GTDB taxon | Pending |
| 293 | unclassified | `HAGR_CellAge_get_gene` | 获取 HAGR 基因 | Get HAGR gene | Pending |
| 294 | unclassified | `HAL_search_archive` | 检索 HAL archive | Search HAL archive | Pending |
| 295 | unclassified | `health_disparities_get_svi_info` | 获取 Health Disparities svi 信息 | Get Health Disparities svi info | Pending |
| 296 | unclassified | `Hemolytik2_search_peptides` | 检索 Hemolytik peptides | Search Hemolytik peptides | Pending |
| 297 | unclassified | `HLALigandAtlas_get_donors` | 获取 HLA Ligand Atlas donors | Get HLA Ligand Atlas donors | Pending |
| 298 | unclassified | `HumanMine_search_genes` | 检索 HumanMine 基因 | Search HumanMine genes | Pending |
| 299 | unclassified | `OpenTargets_get_disease_ids_by_efoId` | 按EFO 标识符获取 Open Targets 疾病标识符 | Get Open Targets disease IDs by EFO ID | Pending |
| 300 | unclassified | `IDT_analyze_oligo` | 分析 IDT oligo | Analyze IDT oligo | Pending |
| 301 | unclassified | `IGSR_list_data_collections` | 列出 IGSR data collections | List IGSR data collections | Pending |
| 302 | unclassified | `ImmPort_search_studies` | 检索 ImmPort 研究 | Search ImmPort studies | Pending |
| 303 | unclassified | `IMPC_search_genes` | 检索 IMPC 基因 | Search IMPC genes | Pending |
| 304 | unclassified | `INDRA_get_statement_by_hash` | 按hash获取 INDRA statement | Get INDRA statement by hash | Pending |
| 305 | unclassified | `IntOGen_list_cancer_types` | 列出 IntOGen 癌症 types | List IntOGen cancer types | Pending |
| 306 | unclassified | `iPTMnet_get_proteoforms` | 获取 iPTMnet proteoforms | Get iPTMnet proteoforms | Pending |
| 307 | unclassified | `ISRCTN_search_trials_fielded` | 检索 ISRCTN 试验 fielded | Search ISRCTN trials fielded | Pending |
| 308 | unclassified | `IUCN_get_conservation_status` | 获取 IUCN 保守性 status | Get IUCN conservation status | Pending |
| 309 | unclassified | `IUPred3_predict_disorder` | 预测 IUPred3 disorder | Predict IUPred3 disorder | Pending |
| 310 | unclassified | `JPLHorizons_lookup_object` | 查询 JPL Horizons object | Look up JPL Horizons object | Pending |
| 311 | unclassified | `L1000FWD_sig_search` | 检索 L1000FWD 记录 | Search L1000FWD records | Pending |
| 312 | unclassified | `L1000FWD_get_signature` | 获取 L1000FWD signature | Get L1000FWD signature | Pending |
| 313 | unclassified | `LINCS_list_libraries` | 列出 LINCS libraries | List LINCS libraries | Pending |
| 314 | unclassified | `LncBook_resolve_transcript_id` | 解析 LNCbook 转录本标识符 | Resolve LNCbook transcript ID | Pending |
| 315 | unclassified | `LOVD_get_gene` | 获取 LOVD 基因 | Get LOVD gene | Pending |
| 316 | unclassified | `MarineRegions_get_record` | 获取 MarineRegions 记录 | Get MarineRegions record | Pending |
| 317 | unclassified | `convert_to_markdown` | 将资源转换为 Markdown | Convert resource to Markdown | Pending |
| 318 | unclassified | `MassIVE_get_protein_identifications` | 获取 MassIVE 蛋白 identifications | Get MassIVE protein identifications | Pending |
| 319 | unclassified | `mcp_auto_loader_exa` | 运行 mcp auto loader exa | Run mcp auto loader exa | Pending |
| 320 | unclassified | `mcp_auto_loader_expert_feedback` | 运行 mcp auto loader expert feedback | Run mcp auto loader expert feedback | Pending |

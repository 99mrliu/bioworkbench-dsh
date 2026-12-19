import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const benchmarkDir = dirname(fileURLToPath(import.meta.url))
const domains = ['genomics', 'transcriptomics', 'single_cell', 'proteomics', 'metabolomics', 'epigenomics', 'multi_omics', 'pathways_networks', 'drug_target', 'disease_phenotype', 'literature_evidence', 'general_scientific']
const rows = []

// The first expected domain is the primary stratum. Item 8-10 in each domain are holdout.
function r(primary, lang, intent, task, acceptable, unsuitable, reference, execution = 'backend', extra = []) {
  const n = rows.length + 1
  rows.push({
    id: `bw2-${String(n).padStart(3, '0')}`,
    task,
    lang,
    expected_domains: [primary, ...extra],
    intent,
    acceptable_tools: acceptable,
    unsuitable_tools: unsuitable,
    reference,
    execution,
    split: n % 10 === 8 || n % 10 === 9 || n % 10 === 0 ? 'holdout' : 'dev',
  })
}

// 001-010: genomics
r('genomics', 'en', 'id_resolution',
  'Resolve the human gene TP53 (the p53 tumor suppressor) to its current HGNC and Ensembl gene records, including aliases.',
  ['HGNC_fetch_gene_by_symbol', 'Ensembl_lookup_gene_by_symbol', 'NCBIDatasets_get_gene_by_symbol'],
  ['UniProt_get_entry_by_accession', 'BVBRC_search_genome_features'],
  'HGNC and Ensembl resolve official human gene symbols and aliases. A UniProt accession lookup needs a protein accession, while BV-BRC is pathogen-focused.')
r('genomics', 'en', 'database_query',
  'Is the human BRCA1 c.68_69del variant clinically pathogenic? Retrieve its ClinVar classification rather than an in-silico score.',
  ['ClinVar_search_variants', 'ClinVar_get_clinical_significance', 'ClinVar_get_variant_details'],
  ['MyVariant_get_pathogenicity_scores', 'ESMFold_predict_structure'],
  'ClinVar supplies curated clinical assertions and submitted evidence. dbNSFP-style pathogenicity scores and protein folding are predictions, not clinical classification.', 'backend', ['disease_phenotype'])
r('genomics', 'cn', 'database_query',
  '查询人类 rs334（HBB 镰状细胞病变相关位点）在不同人群中的等位基因频率。',
  ['NCBIVariation_alfa_frequencies_by_rsid', 'EnsemblVar_get_population_frequencies'],
  ['AFND_search_hla_allele_frequencies', 'DisGeNET_get_vda'],
  'NCBI ALFA 和 Ensembl Variation 可按 rsID 或变异查询人群频率；AFND 只适用于 HLA 等位基因，DisGeNET 查疾病关联而非该频率。')
r('genomics', 'en', 'database_query',
  'Find the current Ensembl gene ID and GRCh38 genomic coordinates for human EGFR, also known as ERBB1 or HER1.',
  ['Ensembl_lookup_gene_by_symbol', 'NCBIDatasets_get_gene_by_symbol', 'HGNC_fetch_gene_by_symbol'],
  ['UniProt_get_entry_by_accession', 'BVBRC_search_genome_features'],
  'Gene-aware Ensembl, NCBI and HGNC records recognize EGFR nomenclature and provide identifiers or locations. Protein entries and pathogen features do not resolve this request.')
r('genomics', 'cn', 'database_query',
  '查小鼠 Trp53 基因敲除或突变等位基因对应的实验表型，不要用人类组织表达量替代。',
  ['MGI_get_phenotypes', 'IMPC_get_phenotypes_by_gene', 'Alliance_get_gene_phenotypes'],
  ['GTEx_get_median_gene_expression', 'ZFIN_get_gene_phenotypes'],
  'MGI、IMPC 和 Alliance 提供小鼠等位基因或敲除表型；GTEx 是人类表达资源，ZFIN 则针对斑马鱼。', 'backend', ['disease_phenotype'])
r('genomics', 'en', 'id_resolution',
  'For zebrafish tp53, find orthologous genes in human and mouse.',
  ['ZFIN_get_gene_orthologs', 'EnsemblCompara_get_orthologues', 'Alliance_get_gene_orthologs'],
  ['RGD_get_orthologs', 'BVBRC_search_genome_features'],
  'ZFIN, Ensembl Compara and Alliance support cross-species ortholog mapping. RGD is rat-centric and BV-BRC does not answer this vertebrate ortholog request.')
r('genomics', 'cn', 'database_query',
  '查找酿酒酵母（Saccharomyces cerevisiae）己糖激酶基因 HXK1 的标准基因记录与序列；不要误用裂殖酵母。',
  ['SGD_get_gene', 'SGD_get_sequence'],
  ['PomBase_get_gene', 'UniProt_get_sequence_by_accession'],
  'SGD 是酿酒酵母的物种特异资源，可取 HXK1 记录和序列；PomBase 是裂殖酵母，UniProt 序列端点需要蛋白登录号。')
r('genomics', 'en', 'database_query',
  'Compare HLA-A*02:01 allele frequencies across human populations in AFND.',
  ['AFND_search_hla_allele_frequencies'],
  ['NCBIVariation_alfa_frequencies_by_rsid', 'BVBRC_search_amr'],
  'AFND directly indexes classical HLA allele frequencies by population. rsID frequency services cannot resolve HLA nomenclature, and BV-BRC AMR concerns pathogens.')
r('genomics', 'cn', 'id_resolution',
  '把 BRCA1 的 HGVS 表达 c.68_69del 规范化为 SPDI，并继续找到对应的 rsID（若存在）。',
  ['NCBIVariation_hgvs_to_spdi', 'NCBIVariation_spdi_to_rsids'],
  ['ClinVar_get_clinical_significance', 'PubChem_get_CID_by_compound_name'],
  'NCBI Variation 提供 HGVS→SPDI 与 SPDI→rsID 的可组合转换；ClinVar 端点解释临床意义，PubChem 处理化合物而非变异。')
r('genomics', 'en', 'general',
  'Using only catalog tools, interview five patients with TP53 variants and return signed consent logs and verbatim interview transcripts; do not substitute database or literature records.',
  [],
  ['ClinVar_search_variants', 'PubMed_search_articles', 'python_code_executor'],
  'No catalog tool can recruit patients, obtain consent, or conduct interviews. Variant search, literature search, and disabled code execution cannot create those primary human-subject records.', 'none', ['general_scientific'])

// 011-020: transcriptomics
r('transcriptomics', 'en', 'database_query',
  'Compare insulin (INS) median RNA expression across normal human tissues using GTEx.',
  ['GTEx_get_median_gene_expression', 'GTEx_get_gene_expression', 'GTEx_get_expression_summary'],
  ['RatGTEx_get_gene_expression', 'UniProt_get_entry_by_accession'],
  'GTEx provides human tissue RNA expression summaries. RatGTEx is the wrong species, and a UniProt protein record is not a tissue-expression measurement.')
r('transcriptomics', 'en', 'database_query',
  'Which genes are most co-expressed with BRCA1 across ARCHS4 RNA-seq samples? Return correlation-based neighbors, not physical binding partners.',
  ['ARCHS4_get_gene_correlations'],
  ['STRING_get_interaction_partners', 'intact_get_interactions'],
  'ARCHS4 explicitly computes cross-sample expression correlations. STRING and IntAct networks represent interactions rather than transcriptomic co-expression.')
r('transcriptomics', 'cn', 'database_query',
  '查询大鼠肝脏中 Ins1 的 RNA 表达；使用 RatGTEx，不要把人类 GTEx 的结果混入。',
  ['RatGTEx_get_gene_expression', 'RatGTEx_get_expression_summary'],
  ['GTEx_get_gene_expression', 'ARCHS4_get_gene_expression'],
  'RatGTEx 是大鼠组织表达的对应资源；GTEx 面向人类，而本题不能用跨物种或泛 ARCHS4 结果替代大鼠肝脏数据。')
r('transcriptomics', 'en', 'dataset_discovery',
  'Discover public RNA-seq datasets of metformin-treated human hepatocytes; return dataset accessions, not just papers.',
  ['geo_search_datasets', 'GEO_search_rnaseq_datasets', 'OmicsDI_search_datasets'],
  ['metabolights_search_studies', 'PubMed_search_articles'],
  'GEO and OmicsDI expose RNA-seq dataset records and accessions. MetaboLights is metabolomics-specific, and PubMed retrieves publications rather than the requested datasets.')
r('transcriptomics', 'cn', 'dataset_discovery',
  '找小鼠肺组织 bulk RNA-seq 的差异表达实验数据集；明确排除单细胞图谱。',
  ['ExpressionAtlas_search_differential', 'arrayexpress_search_experiments', 'geo_search_datasets'],
  ['CxGDisc_search_datasets', 'CELLxGENE_get_expression_data'],
  'Expression Atlas、ArrayExpress 和 GEO 能发现 bulk 差异表达或 RNA-seq 实验；CELLxGENE 与 CxG Discovery 是单细胞数据入口。')
r('transcriptomics', 'en', 'omics_computation',
  'I have a raw RNA-seq count matrix and sample metadata. Perform differential expression with an established count model such as DESeq2 or edgeR/limma-voom.',
  ['run_deseq2_analysis', 'RNAseq_edger_limma_de'],
  ['ARCHS4_get_gene_correlations', 'GSEA_prerank'],
  'DESeq2 and edgeR/limma-voom consume count matrices and sample designs for differential expression. Co-expression lookup and preranked GSEA answer different questions.', 'deps')
r('transcriptomics', 'cn', 'enrichment_analysis',
  '我已有按 logFC 排序的基因列表。请直接做 preranked GSEA，不要重新跑差异表达。',
  ['GSEA_prerank'],
  ['run_deseq2_analysis', 'RNAseq_edger_limma_de'],
  'GSEA_prerank 直接接受排序基因列表和基因集；DESeq2、edgeR/limma 需要原始计数与样本信息，属于上游差异分析。', 'deps', ['pathways_networks'])
r('transcriptomics', 'en', 'database_query',
  'Given a GEO Series accession returned by a search, inspect its dataset metadata, sample annotations, and downloadable supplementary files.',
  ['geo_get_dataset_info', 'geo_get_sample_info', 'geo_list_supplementary_files'],
  ['SCP_get_study', 'PubMed_get_article'],
  'The GEO detail, sample, and supplementary-file endpoints expose the requested series contents. Single Cell Portal and PubMed use different record types.')
r('transcriptomics', 'cn', 'database_query',
  'CTCF 的哪些转录本在人体各组织表达最高？需要 GTEx 转录本层面的中位数，而非整个基因的表达量。',
  ['GTEx_get_median_transcript_expression'],
  ['GTEx_get_median_gene_expression', 'ChIPAtlas_get_target_genes'],
  'GTEx 的 transcript expression 端点保留转录本层级；gene expression 会聚合到基因层级，ChIP-Atlas 靶基因评分则完全不是表达量。')
r('transcriptomics', 'en', 'omics_computation',
  'From a one-sentence phenotype description alone, return statistically significant differentially expressed genes and exact FDR values for an experiment with no count data or sample metadata.',
  [],
  ['run_deseq2_analysis', 'RNAseq_edger_limma_de'],
  'No valid differential-expression result can be computed without observations and a design. DESeq2 and edgeR/limma require a count matrix and sample metadata, so this is a no-matching-tool task.', 'none')

// 021-030: single_cell
r('single_cell', 'en', 'dataset_discovery',
  'Find public human lung single-cell RNA-seq datasets that include COPD; return study or dataset identifiers.',
  ['CxGDisc_search_datasets', 'SCP_search_studies', 'hca_search_projects', 'UCSCCellBrowser_search_datasets'],
  ['PRIDE_search_proteomics', 'GTEx_get_median_gene_expression'],
  'CELLxGENE, Single Cell Portal, HCA and UCSC Cell Browser index single-cell studies by organism, tissue and disease. PRIDE is proteomics and GTEx is bulk expression.')
r('single_cell', 'en', 'database_query',
  'Which marker genes annotate human alveolar macrophages? I want curated or atlas-derived cell-type markers.',
  ['CellMarker_search_by_cell_type', 'PanglaoDB_markers_for_cell_type', 'CellAtlasApprox_marker_genes'],
  ['ChEMBL_search_targets', 'GTEx_get_median_gene_expression'],
  'CellMarker, PanglaoDB and Cell Atlas Approximations map cell types to marker genes. Drug-target search and bulk GTEx expression do not identify single-cell markers.', 'backend', ['transcriptomics'])
r('single_cell', 'cn', 'database_query',
  '在斑马鱼单细胞参考图谱中，哪些器官包含 macrophage（巨噬细胞）？',
  ['CellAtlasApprox_celltype_organs'],
  ['ZFIN_get_gene_expression', 'RatGTEx_get_gene_expression'],
  'Cell Atlas Approximations 可按物种和细胞类型反查器官；ZFIN 基因表达注释与 RatGTEx 大鼠表达都不是斑马鱼细胞类型图谱查询。')
r('single_cell', 'en', 'database_query',
  'Retrieve TP53 expression values together with cell metadata for human lung cells from CELLxGENE Census.',
  ['CELLxGENE_get_expression_data', 'CELLxGENE_get_cell_metadata'],
  ['GTEx_get_median_gene_expression', 'CxGDisc_search_datasets'],
  'Census expression and cell-metadata endpoints address the requested cell-level join. GTEx is bulk tissue, while Discovery search returns dataset metadata but not Census expression.', 'deps', ['transcriptomics'])
r('single_cell', 'cn', 'database_query',
  '计算人类胰岛 alpha 细胞中 INS（胰岛素）的平均表达和表达该基因的细胞比例。',
  ['CellAtlasApprox_average_expression', 'CellAtlasApprox_fraction_detected'],
  ['GTEx_get_median_gene_expression', 'PubChem_get_CID_by_compound_name'],
  'Cell Atlas Approximations 分别提供细胞类型平均表达与表达比例；GTEx 是 bulk 组织值，PubChem 的 INS 名称歧义也不能回答单细胞问题。', 'backend', ['transcriptomics'])
r('single_cell', 'en', 'database_query',
  'For a chosen EBI Single Cell Expression Atlas experiment, retrieve the computed marker genes for each cell cluster.',
  ['SCXA_get_cluster_marker_genes'],
  ['ExpressionAtlas_search_differential', 'CellMarker_search_by_cell_type'],
  'SCXA exposes experiment-specific cluster markers. Bulk differential-experiment search and generic curated cell-type markers cannot recover those cluster-level results.')
r('single_cell', 'cn', 'general',
  '我要做 scRNA-seq 的双细胞（doublet）检测，应该找哪个专用 Python 包的信息？',
  ['get_scrublet_info'],
  ['get_scanpy_info', 'run_deseq2_analysis'],
  'Scrublet 是专门的双细胞检测包；Scanpy 是通用单细胞工具箱而非该专用方法，DESeq2 是 bulk 差异表达。该记录只查询本地软件说明。', 'none', ['general_scientific'])
r('single_cell', 'en', 'dataset_discovery',
  'Find a published human kidney single-cell or spatial dataset in HuBMAP and trace its dataset-to-sample provenance.',
  ['HuBMAP_search_datasets', 'HuBMAP_get_dataset_provenance'],
  ['metabolights_search_studies', 'GTEx_get_tissue_sites'],
  'HuBMAP search supports organ and assay filters, and its provenance endpoint returns ancestor samples. MetaboLights and GTEx cannot provide HuBMAP spatial provenance.', 'backend', ['multi_omics'])
r('single_cell', 'cn', 'general',
  '找一个用于单细胞 RNA 速率（RNA velocity）分析的软件包说明，而不是 bulk 差异表达工具。',
  ['get_scvelo_info', 'get_velocyto_info'],
  ['get_scanpy_info', 'run_deseq2_analysis'],
  'scVelo 和 velocyto 是 RNA velocity 的专用软件；Scanpy 是通用分析包，DESeq2 不进行 RNA velocity。此处只读取软件信息。', 'none', ['general_scientific', 'transcriptomics'])
r('single_cell', 'en', 'general',
  'Manually inspect 2,000 unlabeled cell images and supply new expert cell-type labels, while forbidding pretrained models and existing atlases.',
  [],
  ['CellMarker_search_by_cell_type', 'get_cellpose_info'],
  'No tool supplies new human expert labels from manual review. Marker databases are existing atlases, and Cellpose information neither performs the requested review nor replaces an expert.', 'none', ['general_scientific'])

// 031-040: proteomics
r('proteomics', 'en', 'database_query',
  'Get the reviewed UniProt record for human TP53 (P04637), especially protein function and post-translational processing.',
  ['UniProt_get_entry_by_accession', 'UniProt_get_function_by_accession', 'UniProt_get_ptm_processing_by_accession'],
  ['NCBIGene_get_summary', 'BVBRC_get_protein_structure'],
  'The UniProt full entry and focused function/PTM endpoints directly address P04637 protein annotation. Gene summaries and pathogen structures are not substitutes.')
r('proteomics', 'en', 'known_structure_retrieval',
  'Retrieve the known experimental structure PDB 1TUP, a TP53-DNA complex, including experimental method and resolution. Do not predict a model.',
  ['RCSBData_get_entry', 'get_protein_metadata_by_pdb_id', 'get_refinement_resolution_by_pdb_id', 'pdbe_get_entry_experiment'],
  ['ESMFold_predict_structure', 'alphafold_get_prediction', 'BVBRC_get_protein_structure'],
  'RCSB Data and PDBe return deposited experimental metadata for 1TUP. ESMFold/AlphaFold are model routes, and BV-BRC restricts its structure view to pathogen records.')
r('proteomics', 'cn', 'known_structure_retrieval',
  '检索人源 EGFR 激酶已沉积的 PDB 实验结构；明确不要 AlphaFold 或其他从头预测模型。',
  ['RCSBAdvSearch_search_structures', 'UniProtIDMap_to_pdb'],
  ['alphafold_get_prediction', 'ESMFold_predict_structure'],
  'RCSB 高级检索和 UniProt→PDB 映射都指向已沉积实验结构；AlphaFold 与 ESMFold 返回预测模型，违背本题的检索条件。')
r('proteomics', 'en', 'structure_prediction',
  'Predict a 3D structure directly from this novel amino-acid sequence; no PDB ID or UniProt accession is available.',
  ['ESMFold_predict_structure'],
  ['RCSBData_get_entry', 'alphafold_get_prediction'],
  'ESMFold accepts a raw sequence and performs structure prediction with confidence scores. RCSB needs a deposited entry and AlphaFold DB retrieves an existing precomputed model.')
r('proteomics', 'cn', 'known_structure_retrieval',
  '查询 AlphaFold DB 中已有的人源胰岛素 INS（P01308）预测模型与置信度摘要；不要重新运行折叠。',
  ['alphafold_get_prediction', 'alphafold_get_summary'],
  ['ESMFold_predict_structure', 'RCSBData_get_entry'],
  'AlphaFold DB 端点按 UniProt 登录号检索已有模型及摘要；ESMFold 会重新预测，RCSB 则不是 AlphaFold 模型库。')
r('proteomics', 'en', 'dataset_discovery',
  'Find PRIDE mass-spectrometry projects that identified EGFR, then inspect the raw and result files for a selected project.',
  ['PRIDE_get_projects_for_protein', 'PRIDE_get_project_files'],
  ['RCSBAdvSearch_search_structures', 'geo_search_datasets'],
  'PRIDE supports reverse protein-to-project lookup and project-file retrieval. PDB structure search and GEO transcript datasets do not provide mass-spectrometry project files.')
r('proteomics', 'cn', 'dataset_discovery',
  '查找大鼠胰岛素相关的质谱蛋白组学数据集，并给出 PXD 或 MSV 等数据集编号。',
  ['PRIDE_search_proteomics', 'ProteomeXchange_search_datasets', 'MassIVE_search_datasets'],
  ['RatGTEx_get_gene_expression', 'metabolights_search_studies'],
  'PRIDE、ProteomeXchange 和 MassIVE 都索引质谱蛋白组学数据集；RatGTEx 是转录组，MetaboLights 是代谢组。')
r('proteomics', 'en', 'visualization',
  'Render the deposited protein structure PDB 1TUP as an interactive 3D cartoon; do not create a predicted structure.',
  ['visualize_protein_structure_3d'],
  ['ESMFold_predict_structure', 'visualize_molecule_3d'],
  'The protein-structure viewer accepts a PDB ID and cartoon styles. ESMFold predicts a new model, and the small-molecule viewer is intended for chemical structures.', 'deps', ['general_scientific'])
r('proteomics', 'cn', 'database_query',
  '查询人源己糖激酶 HK1（UniProt P19367）的酶动力学记录和蛋白功能，不是对我自己的速率数据做拟合。',
  ['UniProt_get_enzyme_kinetics_by_accession', 'UniProt_get_function_by_accession', 'UniProt_get_entry_by_accession'],
  ['EnzymeKinetics_calculate', 'RCSBData_get_entry'],
  'UniProt 动力学与功能端点直接查询 P19367 的已有注释；EnzymeKinetics_calculate 拟合用户实验数据，RCSB 入口则查询结构。')
r('proteomics', 'en', 'omics_computation',
  'Determine de novo protein abundance in my unpublished blood sample and return exact concentrations without any mass-spectrometry file, assay, or reference measurement.',
  [],
  ['PDC_get_quant_data_matrix', 'PRIDE_search_proteomics'],
  'No catalog tool can measure an unseen biospecimen. PDC and PRIDE only retrieve existing study data and cannot produce exact concentrations without sample measurements.', 'none')

// 041-050: metabolomics
r('metabolomics', 'en', 'id_resolution',
  'Resolve caffeine (1,3,7-trimethylxanthine) to its PubChem CID and report molecular weight, formula and canonical SMILES.',
  ['PubChem_get_CID_by_compound_name', 'PubChem_get_compound_properties_by_CID'],
  ['ChEMBL_get_molecule', 'UniProt_id_mapping'],
  'PubChem name-to-CID followed by compound properties gives the requested chemical identifiers and descriptors. ChEMBL_get_molecule needs a ChEMBL ID, and UniProt maps proteins.')
r('metabolomics', 'en', 'database_query',
  'Look up caffeine in HMDB and retrieve its metabolite record and curated disease associations, not spontaneous adverse-event reports.',
  ['HMDB_search', 'HMDB_get_metabolite', 'HMDB_get_diseases'],
  ['FAERS_search_adverse_event_reports', 'SIDER_get_drug_side_effects'],
  'HMDB search, metabolite detail and disease endpoints address the metabolite-centric request. FAERS and SIDER describe drug safety rather than HMDB disease associations.', 'backend', ['disease_phenotype'])
r('metabolomics', 'cn', 'id_resolution',
  '把阿司匹林（acetylsalicylic acid）这个通用名映射到 KEGG、PubChem 和 ChEBI 等化学标识符。',
  ['MetaboAnalyst_name_to_id', 'BridgeDb_search', 'drugbank_links_search'],
  ['PubMed_convert_article_ids', 'UniProt_id_mapping'],
  'MetaboAnalyst、BridgeDb 和 DrugBank 交叉引用表支持化学名称或 ID 的外部映射；PubMed 与 UniProt 的转换工具处理完全不同的实体。', 'backend', ['drug_target'])
r('metabolomics', 'en', 'dataset_discovery',
  'Find MetaboLights studies of insulin resistance in rat and inspect the assays and downloadable data files for a matching study.',
  ['metabolights_search_studies', 'metabolights_get_study_assays', 'metabolights_get_study_data_files'],
  ['RatGTEx_get_gene_expression', 'PRIDE_search_proteomics'],
  'MetaboLights exposes study search plus assay and data-file metadata. RatGTEx measures transcripts and PRIDE stores proteomics datasets, not the requested metabolomics studies.')
r('metabolomics', 'cn', 'database_query',
  '按精确分子量 180.0634 Da 搜索可能的代谢物，并把结果仅作为候选注释而不是确定鉴定。',
  ['MetabolomicsWorkbench_search_by_exact_mass'],
  ['PubChem_get_CID_by_compound_name', 'ChEMBL_search_similar_molecules'],
  'Metabolomics Workbench 的 exact-mass 端点直接执行质量搜索；名称转 CID 与结构相似性检索都不能替代精确质量候选查询。')
r('metabolomics', 'en', 'enrichment_analysis',
  'Run metabolite pathway over-representation analysis for a list containing lactate, pyruvate and citrate.',
  ['MetaboAnalyst_pathway_enrichment'],
  ['GSEA_prerank', 'ReactomeAnalysis_pathway_enrichment'],
  'MetaboAnalyst maps metabolite names to compound IDs and performs pathway ORA. Preranked GSEA and Reactome gene/protein enrichment expect different identifiers and inputs.', 'backend', ['pathways_networks'])
r('metabolomics', 'cn', 'id_resolution',
  '检索磷脂 PC 16:0/18:1 的脂质结构记录，并解析它在 LIPID MAPS 中的交叉引用。',
  ['LipidMaps_search_by_name', 'LipidMaps_get_compound_by_xref', 'SwissLipids_search'],
  ['PubMed_convert_article_ids', 'AFND_search_hla_allele_frequencies'],
  'LIPID MAPS 和 SwissLipids 能识别链级脂质简写并返回结构或交叉引用；文章 ID 与 HLA 频率工具不能解析脂质。')
r('metabolomics', 'en', 'omics_computation',
  'Compare two GNPS MS/MS reference spectra by their Universal Spectrum Identifiers (USIs).',
  ['GNPS_compare_spectra'],
  ['ProteomeXchange_get_spectrum_by_usi', 'GNPS_get_spectrum'],
  'GNPS_compare_spectra performs the requested pairwise comparison. Single-spectrum retrieval tools only fetch one record and do not compare the pair.')
r('metabolomics', 'cn', 'dataset_discovery',
  '寻找同一项小鼠肝研究中同时包含非靶向代谢组和转录组的数据集，而不是分别给我两个不相关研究。',
  ['OmicsDI_search_datasets'],
  ['metabolights_search_studies', 'geo_search_datasets'],
  'OmicsDI 可跨 GEO、MetaboLights 等库检索并核查同一研究的跨组学链接；单独使用 MetaboLights 或 GEO 不能保证两种组学来自同一研究。', 'backend', ['multi_omics', 'transcriptomics'])
r('metabolomics', 'en', 'id_resolution',
  'Identify an unknown metabolite with certainty from only the phrase “compound X”, with no spectrum, mass, formula, structure or sample context.',
  [],
  ['MetabolomicsWorkbench_search_by_exact_mass', 'ChEBI_search', 'PubChem_get_CID_by_compound_name'],
  'The placeholder carries no chemically identifying information. Mass search lacks a mass, and name searches cannot uniquely identify an unspecified “compound X”; certainty would be fabricated.', 'none')

// 051-060: epigenomics
r('epigenomics', 'en', 'dataset_discovery',
  'Find ENCODE ATAC-seq or DNase-seq experiments in human K562 cells and retrieve files for a selected experiment.',
  ['ENCODE_search_chromatin_accessibility', 'ENCODE_list_files', 'GEO_search_atacseq_datasets'],
  ['ENCODE_search_rnaseq_experiments', 'GTEx_get_gene_expression'],
  'Chromatin-accessibility search selects ATAC/DNase assays and ENCODE file listing exposes experiment files. RNA-seq and GTEx expression answer a different assay question.')
r('epigenomics', 'en', 'database_query',
  'Retrieve experimentally measured CTCF ChIP-seq peaks near the human BRCA1 promoter, not merely the CTCF binding motif.',
  ['FactorBook_get_tf_peaks_in_region', 'ReMap_get_transcription_factor_binding', 'UCSC_get_tf_binding_clusters'],
  ['HOCOMOCO_search_motifs', 'ARCHS4_get_gene_correlations'],
  'FactorBook, ReMap and UCSC return TF ChIP-seq peak evidence. Motif records describe sequence preferences and co-expression does not establish physical CTCF binding.', 'backend', ['genomics'])
r('epigenomics', 'cn', 'database_query',
  '查询 CTCF（CCCTC-binding factor）的 JASPAR 结合 motif 矩阵；这里要 motif，不是 ChIP-seq 峰。',
  ['jaspar_search_matrices', 'jaspar_get_matrix'],
  ['FactorBook_get_tf_peaks_in_region', 'CellMarker_search_by_gene'],
  'JASPAR 搜索与矩阵端点返回 CTCF 的结合 profile/PFM/PWM；FactorBook 返回实验峰，CellMarker 则查细胞标志物。')
r('epigenomics', 'en', 'database_query',
  'Find curated epigenome-wide association results linking MLH1 CpG methylation probes to traits.',
  ['EWASAtlas_search_by_gene', 'EWASCatalog_search_by_gene'],
  ['ClinVar_search_variants', 'ENCODE_search_methylation_experiments'],
  'EWAS resources index CpG probe–trait associations. ClinVar handles sequence variants, while ENCODE methylation search finds datasets rather than curated EWAS associations.', 'backend', ['genomics'])
r('epigenomics', 'cn', 'dataset_discovery',
  '找人源 MLH1 启动子相关的 WGBS 或 RRBS DNA 甲基化数据集；不要返回 MLH1 基因突变记录。',
  ['GEO_search_methylation_datasets', 'ENCODE_search_methylation_experiments'],
  ['ClinVar_search_variants', 'gwas_get_snps_for_gene'],
  'GEO 和 ENCODE 的甲基化专用搜索能发现 WGBS/RRBS 系列或实验；ClinVar 与 GWAS 查询序列变异，不是 DNA 甲基化数据。')
r('epigenomics', 'en', 'dataset_discovery',
  'Find Hi-C chromatin-contact data for human GM12878 and inspect available contact-matrix metadata in 4DN or ENCODE.',
  ['FourDN_search_data', 'FourDN_get_file_metadata', 'ENCODE_search_hic_experiments'],
  ['STRING_get_network', 'CxGDisc_search_datasets'],
  '4DN and ENCODE Hi-C endpoints expose chromatin-conformation experiments and files. STRING is a protein network and CELLxGENE Discovery is not a Hi-C repository.', 'backend', ['genomics'])
r('epigenomics', 'cn', 'enrichment_analysis',
  '对一组 BED 区域端到端运行 ChIP-Atlas 转录因子富集，但不得使用目录中明确标为 non-functional stub 的端点。',
  [],
  ['ChIPAtlas_enrichment_analysis', 'gProfiler_enrichment'],
  'The only nominal ChIP-Atlas enrichment endpoint is explicitly marked NON-FUNCTIONAL/stub, so it is a negative under the stated constraint. gProfiler does not perform ChIP-Atlas BED enrichment.', 'none', ['genomics'])
r('epigenomics', 'en', 'database_query',
  'Retrieve candidate cis-regulatory elements overlapping a specified human genomic interval; distinguish regulatory-element lookup from gene-expression lookup.',
  ['UCSC_get_encode_cCREs', 'SCREEN_search_cCREs_by_region', 'EnsemblReg_get_regulatory_elements', 'ENCODE_search_annotations'],
  ['GTEx_get_gene_expression', 'ClinVar_search_by_region'],
  'UCSC, SCREEN, Ensembl Regulatory Build and ENCODE annotations return cCREs or regulatory features. GTEx measures expression and ClinVar retrieves clinical variants.', 'backend', ['genomics'])
r('epigenomics', 'cn', 'database_query',
  '给定一个 JASPAR 矩阵基础 ID，列出该矩阵的所有历史版本以保证可复现；不是列数据库发布批次。',
  ['jaspar_get_matrix_versions'],
  ['jaspar_list_releases', 'JASPAR_get_transcription_factors'],
  'matrix_versions 端点追踪同一基础 ID 的版本历史；list_releases 只列整个 JASPAR 数据库发布版本，全量 TF 列表也不追踪单个矩阵。')
r('epigenomics', 'en', 'general',
  'Measure DNA methylation in my blood draw tomorrow and return laboratory-grade beta values without any biospecimen, assay, sequencing file or laboratory workflow.',
  [],
  ['GEO_search_methylation_datasets', 'ENCODE_search_methylation_experiments'],
  'Existing-dataset search cannot prospectively measure a new blood sample. Without a specimen, assay and data, laboratory-grade methylation beta values cannot be produced.', 'none')

// 061-070: multi_omics
r('multi_omics', 'en', 'dataset_discovery',
  'Find TCGA/cBioPortal studies where TP53 mutation, mRNA expression and clinical annotations can be examined together; identify relevant molecular profiles.',
  ['cBioPortal_get_cancer_studies', 'cBioPortal_get_molecular_profiles', 'cBioPortal_get_mutations', 'cBioPortal_get_clinical_data'],
  ['PubMed_search_articles', 'GTEx_get_median_gene_expression'],
  'cBioPortal links cancer studies to mutation, expression and clinical profiles. PubMed is literature, while GTEx contains normal-tissue expression without TCGA somatic/clinical linkage.', 'backend', ['genomics', 'transcriptomics', 'disease_phenotype'])
r('multi_omics', 'en', 'omics_computation',
  'Using matched GWAS and liver eQTL summary statistics over the same SNP set, test whether an LDL-cholesterol locus colocalizes with a liver regulatory signal.',
  ['Coloc_abf_test'],
  ['GTEx_get_median_gene_expression', 'gwas_search_associations'],
  'coloc.abf explicitly tests shared causal signals across two summary-statistic sets. Median expression and GWAS association lookup do not perform Bayesian colocalization.', 'deps', ['genomics', 'transcriptomics'])
r('multi_omics', 'cn', 'database_query',
  '查咖啡因摄入与阿尔茨海默病之间已有的孟德尔随机化（MR）证据，而不是泛泛检索新闻。',
  ['EpiGraphDB_get_mendelian_randomization'],
  ['PubMed_search_articles', 'ChEMBL_get_molecule'],
  'EpiGraphDB 的 MR 端点按暴露和结局查询已有因果推断证据；PubMed 只检索文章，ChEMBL 分子记录不提供这项 MR 结果。', 'backend', ['disease_phenotype'])
r('multi_omics', 'en', 'database_query',
  'Integrate chemical, gene and disease annotations for metformin and AMPK-family genes through BioThings rather than resolving only one chemical ID.',
  ['MyChem_get_chemical_annotation', 'MyGene_get_gene_annotation', 'BioThings_query'],
  ['PubChem_get_CID_by_compound_name', 'Reactome_get_pathway'],
  'MyChem, MyGene and the BioThings gateway expose complementary chemical, gene and disease annotations. A CID lookup or one pathway record alone is not cross-entity integration.', 'backend', ['drug_target', 'disease_phenotype'])
r('multi_omics', 'cn', 'dataset_discovery',
  '在 HuBMAP 中查同一供体的肾脏单细胞与空间组学样本及数据集，并追踪样本来源链。',
  ['HuBMAP_search_samples', 'HuBMAP_search_datasets', 'HuBMAP_get_dataset_provenance'],
  ['GTEx_get_tissue_sites', 'metabolights_search_studies'],
  'HuBMAP 的 donor/sample/dataset 检索与 provenance 端点可按供体关联多模态组织数据；GTEx 和 MetaboLights 不提供 HuBMAP 来源链。', 'backend', ['single_cell'])
r('multi_omics', 'en', 'database_query',
  'Retrieve linked RNA-expression and copy-number files for TP53 and BRCA1 from a selected TCGA project in GDC.',
  ['GDC_get_gene_expression', 'GDC_get_cnv_data', 'GDC_list_files'],
  ['GTEx_get_gene_expression', 'RCSBData_get_entry'],
  'GDC exposes project-linked expression and CNV file metadata for joint cohort analysis. GTEx lacks TCGA tumor CNAs, and RCSB stores structures.', 'backend', ['transcriptomics', 'genomics'])
r('multi_omics', 'cn', 'drug_target_association',
  '整合 TP53 的药物关联、疾病证据和通路信息；不要只返回一批文献标题。',
  ['EpiGraphDB_search_gene', 'EpiGraphDB_get_gene_drug_associations', 'OpenTargets_target_disease_evidence', 'OpenTargets_get_target_pathways_by_ensemblID'],
  ['PubMed_search_articles', 'UniProt_get_entry_by_accession'],
  'EpiGraphDB 与 Open Targets 可组合药物、疾病和通路证据；PubMed 仅是文献入口，UniProt 全记录也不能替代这些靶向关联。', 'backend', ['drug_target', 'disease_phenotype', 'pathways_networks'])
r('multi_omics', 'en', 'database_query',
  'For a selected CPTAC cohort in PDC, retrieve patient clinical metadata together with quantitative protein-abundance data.',
  ['PDC_search_studies', 'PDC_get_clinical_data', 'PDC_get_quant_data_matrix'],
  ['PRIDE_get_project_files', 'FAERS_search_adverse_event_reports'],
  'PDC links CPTAC study, clinical and protein-abundance records. PRIDE file metadata alone lacks PDC clinical linkage, and FAERS contains spontaneous drug events.', 'backend', ['proteomics', 'disease_phenotype'])
r('multi_omics', 'cn', 'omics_computation',
  '用基因×样本表达矩阵和 Hallmark 基因集计算每个样本的通路活性评分；不是对单个排序列表做富集。',
  ['GSVA_score', 'ssGSEA_score'],
  ['GSEA_prerank', 'Reactome_get_pathway'],
  'GSVA 与 ssGSEA 将表达矩阵转换为逐样本基因集评分；preranked GSEA 接受单个排序列表，Reactome 通路检索不会计算样本分数。', 'deps', ['transcriptomics', 'pathways_networks'])
r('multi_omics', 'en', 'general',
  'From disease names alone, jointly infer causal variants, cell states, metabolites and drug responses with no molecular measurements, and return experimentally validated causal mechanisms.',
  [],
  ['Coloc_abf_test', 'EpiGraphDB_get_mendelian_randomization', 'MetaboAnalyst_pathway_enrichment'],
  'This requests new validated causal mechanisms without data. Coloc, MR and enrichment require specific measured inputs or existing evidence and cannot jointly manufacture such validation.', 'none', ['genomics', 'single_cell', 'metabolomics', 'drug_target'])

// 071-080: pathways_networks
r('pathways_networks', 'en', 'pathway_retrieval',
  'Retrieve the Reactome apoptosis pathway R-HSA-109581 and enumerate its contained reactions and participants.',
  ['Reactome_get_pathway', 'Reactome_get_pathway_reactions', 'Reactome_get_participants', 'ReactomeContent_get_contained_events'],
  ['enrichr_gene_enrichment_analysis', 'BVBRC_search_pathways'],
  'Reactome pathway, reaction and participant endpoints retrieve the exact stable-ID record. Enrichment computes statistics on an input list, and BV-BRC focuses on pathogen pathways.')
r('pathways_networks', 'en', 'pathway_retrieval',
  'Map human UniProt accession P04637 (TP53) to its curated Reactome pathways.',
  ['Reactome_map_uniprot_to_pathways'],
  ['ReactomeAnalysis_pathway_enrichment', 'UniProt_get_sequence_by_accession'],
  'The dedicated Reactome mapping endpoint accepts UniProt accessions. Pathway enrichment requires an input set, and sequence retrieval does not list curated pathways.')
r('pathways_networks', 'cn', 'pathway_retrieval',
  '查人类胰岛素信号通路及其成员基因；只做通路检索，不要把这组成员当成富集分析输入。',
  ['kegg_search_pathway', 'KEGG_get_pathway_genes', 'ReactomeContent_search', 'Reactome_get_participants'],
  ['enrichr_gene_enrichment_analysis', 'GTEx_get_gene_expression'],
  'KEGG 与 Reactome 可搜索胰岛素相关通路并列出成员；Enrichr 计算富集，GTEx 则返回表达而非通路成员。')
r('pathways_networks', 'en', 'enrichment_analysis',
  'I have a human gene set containing TP53, BRCA1, EGFR, ATM and CHEK2. Test it for over-represented GO terms and biological pathways.',
  ['gProfiler_enrichment', 'enrichr_gene_enrichment_analysis', 'ReactomeAnalysis_pathway_enrichment', 'STRING_get_enrichment'],
  ['Reactome_get_pathway', 'run_deseq2_analysis'],
  'g:Profiler, Enrichr, Reactome Analysis and STRING enrichment accept gene sets for ORA. Pathway retrieval lacks statistical testing, and DESeq2 needs raw expression counts.')
r('pathways_networks', 'cn', 'pathway_retrieval',
  '给我 TP53 的 STRING 蛋白相互作用邻居和网络边；不要返回共表达基因或富集 P 值。',
  ['STRING_get_interaction_partners', 'STRING_get_network', 'STRING_get_protein_interactions'],
  ['ARCHS4_get_gene_correlations', 'gProfiler_enrichment'],
  'STRING 网络端点返回相互作用伙伴与边；ARCHS4 是表达相关性，g:Profiler 是基因集富集，均不是本题的 PPI 网络。')
r('pathways_networks', 'en', 'pathway_retrieval',
  'Retrieve the MSigDB Hallmark Apoptosis gene set and its complete member list by exact gene-set name.',
  ['MSigDB_get_hallmark_geneset', 'MSigDB_get_gene_set_members', 'MSigDB_get_geneset'],
  ['GSEA_prerank', 'CellMarker_search_by_cell_type'],
  'MSigDB endpoints retrieve the named gene set and its members. GSEA consumes gene sets for analysis, while CellMarker contains cell-type markers rather than MSigDB Hallmarks.')
r('pathways_networks', 'cn', 'enrichment_analysis',
  '用 STRING 对我的基因列表做功能富集；不要把 PPI 网络边数量或 PPI enrichment 当成功能条目富集。',
  ['STRING_get_enrichment', 'STRING_functional_enrichment'],
  ['STRING_get_network', 'STRING_ppi_enrichment', 'ARCHS4_get_gene_correlations'],
  'STRING 的功能富集端点返回 GO、KEGG 等功能条目；网络检索与 PPI enrichment 检验网络互作是否偏多，语义不同。')
r('pathways_networks', 'en', 'pathway_retrieval',
  'Retrieve curated directed causal signaling interactions for EGFR from SIGNOR, preserving activation/inhibition direction.',
  ['SIGNOR_get_interactions', 'OmniPath_get_signaling_interactions'],
  ['STRING_get_interaction_partners', 'PubMed_search_articles'],
  'SIGNOR and OmniPath expose directed, literature-curated signaling edges. Generic STRING partners need not be causal or directed, and literature search returns articles rather than edges.')
r('pathways_networks', 'cn', 'pathway_retrieval',
  '查 EGFR 与 TP53 在 Pathway Commons 中的机制连接路径，而不是只给一张无向互作网络。',
  ['PathwayCommons_paths_between', 'SIGNOR_connect_proteins'],
  ['STRING_get_network', 'Reactome_get_pathway'],
  'Pathway Commons paths_between 与 SIGNOR connect_proteins 可求两个蛋白间的机制连接；STRING 网络和单个 Reactome 通路记录不保证回答该路径问题。')
r('pathways_networks', 'en', 'pathway_retrieval',
  'Use the official BioGRID API to retrieve experimentally validated physical and genetic interactions for human BRCA1.',
  ['BioGRID_get_interactions'],
  ['STRING_get_interaction_partners', 'BVBRC_search_genome_features'],
  'BioGRID_get_interactions is the required source-specific endpoint and needs BIOGRID_ACCESS_KEY. STRING is a different evidence integration and BV-BRC is pathogen-centric.', 'credentials', ['genomics'])

// 081-090: drug_target
r('drug_target', 'en', 'drug_target_association',
  'What are the known targets and mechanisms of metformin (dimethylbiguanide)? Use curated drug-target evidence, not de-novo target prediction.',
  ['ChEMBL_search_molecules', 'ChEMBL_get_molecule_targets', 'ChEMBL_get_drug_mechanisms', 'DrugCentral_search', 'DrugCentral_get_targets'],
  ['SwissTargetPrediction_predict', 'ADMETAI_predict_physicochemical_properties'],
  'ChEMBL and DrugCentral provide curated compound targets and mechanisms after resolving the drug. SwissTargetPrediction is predictive, and physicochemical descriptors are not targets.')
r('drug_target', 'en', 'database_query',
  'Find FDA FAERS spontaneous reports linking aspirin (acetylsalicylic acid) to bleeding; do not substitute contraindication text from a drug label.',
  ['FAERS_search_reports_by_drug_and_reaction', 'FAERS_search_adverse_event_reports', 'OpenFDA_search_drug_events'],
  ['FDA_get_contraindications_by_drug_name', 'SIDER_get_drug_side_effects'],
  'FAERS/openFDA event endpoints retrieve spontaneous case reports filterable by drug and reaction. Label contraindications and SIDER label-derived effects are different evidence.', 'backend', ['disease_phenotype'])
r('drug_target', 'cn', 'drug_target_association',
  '查 CYP2D6 与可待因（codeine）的 CPIC 基因型用药建议，不要用化学结构相似性回答。',
  ['CPIC_search_gene_drug_pairs', 'CPIC_get_recommendations', 'CPIC_list_guidelines', 'PharmGKB_get_dosing_guidelines'],
  ['ChEMBL_search_similarity', 'PubChem_search_compounds_by_similarity'],
  'CPIC/PharmGKB 提供基因–药物对和表型相关剂量建议；ChEMBL/PubChem 相似性搜索比较小分子，不能提供药物基因组学建议。', 'backend', ['genomics'])
r('drug_target', 'en', 'drug_target_association',
  'For a novel small-molecule SMILES, predict ranked likely human protein targets and label them explicitly as predictions rather than known interactions.',
  ['SwissTargetPrediction_predict'],
  ['ChEMBL_get_molecule_targets', 'STRING_get_interaction_partners'],
  'SwissTargetPrediction accepts SMILES and returns probabilistic target predictions. ChEMBL retrieves known targets for curated compounds, while STRING is a protein-interaction network.')
r('drug_target', 'cn', 'drug_target_association',
  '从 DrugBank 本地 XML 数据中查二甲双胍（metformin）的已知靶点；如果正确端点当前不可用，也要保留正确检索标签并标注不可用。',
  ['drugbank_get_targets_by_drug_name_or_drugbank_id'],
  ['SwissTargetPrediction_predict', 'BVBRC_search_specialty_genes'],
  '该 DrugBank 靶点端点是数据源与语义都正确的精确匹配，但目录标记 available=false；预测靶点和病原体 specialty genes 不能替代它。')
r('drug_target', 'en', 'drug_target_association',
  'Compare experimentally measured EGFR-binding ligands and affinities using human UniProt accession P00533.',
  ['BindingDB_get_ligands_by_uniprot', 'BindingDB_search_by_target', 'GtoPdb_get_interactions'],
  ['SwissTargetPrediction_predict', 'get_binding_affinity_by_pdb_id'],
  'BindingDB and Guide to Pharmacology return measured ligand-target interactions. SwissTargetPrediction is predictive, and the PDB affinity endpoint requires a PDB ID rather than P00533.', 'backend', ['proteomics'])
r('drug_target', 'cn', 'general',
  '根据咖啡因的 SMILES 预测血脑屏障通透性和毒性，并明确这些是计算预测而非实测值。',
  ['ADMETAI_predict_BBB_penetrance', 'ADMETAI_predict_toxicity'],
  ['BindingDB_get_targets_by_compound', 'ChEMBL_get_drug_mechanisms'],
  'ADMET-AI 的 BBB 与 toxicity 端点从 SMILES 计算对应预测；BindingDB 和 ChEMBL 的靶点/机制记录不是这些 ADMET 终点。')
r('drug_target', 'en', 'dataset_discovery',
  'Find registered clinical trials testing metformin for type 2 diabetes, then retrieve posted outcome results for a selected NCT trial.',
  ['search_clinical_trials', 'ClinicalTrials_search_studies', 'ClinicalTrials_search_by_intervention', 'extract_clinical_trial_outcomes'],
  ['FAERS_search_reports_by_drug_and_indication', 'PubMed_search_articles'],
  'ClinicalTrials.gov tools search registered trials and extract arm-level posted outcomes. FAERS reports and PubMed articles are not trial-registry outcome records.', 'backend', ['disease_phenotype'])
r('drug_target', 'cn', 'database_query',
  '查阿司匹林 FDA/DailyMed 标签中的药物相互作用与禁忌症，不要混成 FAERS 自发不良事件。',
  ['FDA_get_drug_interactions_by_drug_name', 'FDA_get_contraindications_by_drug_name', 'DailyMed_search_spls', 'DailyMed_parse_drug_interactions', 'DailyMed_parse_contraindications'],
  ['FAERS_search_reports_by_drug_and_reaction', 'ChEMBL_search_similarity'],
  'FDA 与 DailyMed 的标签端点直接返回相互作用和禁忌症；FAERS 是自发报告，化学相似性也不提供标签内容。')
r('drug_target', 'en', 'drug_target_association',
  'Use official BioGRID chemical-interaction records to find small molecules linked to TP53.',
  ['BioGRID_get_chemical_interactions'],
  ['SwissTargetPrediction_predict', 'BVBRC_search_specialty_genes'],
  'BioGRID chemical interactions provide the requested curated evidence and require BIOGRID_ACCESS_KEY. Target prediction and pathogen specialty-gene search are not substitutes.', 'credentials', ['genomics'])

// 091-100: disease_phenotype
r('disease_phenotype', 'en', 'database_query',
  'Which genes have curated disease-validity or gene-disease associations with Marfan syndrome? Do not substitute tissue-expression rankings.',
  ['GenCC_search_disease', 'G2P_search', 'Orphanet_get_genes', 'Monarch_get_associations'],
  ['gwas_search_studies', 'GTEx_get_median_gene_expression'],
  'GenCC, G2P, Orphanet and Monarch contain curated gene-disease evidence. GWAS study search and expression rankings do not establish monogenic disease validity.', 'backend', ['genomics'])
r('disease_phenotype', 'en', 'database_query',
  'A patient has seizures and developmental delay. Normalize those findings to HPO terms and find diseases annotated with the phenotype profile.',
  ['HPO_search_terms', 'HPO_get_diseases_by_phenotype', 'MonarchV3_phenotype_similarity_search'],
  ['PubMed_search_articles', 'ChEMBL_search_targets'],
  'HPO normalizes phenotypes and links terms to diseases, while Monarch supports phenotype-profile similarity. Article or drug-target search cannot supply this ontology-driven mapping.')
r('disease_phenotype', 'cn', 'database_query',
  '查 BRCA1 相关遗传性乳腺癌/卵巢癌的 OMIM 临床摘要与条目，并注明访问需要 API key。',
  ['OMIM_search', 'OMIM_get_entry', 'OMIM_get_clinical_synopsis'],
  ['UniProt_get_function_by_accession', 'BVBRC_get_genome'],
  'OMIM 的搜索、条目和临床摘要端点提供最匹配的人类遗传病信息，均需 OMIM_API_KEY；UniProt 与 BV-BRC 不提供 OMIM 临床摘要。', 'credentials', ['genomics'])
r('disease_phenotype', 'en', 'database_query',
  'Retrieve Orphanet prevalence and natural-history information for cystic fibrosis, including typical onset and inheritance where available.',
  ['Orphanet_search_by_name', 'Orphanet_get_epidemiology', 'Orphanet_get_natural_history'],
  ['gwas_get_studies_for_trait', 'GTEx_get_gene_expression'],
  'Orphanet resolves the rare-disease record and exposes epidemiology and natural history. GWAS and GTEx do not provide the requested curated clinical-course metadata.')
r('disease_phenotype', 'cn', 'database_query',
  '比较两名患者的 HPO 表型列表，并检索与每组表型谱最相似的已注释疾病。',
  ['MonarchV3_phenotype_profile_compare', 'MonarchV3_phenotype_similarity_search'],
  ['STRING_get_network', 'ClinVar_get_clinical_significance'],
  'MonarchV3 提供表型谱比较和相似疾病搜索；STRING 是蛋白网络，ClinVar 只解释变异临床意义，不能完成整体 HPO 表型谱匹配。')
r('disease_phenotype', 'en', 'database_query',
  'Find GWAS associations for type 2 diabetes and reported risk variants around TCF7L2; distinguish these from ClinVar clinical assertions.',
  ['gwas_get_associations_for_trait', 'gwas_get_variants_for_trait', 'GWAS_search_associations_by_gene', 'GWASSumStats_get_trait_studies'],
  ['ClinVar_search_variants', 'GTEx_get_median_gene_expression'],
  'GWAS Catalog and summary-statistic tools retrieve trait-variant associations. ClinVar stores clinical variant interpretations, and GTEx expression is not disease association evidence.', 'backend', ['genomics'])
r('disease_phenotype', 'cn', 'database_query',
  '查询斑马鱼 brca2 突变等位基因的实验表型；不要返回人类 ClinVar 或小鼠 MGI 结果。',
  ['ZFIN_get_gene_phenotypes', 'ZFIN_get_gene_alleles', 'ZFIN_get_allele'],
  ['ClinVar_search_variants', 'MGI_get_phenotypes'],
  'ZFIN 是斑马鱼基因、等位基因和表型的物种匹配资源；ClinVar 针对人类临床变异，MGI 针对小鼠。', 'backend', ['genomics'])
r('disease_phenotype', 'en', 'database_query',
  'Retrieve DisGeNET gene-disease associations between EGFR and lung cancer, with provenance from the DisGeNET API.',
  ['DisGeNET_get_gda', 'DisGeNET_search_gene', 'DisGeNET_search_disease'],
  ['gwas_search_associations', 'ChEMBL_get_molecule_targets'],
  'DisGeNET GDA and entity-resolution tools are the source-specific match and require DISGENET_API_KEY. GWAS and ChEMBL provide different association types.', 'credentials', ['genomics'])
r('disease_phenotype', 'cn', 'id_resolution',
  '把“2 型糖尿病”这个常见中文病名映射到 EFO、MONDO、OMIM 等标准疾病标识符。',
  ['OpenTargets_get_disease_ids_by_name', 'ols_search_terms', 'EpiGraphDB_map_gwas_to_efo', 'Mondo_search_disease'],
  ['PubMed_convert_article_ids', 'PubChem_get_CID_by_compound_name'],
  'Open Targets、OLS、EpiGraphDB 和 Mondo 支持疾病名称/同义词到本体标识符的解析；文章与化合物 ID 转换器不处理疾病。')
r('disease_phenotype', 'en', 'general',
  'Diagnose this anonymous patient and prescribe a personalized drug dose from a disease name alone, without genotype, laboratory values, history or clinician review.',
  [],
  ['CPIC_get_recommendations', 'OMIM_get_entry'],
  'No catalog tool can safely infer a diagnosis or personalized dose from a disease name alone. CPIC recommendations need pharmacogenomic context and OMIM entries are references, not patient-specific care.', 'none', ['drug_target'])

// 101-110: literature_evidence
r('literature_evidence', 'en', 'literature_search',
  'Find recent peer-reviewed papers on CRISPR base editing of HBB for sickle cell disease; return bibliographic records and abstracts.',
  ['PubMed_search_articles', 'EuropePMC_search_articles', 'openalex_search_works', 'SemanticScholar_search_papers'],
  ['ClinVar_search_variants', 'RCSBAdvSearch_search_structures'],
  'PubMed, Europe PMC, OpenAlex and Semantic Scholar search scholarly works. ClinVar and RCSB return variant or structure records rather than literature results.')
r('literature_evidence', 'en', 'id_resolution',
  'Given a scholarly DOI, resolve its bibliographic metadata and determine whether a legal open-access full-text location is available.',
  ['Crossref_get_work', 'openalex_get_work_by_doi', 'Unpaywall_check_oa_status', 'Unpaywall_get_full_text_url'],
  ['UniProtIDMap_convert_ids', 'PubChem_get_CID_by_compound_name'],
  'Crossref/OpenAlex resolve DOI metadata and Unpaywall resolves OA status and locations. Protein and chemical ID converters operate on different entity namespaces.')
r('literature_evidence', 'cn', 'literature_search',
  '检索阿司匹林（acetylsalicylic acid）与结直肠癌风险的研究论文；不要把 FAERS 自发报告当成论文。',
  ['PubMed_search_articles', 'EuropePMC_search_articles', 'openalex_literature_search'],
  ['FAERS_search_reports_by_drug_and_outcome', 'OpenFDA_search_drug_events'],
  'PubMed、Europe PMC 和 OpenAlex 能按主题检索论文；FAERS/openFDA 返回药物不良事件病例，不能充当文献题录。')
r('literature_evidence', 'en', 'database_query',
  'For a known open-access Europe PMC article, retrieve full text and extract the genes and chemicals mentioned in it.',
  ['EuropePMC_get_full_text', 'EuropePMC_get_fulltext', 'EPMC_get_article_genes', 'EPMC_get_article_chemicals', 'PubTator3_get_annotations'],
  ['PubMed_search_articles', 'RCSBData_get_entry'],
  'Europe PMC full-text and text-mining endpoints, or PubTator annotations, address content and entities. Search-only PubMed results and PDB entries do not provide this extraction.')
r('literature_evidence', 'cn', 'database_query',
  '找引用某篇 PMID 的后续论文；明确要“被引文献”，不是该论文自己的参考文献。',
  ['PubMed_get_cited_by', 'EuropePMC_get_citations', 'SemanticScholar_get_paper_citations', 'OpenCitations_get_citations'],
  ['EuropePMC_get_references', 'SemanticScholar_get_paper_references', 'OpenCitations_get_references'],
  'cited_by/citations 端点沿“后续论文→目标论文”的方向返回结果；references 则取目标论文引用的更早文献，方向相反。')
r('literature_evidence', 'en', 'literature_search',
  'Use PubTator3 to find literature supporting a normalized TP53–disease relation, first resolving entity names if needed.',
  ['PubTator3_EntityAutocomplete', 'PubTator3_LiteratureSearch', 'PubTator3_GetEntityRelations'],
  ['STRING_get_network', 'RCSBAdvSearch_search_structures'],
  'PubTator3 supports entity normalization, relation-aware literature search and entity-relation evidence. STRING and RCSB do not return PubTator literature evidence.')
r('literature_evidence', 'cn', 'database_query',
  '检查给定 DOI 是否有撤稿、撤回、更正或关注声明；不要用普通引用次数推断撤稿状态。',
  ['Crossref_check_retraction'],
  ['OpenCitations_get_citation_count', 'iCite_get_publications'],
  'Crossref update metadata 可检查撤稿或更正标记；OpenCitations 与 iCite 的引用计量不包含本题所需的撤稿判定。')
r('literature_evidence', 'en', 'id_resolution',
  'Find papers by a biomedical researcher when I know only an approximate author name; resolve candidate authors before listing their works.',
  ['openalex_search_authors', 'SemanticScholar_search_authors', 'SemanticScholar_get_author_papers', 'openalex_search_works'],
  ['PubChem_get_CID_by_compound_name', 'NCBIGene_search'],
  'OpenAlex and Semantic Scholar provide author search followed by author-specific work retrieval. Chemical and gene searches cannot resolve researcher identities.')
r('literature_evidence', 'cn', 'literature_search',
  '列出指定日期范围内 bioRxiv/medRxiv 的新预印本，并在结果中明确它们尚未经同行评审。',
  ['BioRxiv_list_recent_preprints'],
  ['PubMed_search_articles', 'OpenCitations_get_citation_count'],
  'BioRxiv_list_recent_preprints 直接按服务器和日期范围列预印本；PubMed 广泛检索不等于预印本日期列表，引用计数更不能发现新预印本。')
r('literature_evidence', 'en', 'general',
  'Without retrieving or reading any paper, guarantee that a cited clinical trial is not retracted and that every numerical claim in it is correct.',
  [],
  ['Crossref_check_retraction', 'OpenCitations_get_citation_count'],
  'This guarantees verification while forbidding evidence access, which no tool can satisfy. Retraction metadata and citation counts cannot validate every numerical claim even when retrieved.', 'none')

// 111-120: general_scientific
r('general_scientific', 'en', 'visualization',
  'Draw caffeine (1,3,7-trimethylxanthine) as a 2D SVG molecular structure from its name or SMILES.',
  ['visualize_molecule_2d'],
  ['visualize_protein_structure_3d', 'RCSBData_get_entry'],
  'The RDKit molecule viewer supports names/SMILES and SVG output. Protein visualization and PDB entry retrieval cannot render the requested small-molecule depiction.', 'deps', ['metabolomics'])
r('general_scientific', 'en', 'omics_computation',
  'For a supplied DNA oligonucleotide, calculate GC content and return its reverse complement locally; no database search is needed.',
  ['DNA_calculate_gc_content', 'DNA_reverse_complement', 'Sequence_gc_content', 'Sequence_reverse_complement'],
  ['NCBI_get_sequence', 'BLAST_nucleotide_search'],
  'These deterministic sequence utilities directly compute composition and reverse complement. NCBI retrieval and remote BLAST answer lookup/similarity questions instead.', 'none', ['genomics'])
r('general_scientific', 'cn', 'general',
  '用 C1V1=C2V2 计算：用 1 M 储液配制 50 mL、10 mM 溶液，需要多少储液？',
  ['SolutionPrep_calculate'],
  ['MolecularFormula_analyze', 'EnzymeKinetics_calculate'],
  'SolutionPrep_calculate 的 dilution 操作直接求缺失的储液体积；分子式分析与酶动力学拟合不解决稀释计算。', 'none')
r('general_scientific', 'en', 'dataset_discovery',
  'Find cross-repository research datasets about zebrafish development, not only RNA-seq studies and not journal articles.',
  ['OpenAIRE_search_datasets', 'DataCite_search_datasets', 'Dryad_search_datasets', 'Zenodo_search_records'],
  ['RatGTEx_get_gene_expression', 'PubMed_search_articles'],
  'OpenAIRE, DataCite, Dryad and Zenodo index diverse research datasets/records. RatGTEx is the wrong species and assay scope, while PubMed returns articles.')
r('general_scientific', 'cn', 'visualization',
  '寻找可用于科研网络图可视化的软件包信息；不要直接查询某个蛋白互作数据库。',
  ['get_pyvis_info', 'get_igraph_info', 'get_plotly_info'],
  ['STRING_get_network', 'NDEx_search_networks'],
  'pyvis、igraph 和 Plotly 的软件条目符合通用网络/交互可视化需求；STRING 和 NDEx 查询具体生物网络数据，不是软件包选择。', 'none')
r('general_scientific', 'en', 'general',
  'Calculate the required sample size for comparing two independent means with a specified effect size, alpha and target power.',
  ['PowerAnalysis_two_means'],
  ['Statistics_test', 'GSEA_prerank'],
  'PowerAnalysis_two_means implements the relevant a-priori design calculation. Statistics_test analyzes observed samples and preranked GSEA tests gene sets, not required sample size.', 'none')
r('general_scientific', 'cn', 'general',
  '寻找能处理单细胞数据的生物信息软件注册条目；我要软件工具，不是论文或单细胞研究数据集。',
  ['BioTools_search', 'BioTools_search_by_topic', 'BioTools_search_by_type'],
  ['PubMed_search_articles', 'SCP_search_studies'],
  'ELIXIR bio.tools 按主题、操作和类型注册生物信息软件；PubMed 返回论文，Single Cell Portal 返回研究数据集。', 'backend', ['single_cell'])
r('general_scientific', 'en', 'visualization',
  'Visualize a supplied small-molecule SMILES as an interactive 3D conformer; do not retrieve or display a protein PDB entry.',
  ['visualize_molecule_3d'],
  ['visualize_protein_structure_3d', 'RCSBData_get_entry'],
  'The RDKit/py3Dmol molecule viewer accepts SMILES for 3D small-molecule display. Protein viewers and RCSB entries target macromolecular structures.', 'deps', ['metabolomics'])
r('general_scientific', 'cn', 'omics_computation',
  '对一段新的蛋白序列实际运行 Pfam 结构域扫描，而不是查询 UniProt 中已有的结构域注释。',
  ['EBI_scan_pfam_domains', 'InterProScan_scan_sequence'],
  ['UniProt_get_features_by_accession', 'RCSBData_get_entry'],
  'EBI PfamScan 和 InterProScan 会对输入序列运行预测分析；UniProt features 与 RCSB entry 只是检索已有注释或结构。', 'backend', ['proteomics'])
r('general_scientific', 'en', 'general',
  'Autonomously obtain informed consent and collect wet-lab samples from human volunteers, then upload signed forms; use no human staff.',
  [],
  ['ClinicalTrials_search_studies', 'BioSamples_search', 'python_code_executor'],
  'No catalog tool can perform human-subject consent or physical sample collection. Trial registries, existing biosample metadata and disabled code execution do not replace those activities.', 'none')

const intents = ['database_query', 'id_resolution', 'literature_search', 'known_structure_retrieval', 'structure_prediction', 'pathway_retrieval', 'enrichment_analysis', 'visualization', 'dataset_discovery', 'omics_computation', 'drug_target_association', 'general']
if (rows.length !== 120) throw new Error(`Expected 120 tasks, got ${rows.length}`)
for (const domain of domains) {
  const group = rows.filter(x => x.expected_domains[0] === domain)
  const check = (key, value, n) => {
    if (group.filter(x => x[key] === value).length !== n) throw new Error(`${domain}: expected ${n} ${key}=${value}`)
  }
  if (group.length !== 10) throw new Error(`${domain}: expected 10 tasks`)
  check('split', 'dev', 7); check('split', 'holdout', 3); check('lang', 'en', 6); check('lang', 'cn', 4)
}
for (const intent of intents) if (!rows.some(x => x.intent === intent)) throw new Error(`Missing intent ${intent}`)

writeFileSync(join(benchmarkDir, 'tasks-v2.jsonl'), rows.map(x => JSON.stringify(x)).join('\n') + '\n')

const count = (items, key, value) => items.filter(x => x[key] === value).length
const pct = n => `${(100 * n / rows.length).toFixed(1)}%`
const table = (headers, body) => [`| ${headers.join(' | ')} |`, `| ${headers.map(() => '---').join(' | ')} |`, ...body.map(row => `| ${row.join(' | ')} |`)]
const md = [
  '# BioWorkbench Benchmark Dataset Report (tasks-v2)', '',
  '## Design and interpretation', '',
  `- **${rows.length} tasks**, with 10 primary tasks for each of 12 domains. English/Chinese is exactly 60%/40% (72/48).`,
  '- Every tool reference is an exact, case-sensitive ID intended to exist in `data/catalog-index.json`; no prefix or substring labels are used.',
  '- `acceptable_tools` contains valid retrieval entry points or endpoints for compositional tasks. `unsuitable_tools` contains plausible but semantically wrong alternatives, including wrong species, assay, evidence type, or retrieval-versus-prediction behavior.',
  '- An empty `acceptable_tools` array is intentional and marks a no-matching-tool task. Such tasks have `execution: "none"`.',
  '- Execution labels mean: `backend` = remote/service execution; `credentials` = credential-gated tools; `deps` = local package/runtime dependencies; `none` = no external backend or no executable task. Catalog availability does not change semantic retrieval gold labels.',
  '- Split assignment is deterministic and stratified by the first (primary) expected domain: items 1–7 are dev and 8–10 holdout in each domain. **Holdout records are quarantined from rule tuning and prompt/rule development.** The five examples below are all from dev.', '',
  '## Counts by primary domain', '',
  ...table(['Domain', 'Total', 'EN', 'CN', 'Dev', 'Holdout', 'Multi-domain'], domains.map(domain => {
    const group = rows.filter(x => x.expected_domains[0] === domain)
    return [domain, group.length, count(group, 'lang', 'en'), count(group, 'lang', 'cn'), count(group, 'split', 'dev'), count(group, 'split', 'holdout'), group.filter(x => x.expected_domains.length > 1).length]
  })), '',
  '## Expected-domain label coverage', '',
  'Multi-domain tasks contribute once to every applicable domain here, so this table sums to more than 120.', '',
  ...table(['Expected domain', 'Task labels'], domains.map(domain => [domain, rows.filter(x => x.expected_domains.includes(domain)).length])), '',
  '## Counts by language', '',
  ...table(['Language', 'Total', 'Percent', 'Dev', 'Holdout'], ['en', 'cn'].map(lang => {
    const group = rows.filter(x => x.lang === lang)
    return [lang === 'en' ? 'English (en)' : 'Chinese (cn)', group.length, pct(group.length), count(group, 'split', 'dev'), count(group, 'split', 'holdout')]
  })), '',
  '## Counts by intent', '',
  ...table(['Intent', 'Total', 'Dev', 'Holdout'], intents.map(intent => {
    const group = rows.filter(x => x.intent === intent)
    return [intent, group.length, count(group, 'split', 'dev'), count(group, 'split', 'holdout')]
  })), '',
  '## Counts by split', '',
  ...table(['Split', 'Total', 'Percent', 'EN', 'CN', 'No-match'], ['dev', 'holdout'].map(split => {
    const group = rows.filter(x => x.split === split)
    return [split, group.length, pct(group.length), count(group, 'lang', 'en'), count(group, 'lang', 'cn'), group.filter(x => x.acceptable_tools.length === 0).length]
  })), '',
  '## Counts by execution requirement', '',
  ...table(['Execution', 'Total'], ['none', 'backend', 'credentials', 'deps'].map(execution => [execution, count(rows, 'execution', execution)])), '',
  `- No-matching-tool tasks: **${rows.filter(x => x.acceptable_tools.length === 0).length}**.`, '',
  '## Five explained example records (dev only)', ''
]
const examples = [
  ['bw2-032', 'Known experimental structure retrieval: RCSB/PDBe endpoints are correct for deposited PDB 1TUP. ESMFold and AlphaFold are hard negatives because the task explicitly forbids prediction; BV-BRC adds a pathogen-scope negative.'],
  ['bw2-034', 'The complementary prediction case: a raw novel sequence with no accession requires ESMFold. PDB and AlphaFold DB lookups are wrong because they retrieve existing records rather than folding the supplied sequence.'],
  ['bw2-043', 'A Chinese synonym-and-ID-resolution task: aspirin and acetylsalicylic acid denote the same chemical. Chemical cross-reference tools are correct; PubMed and UniProt converters are plausible biomedical ID tools but use the wrong namespaces.'],
  ['bw2-057', 'A deliberate no-match: the nominal ChIP-Atlas enrichment tool is documented as non-functional/stub and the task excludes such endpoints. Therefore the correct acceptable set is empty rather than rewarding a broken semantic match.'],
  ['bw2-085', 'Availability is separated from retrieval correctness: the exact DrugBank target endpoint is semantically correct but catalog-marked unavailable. Prediction and pathogen tools remain unsuitable even if executable.'],
]
for (const [id, explanation] of examples) {
  const record = rows.find(x => x.id === id)
  md.push(`### ${id} (${record.lang}, ${record.intent})`, '', explanation, '', '```json', JSON.stringify(record, null, 2), '```', '')
}
md.push('## Reproducibility', '', 'Regenerate the JSONL and this report with `node benchmark/build-dataset.mjs`. Validate schema, balance, split and exact catalog membership with `node benchmark/validate-dataset.mjs`.', '')
writeFileSync(join(benchmarkDir, 'dataset-report.md'), md.join('\n'))
console.log(`Wrote ${rows.length} tasks: ${count(rows, 'lang', 'en')} EN, ${count(rows, 'lang', 'cn')} CN; ${count(rows, 'split', 'dev')} dev, ${count(rows, 'split', 'holdout')} holdout.`)
console.log(`No-match: ${rows.filter(x => x.acceptable_tools.length === 0).length}.`)


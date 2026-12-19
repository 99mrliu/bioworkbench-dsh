# BioWorkbench v0.3 Benchmark Dataset Report

## Build and review design

This build contains **500 reviewed tool-discovery tasks** derived from 250 hand-authored EN/ZH-equivalent intent pairs. It does not import or copy the v2 JSONL. Every referenced ID was checked exactly against both `data/catalog-index.json` and `data/catalog-schemas.json`; catalog categories and descriptions were required to be present.

The bank contains 180 standard pairs, 40 identifier/species/entity challenge pairs, and 30 hard-negative/ambiguous/unsupported pairs. Full relevance is grade 2 and partial relevance is grade 1. Negative tasks deliberately have no relevant tools and must specify plausible wrong alternatives.

The split is assigned at pair level by stable SHA-256 ordering within each primary domain. Each domain has a fixed frozen-pair quota, yielding exactly 70% development and 30% frozen records with equal EN/ZH representation. Pair members never cross splits. The frozen records are labels for evaluation only and are not used to tune retrieval rules.

## Summary

| Measure | Count |
| --- | --- |
| Tasks | 500 |
| Equivalent EN/ZH pairs | 250 |
| Challenge tasks | 80 |
| Negative tasks | 60 |
| Unique referenced tool IDs | 617 |
| Unique relevant tool IDs | 554 |
| Referenced catalog categories | 214 |
| Grade-2 labels | 906 |
| Grade-1 labels | 434 |

## Counts by primary domain

Primary domain is the first item in `expected_domains`; secondary domains are not double-counted in this table.

| Domain | Total | Dev | Frozen | EN | ZH | Challenge | Negative |
| --- | --- | --- | --- | --- | --- | --- | --- |
| genomics | 52 | 36 | 16 | 26 | 26 | 8 | 6 |
| transcriptomics | 48 | 34 | 14 | 24 | 24 | 8 | 6 |
| single_cell | 44 | 30 | 14 | 22 | 22 | 6 | 4 |
| proteomics | 48 | 34 | 14 | 24 | 24 | 10 | 6 |
| metabolomics | 40 | 28 | 12 | 20 | 20 | 6 | 4 |
| epigenomics | 40 | 28 | 12 | 20 | 20 | 6 | 4 |
| multi_omics | 36 | 26 | 10 | 18 | 18 | 4 | 6 |
| pathways_networks | 44 | 30 | 14 | 22 | 22 | 6 | 4 |
| drug_target | 48 | 34 | 14 | 24 | 24 | 10 | 6 |
| disease_phenotype | 40 | 28 | 12 | 20 | 20 | 6 | 6 |
| literature_evidence | 36 | 26 | 10 | 18 | 18 | 6 | 4 |
| general_scientific | 24 | 16 | 8 | 12 | 12 | 4 | 4 |

## Counts by language

| Language | Total | Percent | Dev | Frozen | Pairs represented |
| --- | --- | --- | --- | --- | --- |
| en | 250 | 50.0% | 175 | 75 | 250 |
| zh | 250 | 50.0% | 175 | 75 | 250 |
| mixed | 0 | 0.0% | 0 | 0 | 0 |

## Counts by intent

| Intent | Total | Percent | Dev | Frozen | Challenge | Negative |
| --- | --- | --- | --- | --- | --- | --- |
| database_query | 240 | 48.0% | 168 | 72 | 42 | 18 |
| id_resolution | 56 | 11.2% | 44 | 12 | 20 | 4 |
| literature_search | 10 | 2.0% | 4 | 6 | 0 | 2 |
| known_structure_retrieval | 12 | 2.4% | 10 | 2 | 6 | 2 |
| structure_prediction | 2 | 0.4% | 2 | 0 | 0 | 0 |
| pathway_retrieval | 28 | 5.6% | 18 | 10 | 4 | 2 |
| enrichment_analysis | 12 | 2.4% | 8 | 4 | 0 | 4 |
| visualization | 4 | 0.8% | 2 | 2 | 2 | 0 |
| dataset_discovery | 46 | 9.2% | 32 | 14 | 0 | 0 |
| omics_computation | 32 | 6.4% | 20 | 12 | 0 | 10 |
| drug_target_association | 26 | 5.2% | 20 | 6 | 6 | 4 |
| general | 32 | 6.4% | 22 | 10 | 0 | 14 |

## Counts by split

| Split | Total | Percent | EN | ZH | Pairs | Challenge | Negative |
| --- | --- | --- | --- | --- | --- | --- | --- |
| dev | 350 | 70.0% | 175 | 175 | 175 | 60 | 48 |
| frozen | 150 | 30.0% | 75 | 75 | 75 | 20 | 12 |

## Execution labels

| Execution | Tasks |
| --- | --- |
| none | 76 |
| backend | 394 |
| credentials | 8 |
| deps | 22 |

## Five explained examples

### 1. Routine gene resolution with graded relevance

- **Record:** `bw3-0001`; **pair:** `bw3-p0001`; **split:** `dev`; **language:** `en`
- **Task:** Resolve the official human BRCA2 gene record, including its approved nomenclature and stable gene identifiers.
- **Domains / intent:** `genomics` / `id_resolution`
- **Required capability:** official human gene nomenclature and identifier resolution
- **Relevant tools (graded):** `HGNC_fetch_gene_by_symbol`=2, `Ensembl_lookup_gene_by_symbol`=2, `NCBIDatasets_get_gene_by_symbol`=1
- **Plausible but unsuitable:** `UniProt_search`, `ChEMBL_search_targets`
- **Why:** Shows why multiple gene resources can be fully correct while a broader gene service is only partial; protein and drug-target tools are plausible but wrong. Gene nomenclature and genome resources directly resolve BRCA2. Protein search loses gene-specific nomenclature, and drug-target search is not an official gene registry lookup.

### 2. Entity-confusion challenge

- **Record:** `bw3-0361`; **pair:** `bw3-p0181`; **split:** `dev`; **language:** `en`
- **Task:** Resolve uppercase human EGFR, also called ERBB1, to its Ensembl gene record; do not confuse it with renal eGFR.
- **Domains / intent:** `genomics` / `id_resolution`
- **Required capability:** case-sensitive EGFR gene-entity recognition distinct from eGFR
- **Relevant tools (graded):** `Ensembl_lookup_gene_by_symbol`=2, `HGNC_fetch_gene_by_symbol`=2, `OpenTargets_get_target_id_description_by_name`=1
- **Plausible but unsuitable:** `ClinicalCalc_eGFR_CKD_EPI`, `UniProt_get_entry_by_accession`
- **Why:** Tests uppercase EGFR/ERBB1 gene recognition against the superficially similar renal eGFR abbreviation. EGFR/ERBB1 is a human gene entity requiring gene-symbol resolution. The eGFR calculator estimates renal filtration from clinical inputs, and a protein accession endpoint lacks the required gene-symbol input.

### 3. Unsupported computation negative

- **Record:** `bw3-0448`; **pair:** `bw3-p0224`; **split:** `dev`; **language:** `zh`
- **Task:** 仅凭一句表型描述返回统计显著的差异表达基因和精确 FDR，不提供任何计数数据或样本元数据。
- **Domains / intent:** `transcriptomics` / `omics_computation`
- **Required capability:** differential expression cannot be computed without observations and design
- **Relevant tools (graded):** None (unsupported task)
- **Plausible but unsuitable:** `run_deseq2_analysis`, `RNAseq_edger_limma_de`
- **Why:** The correct answer is no tool: count-model differential expression cannot produce exact FDR values without counts and a sample design. DESeq2 and edgeR/limma require observed counts, sample assignments and a contrast. A phenotype sentence contains no measurements, so exact differential-expression statistics would be fabricated.

### 4. Cross-omics computation

- **Record:** `bw3-0201`; **pair:** `bw3-p0101`; **split:** `dev`; **language:** `en`
- **Task:** Using matched GWAS and liver eQTL summary statistics over the same SNP set, test colocalization of an LDL-cholesterol locus.
- **Domains / intent:** `multi_omics`, `genomics`, `transcriptomics` / `omics_computation`
- **Required capability:** Bayesian colocalization of matched GWAS and eQTL summary statistics
- **Relevant tools (graded):** `Coloc_abf_test`=2
- **Plausible but unsuitable:** `GTEx_get_median_gene_expression`, `gwas_search_associations`
- **Why:** Requires an actual colocalization method over matched summary statistics, not expression retrieval or GWAS lookup. coloc.abf directly tests shared causal signals from two summary-statistic sets. Baseline expression and GWAS association lookup do not perform Bayesian colocalization.

### 5. Directional literature evidence

- **Record:** `bw3-0328`; **pair:** `bw3-p0164`; **split:** `dev`; **language:** `zh`
- **Task:** 查找引用指定 PMID 的后续论文，明确检索施引文献，而不是该论文自己引用的参考文献。
- **Domains / intent:** `literature_evidence` / `database_query`
- **Required capability:** forward-citation retrieval in the correct graph direction
- **Relevant tools (graded):** `PubMed_get_cited_by`=2, `EuropePMC_get_citations`=2, `SemanticScholar_get_paper_citations`=2, `OpenCitations_get_citations`=1
- **Plausible but unsuitable:** `EuropePMC_get_references`, `SemanticScholar_get_paper_references`, `OpenCitations_get_references`
- **Why:** Distinguishes later citing papers from the target article’s own reference list; reversing citation direction is a labeled failure. Cited-by and citation endpoints follow the forward direction from later papers to the target. Reference endpoints traverse the reverse direction and therefore answer the opposite question.

## Reproduction and validation

Run `node benchmark/v3/build.mjs` from the project root, then `node benchmark/v3/validate.mjs`. The validator independently parses the emitted JSONL and checks all minimums, exact catalog membership, schema fields, graded relevance, disjoint labels, pair equivalence, domain/language split stratification, and answer-key or serialized synonym leakage.

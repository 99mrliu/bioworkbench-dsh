# BioWorkbench Benchmark Dataset Report (tasks-v2)

## Design and interpretation

- **120 tasks**, with 10 primary tasks for each of 12 domains. English/Chinese is exactly 60%/40% (72/48).
- Every tool reference is an exact, case-sensitive ID intended to exist in `data/catalog-index.json`; no prefix or substring labels are used.
- `acceptable_tools` contains valid retrieval entry points or endpoints for compositional tasks. `unsuitable_tools` contains plausible but semantically wrong alternatives, including wrong species, assay, evidence type, or retrieval-versus-prediction behavior.
- An empty `acceptable_tools` array is intentional and marks a no-matching-tool task. Such tasks have `execution: "none"`.
- Execution labels mean: `backend` = remote/service execution; `credentials` = credential-gated tools; `deps` = local package/runtime dependencies; `none` = no external backend or no executable task. Catalog availability does not change semantic retrieval gold labels.
- Split assignment is deterministic and stratified by the first (primary) expected domain: items 1–7 are dev and 8–10 holdout in each domain. **Holdout records are quarantined from rule tuning and prompt/rule development.** The five examples below are all from dev.

## Counts by primary domain

| Domain | Total | EN | CN | Dev | Holdout | Multi-domain |
| --- | --- | --- | --- | --- | --- | --- |
| genomics | 10 | 6 | 4 | 7 | 3 | 3 |
| transcriptomics | 10 | 6 | 4 | 7 | 3 | 1 |
| single_cell | 10 | 6 | 4 | 7 | 3 | 7 |
| proteomics | 10 | 6 | 4 | 7 | 3 | 1 |
| metabolomics | 10 | 6 | 4 | 7 | 3 | 4 |
| epigenomics | 10 | 6 | 4 | 7 | 3 | 5 |
| multi_omics | 10 | 6 | 4 | 7 | 3 | 10 |
| pathways_networks | 10 | 6 | 4 | 7 | 3 | 1 |
| drug_target | 10 | 6 | 4 | 7 | 3 | 5 |
| disease_phenotype | 10 | 6 | 4 | 7 | 3 | 6 |
| literature_evidence | 10 | 6 | 4 | 7 | 3 | 0 |
| general_scientific | 10 | 6 | 4 | 7 | 3 | 5 |

## Expected-domain label coverage

Multi-domain tasks contribute once to every applicable domain here, so this table sums to more than 120.

| Expected domain | Task labels |
| --- | --- |
| genomics | 28 |
| transcriptomics | 19 |
| single_cell | 13 |
| proteomics | 13 |
| metabolomics | 13 |
| epigenomics | 10 |
| multi_omics | 12 |
| pathways_networks | 14 |
| drug_target | 15 |
| disease_phenotype | 20 |
| literature_evidence | 10 |
| general_scientific | 15 |

## Counts by language

| Language | Total | Percent | Dev | Holdout |
| --- | --- | --- | --- | --- |
| English (en) | 72 | 60.0% | 48 | 24 |
| Chinese (cn) | 48 | 40.0% | 36 | 12 |

## Counts by intent

| Intent | Total | Dev | Holdout |
| --- | --- | --- | --- |
| database_query | 42 | 33 | 9 |
| id_resolution | 10 | 6 | 4 |
| literature_search | 4 | 3 | 1 |
| known_structure_retrieval | 3 | 3 | 0 |
| structure_prediction | 1 | 1 | 0 |
| pathway_retrieval | 8 | 5 | 3 |
| enrichment_analysis | 5 | 5 | 0 |
| visualization | 4 | 2 | 2 |
| dataset_discovery | 15 | 12 | 3 |
| omics_computation | 8 | 3 | 5 |
| drug_target_association | 7 | 6 | 1 |
| general | 13 | 5 | 8 |

## Counts by split

| Split | Total | Percent | EN | CN | No-match |
| --- | --- | --- | --- | --- | --- |
| dev | 84 | 70.0% | 48 | 36 | 1 |
| holdout | 36 | 30.0% | 24 | 12 | 10 |

## Counts by execution requirement

| Execution | Total |
| --- | --- |
| none | 17 |
| backend | 91 |
| credentials | 4 |
| deps | 8 |

- No-matching-tool tasks: **11**.

## Five explained example records (dev only)

### bw2-032 (en, known_structure_retrieval)

Known experimental structure retrieval: RCSB/PDBe endpoints are correct for deposited PDB 1TUP. ESMFold and AlphaFold are hard negatives because the task explicitly forbids prediction; BV-BRC adds a pathogen-scope negative.

```json
{
  "id": "bw2-032",
  "task": "Retrieve the known experimental structure PDB 1TUP, a TP53-DNA complex, including experimental method and resolution. Do not predict a model.",
  "lang": "en",
  "expected_domains": [
    "proteomics"
  ],
  "intent": "known_structure_retrieval",
  "acceptable_tools": [
    "RCSBData_get_entry",
    "get_protein_metadata_by_pdb_id",
    "get_refinement_resolution_by_pdb_id",
    "pdbe_get_entry_experiment"
  ],
  "unsuitable_tools": [
    "ESMFold_predict_structure",
    "alphafold_get_prediction",
    "BVBRC_get_protein_structure"
  ],
  "reference": "RCSB Data and PDBe return deposited experimental metadata for 1TUP. ESMFold/AlphaFold are model routes, and BV-BRC restricts its structure view to pathogen records.",
  "execution": "backend",
  "split": "dev"
}
```

### bw2-034 (en, structure_prediction)

The complementary prediction case: a raw novel sequence with no accession requires ESMFold. PDB and AlphaFold DB lookups are wrong because they retrieve existing records rather than folding the supplied sequence.

```json
{
  "id": "bw2-034",
  "task": "Predict a 3D structure directly from this novel amino-acid sequence; no PDB ID or UniProt accession is available.",
  "lang": "en",
  "expected_domains": [
    "proteomics"
  ],
  "intent": "structure_prediction",
  "acceptable_tools": [
    "ESMFold_predict_structure"
  ],
  "unsuitable_tools": [
    "RCSBData_get_entry",
    "alphafold_get_prediction"
  ],
  "reference": "ESMFold accepts a raw sequence and performs structure prediction with confidence scores. RCSB needs a deposited entry and AlphaFold DB retrieves an existing precomputed model.",
  "execution": "backend",
  "split": "dev"
}
```

### bw2-043 (cn, id_resolution)

A Chinese synonym-and-ID-resolution task: aspirin and acetylsalicylic acid denote the same chemical. Chemical cross-reference tools are correct; PubMed and UniProt converters are plausible biomedical ID tools but use the wrong namespaces.

```json
{
  "id": "bw2-043",
  "task": "把阿司匹林（acetylsalicylic acid）这个通用名映射到 KEGG、PubChem 和 ChEBI 等化学标识符。",
  "lang": "cn",
  "expected_domains": [
    "metabolomics",
    "drug_target"
  ],
  "intent": "id_resolution",
  "acceptable_tools": [
    "MetaboAnalyst_name_to_id",
    "BridgeDb_search",
    "drugbank_links_search"
  ],
  "unsuitable_tools": [
    "PubMed_convert_article_ids",
    "UniProt_id_mapping"
  ],
  "reference": "MetaboAnalyst、BridgeDb 和 DrugBank 交叉引用表支持化学名称或 ID 的外部映射；PubMed 与 UniProt 的转换工具处理完全不同的实体。",
  "execution": "backend",
  "split": "dev"
}
```

### bw2-057 (cn, enrichment_analysis)

A deliberate no-match: the nominal ChIP-Atlas enrichment tool is documented as non-functional/stub and the task excludes such endpoints. Therefore the correct acceptable set is empty rather than rewarding a broken semantic match.

```json
{
  "id": "bw2-057",
  "task": "对一组 BED 区域端到端运行 ChIP-Atlas 转录因子富集，但不得使用目录中明确标为 non-functional stub 的端点。",
  "lang": "cn",
  "expected_domains": [
    "epigenomics",
    "genomics"
  ],
  "intent": "enrichment_analysis",
  "acceptable_tools": [],
  "unsuitable_tools": [
    "ChIPAtlas_enrichment_analysis",
    "gProfiler_enrichment"
  ],
  "reference": "The only nominal ChIP-Atlas enrichment endpoint is explicitly marked NON-FUNCTIONAL/stub, so it is a negative under the stated constraint. gProfiler does not perform ChIP-Atlas BED enrichment.",
  "execution": "none",
  "split": "dev"
}
```

### bw2-085 (cn, drug_target_association)

Availability is separated from retrieval correctness: the exact DrugBank target endpoint is semantically correct but catalog-marked unavailable. Prediction and pathogen tools remain unsuitable even if executable.

```json
{
  "id": "bw2-085",
  "task": "从 DrugBank 本地 XML 数据中查二甲双胍（metformin）的已知靶点；如果正确端点当前不可用，也要保留正确检索标签并标注不可用。",
  "lang": "cn",
  "expected_domains": [
    "drug_target"
  ],
  "intent": "drug_target_association",
  "acceptable_tools": [
    "drugbank_get_targets_by_drug_name_or_drugbank_id"
  ],
  "unsuitable_tools": [
    "SwissTargetPrediction_predict",
    "BVBRC_search_specialty_genes"
  ],
  "reference": "该 DrugBank 靶点端点是数据源与语义都正确的精确匹配，但目录标记 available=false；预测靶点和病原体 specialty genes 不能替代它。",
  "execution": "backend",
  "split": "dev"
}
```

## Reproducibility

Regenerate the JSONL and this report with `node benchmark/build-dataset.mjs`. Validate schema, balance, split and exact catalog membership with `node benchmark/validate-dataset.mjs`.

# BioWorkbench Data Resource Directory Report

## Coverage

- **Resources:** 289 real databases/platforms
- **Catalog category keys mapped:** 412 of 745 distinct keys; each mapped key belongs to exactly one resource
- **Tools covered:** 2,031 of 3,179 (63.9%)
- **Available tools covered:** 1,885
- **Gated tools covered:** 56
- **Resources requiring credentials:** 15 (at least one gated tool)

The resource total is deliberately different from the category-key total: related API/source keys are consolidated into their actual parent database or platform. Only resources with at least one catalog tool are included.

## Computation and verification

- `toolCount` is the number of catalog tools whose `category` occurs in the resource’s `categories` array.
- `availableCount` counts those tools with `available === true`.
- `requiresCredentials` is true exactly when at least one selected tool has `gated === true`.
- `domains` is the sorted union of domain IDs on the selected tools; `dataTypes` describes the resource’s biological content.
- Validation checked JSON parsing, required fields, valid absolute URLs, unique resource IDs, unique category ownership, nonempty resources, all explicitly requested major resources, and exact recomputation of every count and credential flag.

**Legacy-category caveat:** DrugBank uses the catalog’s real `xml` and `dataset` umbrella keys. Its counts are correctly computed at category level, but those legacy keys also contain a small number of other local reference tools; category keys were not split or rewritten.

## Top 25 resources by tool count

| Rank | Resource | Category keys | Tools | Available |
|---:|---|---:|---:|---:|
| 1 | FDA / openFDA | 12 | 224 | 192 |
| 2 | Open Targets | 3 | 72 | 37 |
| 3 | UniProt | 14 | 67 | 67 |
| 4 | Ensembl | 13 | 53 | 53 |
| 5 | RCSB Protein Data Bank | 6 | 49 | 47 |
| 6 | Protein Data Bank in Europe | 9 | 35 | 35 |
| 7 | PubChem | 3 | 33 | 33 |
| 8 | Reactome | 4 | 33 | 33 |
| 9 | ChEMBL | 1 | 29 | 29 |
| 10 | NCBI | 6 | 29 | 29 |
| 11 | DrugBank | 2 | 26 | 13 |
| 12 | KEGG | 6 | 26 | 26 |
| 13 | Europe PMC | 4 | 18 | 18 |
| 14 | InterPro | 6 | 17 | 17 |
| 15 | ClinicalTrials.gov | 1 | 16 | 15 |
| 16 | GTEx Portal | 2 | 16 | 16 |
| 17 | GWAS Catalog | 2 | 16 | 16 |
| 18 | Immune Epitope Database | 3 | 16 | 16 |
| 19 | Monarch Initiative | 3 | 16 | 16 |
| 20 | NIH RePORTER | 2 | 16 | 16 |
| 21 | ClinGen | 4 | 15 | 15 |
| 22 | cBioPortal | 1 | 14 | 14 |
| 23 | Human Protein Atlas | 1 | 14 | 10 |
| 24 | Orphanet | 2 | 14 | 14 |
| 25 | RxNav / RxNorm | 4 | 14 | 14 |

## Scope notes

The remaining catalog categories are primarily software packages, agents, analytical operations, generic orchestration, or data services not included in this directory. Coverage is therefore a computed subset of the 3,179-tool catalog, not a claim that every imported category represents a separate data resource.

# 真实科研案例执行记录

后端：ToolUniverse 4.2.10
成功领域数：6（proteomics, literature_evidence, transcriptomics, genomics, pathways_networks, disease_phenotype）

| 领域 | 工具 | 来源 | 状态 | 耗时 |
|---|---|---|---|---|
| proteomics | UniProt_get_entry_by_accession | uniprot | success | 2537ms |
| literature_evidence | PubMed_search_articles | pubmed | success | 786ms |
| transcriptomics | ARCHS4_get_gene_correlations | archs4 | success | 2413ms |
| genomics | AFND_search_hla_allele_frequencies | afnd | success | 11298ms |
| drug_target | PubChem_get_compound_2D_image_by_CID | pubchem | error | 30034ms |
| pathways_networks | Reactome_get_complex | reactome | success | 1195ms |
| disease_phenotype | Monarch_get_associations | monarch_new | success | 2050ms |
# TP53 蛋白质研究

研究问题：protein structure and function of human TP53
意图：known_structure_retrieval
后端：ToolUniverse 4.2.10

## 步骤
- **UniProt 功能与注释** — UniProt_get_entry_by_accession: success (2365ms, 100000 chars)
- **相关文献** — PubMed_search_articles: success (812ms, 1907 chars)
- **已知结构检索（1TUP p53-DNA 复合物）** — get_assembly_info_by_pdb_id: success (3877ms, 194 chars)

## 证据来源
- UniProt_get_entry_by_accession（uniprot）
- PubMed_search_articles（pubmed）
- get_assembly_info_by_pdb_id（rcsb_pdb）
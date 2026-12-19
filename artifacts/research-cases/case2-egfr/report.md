# EGFR 药靶与通路研究

研究问题：EGFR drug targets and pathways in cancer
意图：pathway_retrieval
后端：ToolUniverse 4.2.10

## 步骤
- **EGFR 基因-疾病关联（HGNC:3236）** — Monarch_get_associations: success (750ms, 5788 chars)
- **药物-靶点机制（吉非替尼）** — ChEMBL_get_drug_mechanisms: success (1143ms, 1014 chars)
- **通路/复合物** — Reactome_get_complex: success (533ms, 3864 chars)
- **文献证据** — PubMed_search_articles: success (717ms, 1994 chars)

## 证据来源
- Monarch_get_associations（monarch_new）
- ChEMBL_get_drug_mechanisms（ChEMBL）
- Reactome_get_complex（reactome）
- PubMed_search_articles（pubmed）
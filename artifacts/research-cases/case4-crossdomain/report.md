# 跨领域生物医学证据调查（二甲双胍与癌症）

研究问题：metformin drug targets, disease associations and cancer evidence
意图：drug_target_association
后端：ToolUniverse 4.2.10

## 步骤
- **二甲双胍化合物（CHEMBL1431）** — ChEMBL_get_molecule: success (1404ms, 3310 chars)
- **疾病/表型关联** — Monarch_get_associations: success (880ms, 5799 chars)
- **文献证据** — PubMed_search_articles: success (645ms, 2034 chars)
- **相关通路** — Reactome_get_complex: success (587ms, 3864 chars)

## 证据来源
- ChEMBL_get_molecule（ChEMBL）
- Monarch_get_associations（monarch_new）
- PubMed_search_articles（pubmed）
- Reactome_get_complex（reactome）
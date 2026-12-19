# 长尾分类抽样质检（v0.2）

抽样 160 个工具（未分类 40、多标签 64、长尾为主）。
估计准确率（规则 sanity）：98.1%

## 发现的问题
- RXNChemistry_predict_reaction（rxn_chemistry → unclassified）：预测类工具应属 proteomics
- Replicate_get_prediction（replicate → unclassified）：预测类工具应属 proteomics
- AlphaGenome_predict_variant（alphagenome → genomics/epigenomics）：预测类工具应属 proteomics

> 说明：此为基于语义一致性规则的自动 sanity 抽检，非人工金标准。硬问题为明确语义冲突；软提示为需人工复核项。未分类桶保留真实不确定项，未强行归类。
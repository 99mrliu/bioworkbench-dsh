# BioWorkbench Benchmark 报告

任务数：24（覆盖 12 领域），K=10

## 1. 静态初始上下文大小（精确测量）

| 模式 | 字节 | 说明 |
|---|---|---|
| A 全量暴露 | 3,507,819 | 3179 工具完整定义 |
| B ToolUniverse Compact | 8,472 | 5 入口工具 + 真实 Server Instructions |
| C DSH on-demand 目录(近似) | 425,760 | name+80字符描述目录代理 |
| D BioWorkbench 初始 | 5,669 | 领域概览 + 5 入口工具描述 |

D 相对 A 缩减：99.84%；相对 C 缩减：98.67%。

## 2. 工具发现召回率（确定性路由）

- D BioWorkbench：recall@10 = 100.0%，领域命中 = 95.8%
- B ToolUniverse find_tools：recall@10 = 95.8%（real ToolUniverse find_tools (BM25 keyword), backend v4.2.10）

## 3. 分层说明

- 静态测量：精确。
- 确定性路由 D：本地精确。
- 路由 B：真实 MCP find_tools。
- 真实模型 E2E：见 artifacts/e2e-report.json。
- 真实工具调用：见 artifacts/cases/。

## 4. 局限

- C 模式为目录代理近似，非 DSH 内部精确值。
- D 入口工具描述字节为约值（2200B），领域概览为精确测量。
- 路由召回基于 acceptable 子串匹配，非人工金标准；用于相对比较。
- 未在本脚本运行真实模型对照实验（A/B/C/D 全量模型对照），避免高成本；真实模型 E2E 单独验证 D。

## 5. 逐任务（D）

| id | 工具命中 | 领域命中 | 路由领域 |
|---|---|---|---|
| t01 | ✓ | ✓ | proteomics,genomics |
| t02 | ✓ | ✓ | proteomics,genomics,drug_target |
| t03 | ✓ | ✓ | genomics |
| t04 | ✓ | ✓ | drug_target |
| t05 | ✓ | ✓ | drug_target |
| t06 | ✓ | ✓ | pathways_networks |
| t07 | ✓ | ✓ | genomics |
| t08 | ✓ | ✓ | disease_phenotype,literature_evidence |
| t09 | ✓ | ✓ | single_cell |
| t10 | ✓ | ✓ | genomics,transcriptomics |
| t11 | ✓ | ✓ | metabolomics |
| t12 | ✓ | ✓ | epigenomics,genomics |
| t13 | ✓ | ✓ | genomics,proteomics |
| t14 | ✓ | ✓ | disease_phenotype |
| t15 | ✓ | ✓ | drug_target |
| t16 | ✓ | ✓ | proteomics,metabolomics,drug_target |
| t17 | ✓ | ✓ | genomics |
| t18 | ✓ | ✗ |  |
| t19 | ✓ | ✓ | drug_target,disease_phenotype |
| t20 | ✓ | ✓ | epigenomics,transcriptomics,proteomics |
| t21 | ✓ | ✓ | proteomics,genomics |
| t22 | ✓ | ✓ | disease_phenotype |
| t23 | ✓ | ✓ | transcriptomics,literature_evidence |
| t24 | ✓ | ✓ | multi_omics,disease_phenotype |
# BioWorkbench v0.3.0 进度日志

> 恢复入口：本文件 + PLAN-v0.3.md + docs/root-cause-v03.md。分支 v0.3-dev，基线 v0.2.1-baseline。

## 2026-12-19 03:26 — Phase 0 接管与根因

### 已完成
- 基线标签 v0.2.1-baseline，开发分支 v0.3-dev。
- 根因报告 docs/root-cause-v03.md（实测中文零召回复现 + 9 项根因）。
- 计划 PLAN-v0.3.md。

### 实测根因（真实引擎）
- 查找文献/找论文/文献检索 → **0 候选**（中文整句成单 token + 无中英概念映射 + 无语义召回）。
- 搜索 PubMed → 5（含英文才命中）；英文正常。
- Benchmark Lab 安装后无数据：benchmark/results 不在 package.json files 白名单。

### 进行中
- 统一 Discovery Engine（主代理）。
- 元数据治理管线 / Benchmark 500 数据集 / Embedding 选型（子代理）。

### 下一步
1. 建中文概念词典 + 中文分词 + 统一 Discovery Engine（关键词+领域软路由+RRF 融合）。
2. 子代理：元数据管线、500 任务数据集、本地 embedding 实测。
3. 前端本地化与图谱修复。
4. 验收 Gate（12 项）。

### 阻塞
- Embedding 模型体积与内存（本机内存有限）：先测 multilingual-e5-small（小），评估后再定；不可行则降级关键词+领域，如实记录。
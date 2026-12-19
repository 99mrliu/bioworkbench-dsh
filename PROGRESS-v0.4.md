# BioWorkbench v0.4 — Scientific Validation Edition 进度日志

> 恢复入口：本文件 + benchmark/v4/environment.json + acceptance-v0.3.json（v0.3 已交付）。分支 v0.4-dev，冻结 v0.3（tag v0.3.0，commit 1753650）。

## 目标（不再做检索研发）
验证 BioWorkbench 是否提高 Agent 主动用工具概率、正确工具选择率、任务完成率、上下文效率（vs 原生 ToolUniverse Compact），并产出有来源、可追溯、可复用的结构化科研数据。**不引入大型模型，不调检索参数，允许得出"不优于原生"结论并如实报告。**

## 已冻结（Phase 1 完成）
- v0.3 轻量架构：字段加权 BM25，无 Embedding/Reranker/向量库依赖；运行时仅 @modelcontextprotocol/sdk。
- 独立实验 profile **bw-v4**，安装 v0.3.0 tgz exit 0（无模型依赖运行验证通过）。
- 环境记录 benchmark/v4/environment.json：DSH 0.3.0-rc.4、ToolUniverse v4.2.10（3179 目录/2818 可用）、Node v24、模型=桌面默认。

## 阶段计划
- Phase 2：60 个全新科研任务（6 方向，不复用调参集）→ benchmark/v4/tasks.jsonl
- Phase 3：A（原生 Compact）/B（BioWorkbench）真实 Agent 对照，逐任务 JSONL + CSV + 报告 + 可复跑脚本
- Phase 4：≥3 真实多数据库案例（TP53 档案 / EGFR 药靶 / 肺单细胞数据集）→ 结构化 JSON/CSV/MD + 证据 + 轨迹
- Phase 5：数据质量核验（Schema/完整性/去重/一致性/来源/交叉验证）
- Phase 6：工作台验收 + 参赛演示文档

## 下一步
Phase 2 任务集 → Phase 3 A/B 驱动器（复用 run-e2e-v3 地面真相方法，扩展双组 + 指标）→ 后台批跑 → 案例与数据质量 → 报告提交。

## 当前状态（2026-12-19）
**Phase 1–6 交付物全部完成：120 首轮会话、12 个重复会话、3 个案例证据包、数据质量、九视图、正式安装与参赛演示均已验收；本文件随最终本地 Git 提交归档。**

### 已交付（真实）
- v0.3 轻量架构冻结（tag v0.3.0，无模型依赖）。
- 独立实验 profile：bw-v4-native（A 组原生 ToolUniverse Compact MCP）与 bw-v4（B 组 BioWorkbench）；两组默认模型均为 `stepfun/step-5` High，配置不含在仓库中。
- **60 个全新科研任务** benchmark/v4/tasks.jsonl（6 方向各 10，含可核验锚点，不复用调参集）。
- **120/120 独立会话完成**：原始 zstd 日志逐条确认 `stepfun/step-5`、High、`turn/end=completed` 和最终回答；120 个 session 无重复。
- **原始执行指标**：A/B 主动工具调用均 60/60；专用数据库工具执行 A 59/60、B 60/60；至少一次专用工具正常返回 A 52/60（86.7%）、B 58/60（96.7%）；耗时中位数 A 28.5 秒、B 33.5 秒。该指标不等于科研回答正确率。
- **独立科研评审**：相关工具选择 A 58/60、B 60/60；最终科研任务完成两组均 56/60（93.3%）。BioWorkbench 未提高本轮回答完成率；通路组 B 为 8/10、A 为 9/10，如实保留领域差异。
- **上下文与调用**：总工具调用 A 868、B 742；输出 Token A 151035、B 100404；总 Token（含缓存口径）A 41420452、B 17526882，但输入 Token A 3233961、B 3891246（B 高 20.3%），不得只报总 Token 降幅。只统计首个 turn 并要求 completed；B 组 cacheRead 完整覆盖 45/60，完整值记 null，已知部分和单列。
- **首轮最终产物**：artifacts/v4-step5/{results.jsonl,results.csv,summary.json,REPORT.md} 与六份 review-*.json；输入/输出/缓存 Token 均从原始 assistant message usage 重算。
- **重复实验**：六领域各 1 题、两组共 12 个第二轮独立会话；11/12 保持成功。native 6/6，BioWorkbench 5/6；B 组 v4-pw-01 将 Reactome 原始 46 条误写为 54 条，记为部分正确。见 artifacts/v4-step5/retry/{results.jsonl,results.csv,summary.json,REPEAT.md}。
- **三个真实案例**：TP53 24 条记录/39 轨迹（12 成功 7 失败，partial）；EGFR 15 条/42 轨迹（8 成功 6 失败，partial）；人肺单细胞 17 条/31 轨迹（11 成功 6 失败，pass，3 个合格数据集）。每案均有 case.json、records.csv、report.md、evidence.json、execution-trace.*、quality.json。
- **数据质量**：docs/data-quality-v04.md；Schema/完整性/去重/跨库一致性/来源/第二来源/缺失与不确定性均核验，unsupported_record_ids 均为空，敏感信息扫描无未脱敏匹配。
- **参赛演示与安装**：docs/demo-v04.md；全新 bw-v4-final 安装 93 包并启动，九视图/真实 Benchmark/零溢出/零控制台错误，artifacts/v4-final/acceptance.json。
- **审计修复**：分析器与案例驱动器强制唯一 session/path、原始问题绑定、主模型 High、首个 turn 并要求 completed、Token 同源勾稽与缺失覆盖、callId 唯一配对、结构化错误 fail-closed、参数/结果/错误脱敏；新增 case-session 与分析测试；最终 `pnpm verify` 93/93 通过，lint 0 错误（2 个既有警告）。
- **复核数据与逐题报告**：artifacts/v4-step5/{verified.json,Step5-AB.csv,Step5-AB.html}；旧驱动器子目录中的 quota/relevantToolHit/taskSuccess 自动判定只供排查，不作为最终结论。
- **统计实现**：scripts/analyze-step5-v4.mjs + test/step5-analysis.test.mjs，将执行层与独立科研评审层合并，并重新汇总输入、输出、缓存 Token。
- **A 组原生接入证据**：artifacts/v4/native-access-proof.json；DeepSeek 配额耗尽前的原始失败产物保留在 artifacts/v4/。

### 模型与配额口径
- DeepSeek 主模型配额在首轮实验期间耗尽（402），后续两组统一改用 Step-5 High；不是只更换其中一组。
- 复核发现 19 个会话的内置 `web_search` 仍出现 DeepSeek 402（A 15、B 4），主模型均正常完成。该辅助工具失败单独记录，不等同整题或主模型失败。
- 不以“最终回答含一个编号”自动判定科研成功；六领域评审按 completion_criteria、实际工具结果和公开来源判断正确性、证据完整性与失败类型。

### 复跑与统计
```
node scripts/run-ab-v4.mjs native "<bw-v4-native-url-with-token>"
node scripts/run-ab-v4.mjs bioworkbench "<bw-v4-url-with-token>"
DSH_LOG="<3108-launch-log>" node scripts/run-cases-v4.mjs
node scripts/analyze-step5-v4.mjs
```
最终统计产物：artifacts/v4-step5/{results.jsonl,results.csv,summary.json,REPORT.md}。案例原始轨迹：artifacts/v4-cases/raw/。

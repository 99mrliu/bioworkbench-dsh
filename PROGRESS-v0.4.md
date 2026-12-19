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
**Phase 1 完成 + Phase 2 完成 + A 组接入验证通过；Phase 3 全量实验与 Phase 4 案例因 API 配额耗尽而 BLOCKED。**

### 已交付（真实）
- v0.3 轻量架构冻结（tag v0.3.0，无模型依赖）。
- 独立实验 profile：bw-v4-native（A 组原生 ToolUniverse Compact MCP，经 cordis.patch.yml + @deepseek-ai/dsh-mcp-client 接入）、bw-v4（B 组 BioWorkbench）。
- **60 个全新科研任务** benchmark/v4/tasks.jsonl（6 方向各 10，含可核验锚点，不复用调参集）。
- **A/B 真实 Agent 对照驱动器** scripts/run-ab-v4.mjs（多帧 zstd 会话日志地面真相，区分检索/执行/回答三层，含 402 配额识别）。
- **A 组原生接入验证通过**：配额耗尽前单任务 v4-gv-01 实测 findTools=3 次检索 + 4 个真实工具执行（HGNC/UniProt/proteins_api）+ P04637 命中。证据 artifacts/v4/native-access-proof.json。

### 阻塞（外部硬阻塞，非工程可解）
- **DeepSeek API 配额（402 Insufficient Balance）于 ~10:26 后耗尽**，之后所有真实 Agent 任务（生成/调工具）均 402 失败。两个不同 profile 均复现，确认为账户级余额不足。
- 因此 Phase 3 全量 A/B（60×2）与 Phase 4 真实案例**无法执行**。驱动器已能识别 quota-exceeded（不误记为"模型未用工具"）。

### 复跑方法（充值后）
```
node scripts/run-ab-v4.mjs native "<bw-v4-native-url-with-token>"        # A 组 60 任务
node scripts/run-ab-v4.mjs bioworkbench "<bw-v4-url-with-token>"        # B 组 60 任务
```
产物：artifacts/v4/{group}/{summary.json,results.jsonl,results.csv,*.png,*.txt}。

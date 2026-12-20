# 外部用户可用性与可复现性审计记录

审计日期：2026-12-20。对象为公开仓库 `99mrliu/bioworkbench-dsh` 的 `main`（基线 `6155698`）与推荐 Release `v0.3.0-hotfix.1`。目标是从首次接触项目的用户角度，验证能否从公开材料独立安装、配置、使用并复算公开结果。

## 1. 模拟条件与限制

审计在全新的临时克隆/下载目录中执行，不使用开发工作区、开发 profile、历史会话或既有插件安装。两条路径使用相互独立的 DSH profiles 和独立缓存：

| 组件 | 实际版本 |
|---|---|
| macOS | 15.7.4 arm64 |
| DeepSeek Harness | 0.3.0-rc.4（已安装桌面应用） |
| Node.js / pnpm | v24.6.0 / 10.33.0 |
| uv / uvx | 0.6.7 |
| ToolUniverse 后端 | 4.2.10，Compact 5 入口 |
| Chrome | 本机已安装，仅自动化 UI 验证需要 |

**借用的外部条件（不随仓库分发）：**

- 模型测试借用了本机 DSH 凭据库中已有的 Step-5 访问权，并通过只写 `apiKeyEnv: STEPFUN_API_KEY` 的新 profile patch 验证；审计未读取或复制任何密钥值。外部用户必须自行提供可用模型凭据，否则安装、搜索和后端连接可以完成，但无法进行 Agent 对话或 EXP-01 重跑。
- DSH 桌面应用本身已安装。DSH 0.3.0-rc.4 的工作区列表和凭据库属于宿主全局状态，因此截图侧栏可能显示本机已有工作区条目；审计没有打开或复用任何旧会话，所有验证均在新建 profile 的新会话中完成。真正的干净机器不会带有这些旧工作区。
- 首次 `uvx tooluniverse` 初始化在默认 PyPI 索引下十分钟未完成；改用公开 Aliyun PyPI 镜像与独立 `UV_CACHE_DIR` 后成功安装 100 个包。该镜像只用于本次获取公开依赖，不是项目依赖或凭据。
- 模型调用会消耗真实额度，并受服务配额、网络、采样和数据库实时状态影响。

## 2. 路径 A：普通科研用户（仅 Release）

- 下载 `bioworkbench-dsh-0.3.0.tgz`，SHA256 与文档一致：`a14c47d9873b31642227478019edf264d970b485f23cd09cb376d5a4b2c8f1ee`。
- 从 web 默认模板新建独立 profile 并安装 Release，不克隆、不编译源码；插件包装入成功。
- 按 patch 配置 `stepfun/step-5`、`reasoningEffort: high`；在新会话发送测试消息收到 `MODEL_CONFIG_OK`，UI 显示 step-5 High，原始会话日志确认 provider/model/reasoningEffort。
- 在 BioWorkbench 后端设置以隔离 uv 缓存连接 `uvx tooluniverse`，显示 `ToolUniverse SMCP Server 4.2.10` 与五个 Compact 入口。
- 自动浏览器页面验证打开全部九个视图，宽屏/窄屏与深浅色无横向溢出，主流程无控制台/页面异常（仅测试主动注入的一个 500 响应产生预期控制台错误）；实验台真实执行 PubMed 查询成功（`success`、`924 ms`、ToolUniverse 4.2.10），并记录到研究任务。

### 界面交互实测

- Dashboard 输入问题触发本地发现，返回 10 个可解释候选，点击“加入会话”后提示已加载。弱词面查询 `Find literature for EGFR in lung cancer` 的首条出现了词面相近的 eGFR 计算器；这是纯 BM25 的已知局限，已在用户指南建议加入数据库/任务词，未修改核心检索算法。
- 研究工作室创建任务、把实验台真实执行加入任务、插入回答草稿均成功。
- 代表性科研案例结果（首轮完成，`stepfun/step-5` High，必须发生主动发现、动态加载和至少一次真实科研调用）：

- `tp53-dossier`：状态 `ok`，127 秒，10 次科研调用全部成功，覆盖 HGNC、UniProt、InterPro、Ensembl、PDBe、Reactome、EuropePMC、PubMed 的 10 个不同工具，总计 886,020 Token。
- `egfr-nsclc-evidence`：状态 `ok`，132 秒，11 次科研调用全部成功，覆盖 11 个不同工具（HGNC、WikiPathways、PubMed、ChEMBL、Open Targets 等），总计 409,310 Token。
- `human-lung-single-cell-survey`：状态 `ok`，198 秒，13 次科研调用中 12 次判定成功；`PubMed_convert_article_ids` 返回两条查询里一条未在 PMC 找到，该部分结果如实保留并在回答中说明；覆盖 CxG、GEO、SCXA、SCP、HCA、PubMed、EuropePMC 等 11 个不同工具，总计 888,951 Token。

内部自动化驱动曾并发运行两个案例时出现一次输入框等待超时；按单例顺序重跑后成功。这是审计驱动的并发时序问题，不属于手工用户操作或插件界面阻塞。

## 3. 路径 B：开发者（全新克隆、安装、构建、打包）

- 从 GitHub 公开仓库重新克隆，使用独立 pnpm store 实际下载依赖并完成 `pnpm install --frozen-lockfile`、`pnpm build`、`pnpm verify`、`pnpm pack`。
- 基线提交下原有测试 93 项：92 通过、1 项因未构建可选语义索引而按预期跳过。
- 打包产物安装到第二个独立新 profile；模型配置、后端连接、九视图与页面验证通过。
- Developer-path 代表性案例：`tp53-dossier` 状态 `ok`，耗时 154 秒，12 次科研工具调用全部成功，覆盖 7 类数据库来源的 9 个不同工具（HGNC、Ensembl、UniProt、InterPro、Reactome、RCSB PDB、PubMed），实际发现和动态加载均发生。

## 4. 公开指标与记录复算

以下操作均不需要模型凭据，并在全新克隆/临时副本上实际执行：

- `node scripts/audit-lightweight.mjs`：复算发布调用对应的纯 BM25，frozen `Recall@10=0.583`、`MRR=0.623`、`nDCG=0.523`，与历史原生 A 对照 `0.483/0.530/0.445` 一致。
- `node scripts/audit-configs.mjs`：C 纯 BM25 `0.583`、+领域 `0.528`、+重排 `0.552`、+领域+重排 `0.511`。轻量复算脚本原先调用 `discover` 时未显式关闭领域通道和重排，因而得到的是 `0.511` 而不是发布调用对应的纯 BM25；已改为与发布调用一致的参数。
- `BENCH_OUT_DIR=/tmp/bw-bench-bc node benchmark/run-v3.mjs --no-backend --only-frozen`：缺少可选语义索引时只运行并写出 B-v0.2 `0.431` 与 C-metadata-bm25 `0.583`，明确跳过 A/D/E/F/G，不再把降级结果冒充完整模式。
- 在临时副本运行 `python3 review.py`：由 60 条冻结记录直接重算 EXP-01 指标——主动发现 A `21/24 (87.5%)` → B `24/24 (100%)`，平均总 Token `411,096.3` → `299,694.2`，任务完成 A/B 均为 `24/24`，负例误触发均为 `0/6`。

未在本轮执行完整的 60 次新 EXP-01 模型对照，也未下载未分发的可选 e5-small 语义索引模型；这两项分别需要大量模型额度和开发模型下载。教程只把可直接复算的公开记录与条件性重跑分开说明，不承诺新运行得到相同 Token、耗时或成功率。

## 5. 本轮发现并修复的问题

1. 公开 README 缺少面向首次用户的操作教程；新增六份文档并从双语 README 链接。
2. Benchmark/检查脚本中残留 `<DSH_HOME>` 字面路径；改为公开 `@modelcontextprotocol/sdk` 导入。
3. EXP-01 脚本写死开发者绝对目录、profile 名、端口和 Chrome 路径；改为环境变量覆盖，递归定位会话日志，兼容外部新 profile。
4. EXP-01 `reproduce.sh` 最初未向子进程导出 `PORT_B`、`RUN_DIR`；已修复并加回归测试。
5. `benchmark/run-v3.mjs` 固定覆盖仓库内结果目录，且缺少语义索引时会跑出误导性的 D/E/F/G 行；现支持 `BENCH_OUT_DIR` 并明确跳过缺少的语义模式。
6. `scripts/run-cases-v4.mjs` 引用脱敏占位工作目录；现要求显式 `DSH_URL`/`DSH_LOG`。
7. 轻量复算脚本默认参数与发布调用不一致，导致公开指标复算为旧默认值 `0.511` 而非文档值 `0.583`；已按发布调用显式启用纯 BM25，并同步修正派生 artifact。
8. 弱提示词下的词面检索局限在用户指南中说明；本地搜索不保证模糊查询首条最佳，建议带数据库/任务词。
9. uv 默认索引过慢的实际阻塞在故障排查中补充可信镜像与隔离缓存做法；模型界面配置与审计实测过的 patch 路径明确区分。
10. 双语 README 顶部与安装段落仍链接已被标记 superseded 的 `v0.3.0` 发布页；已改为推荐 Release `v0.3.0-hotfix.1`。

## 6. 可复现性边界

功能复现要求同一 Release、同类 DSH/ToolUniverse 环境和可用模型/后端服务。科研结果还依赖公开数据库当前内容；实验复跑还要同一模型、协议、评审规则和足够预算。公开记录可以离线复算派生指标，但完整原始响应已脱敏为哈希，需要原文时只能按同一参数重新查询公开数据库。任何新运行都应视为新实验，不应覆盖冻结归档或套用历史判定。

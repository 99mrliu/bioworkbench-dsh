# 复现实验与科研案例

先区分三个层次：

| 层次 | 含义 | 外部用户能否做到 |
|---|---|---|
| 功能复现 | 安装同一 Release，使用同样发现、动态加载和真实执行机制 | 可以，只需公开仓库/Release 和后端 |
| 科研结果复现 | 用相同公开查询获得相同或合理一致的数据库记录 | 通常可以；数据库更新、限流、网络会造成差异 |
| 实验复现 | 用相同模型、任务、参数与评价规则重跑并得到可比较统计 | 有条件可以；需要模型访问、成本与人工/规则评审，不保证数值完全相同 |

仓库**不包含**模型权重、Step-5 API Key、原始 DSH 会话、个人 profile 或缓存。公开历史移除了长原始第三方响应，但保留任务、协议、最终回答、调用元数据、评价、派生结果和哈希。

本轮从公开 Release 与全新克隆复核安装、交互和指标的实际条件、结果与修复项见 [外部用户审计记录](external-user-audit.md)。

## 1. 功能与公开科研案例复现

使用 [quickstart.md](quickstart.md) 的 Release 安装流程，连接 ToolUniverse，然后输入 [examples.md](examples.md) 中的自然语言问题。

例如 TP53 档案应实际调用 HGNC/UniProt/PDB 等工具并返回可追溯标识。历史证据位于：

- `artifacts/v4-cases/{tp53-dossier,egfr-nsclc-evidence,human-lung-single-cell-survey}/`
- `artifacts/v4-step5/results.csv`
- `experiments/exp-01-agent-tool-activation/`

公开案例的原始响应正文被哈希替换，因此可以核对查询参数、调用序列、派生记录和回答；若需核对完整原文，请按同一参数重新查询公开数据库。评价结论中的 `partial`/`pass` 不自动适用于新查询。

## 2. 直接复算公开静态检索指标

这部分不需要模型凭据。需要开发者环境：

```bash
git clone https://github.com/99mrliu/bioworkbench-dsh.git
cd bioworkbench-dsh
pnpm install --frozen-lockfile
pnpm build
```

### 2.1 纯轻量配置（0.583）

```bash
node scripts/audit-lightweight.mjs
```

期望 frozen 结果：

```text
纯轻量 : R10=0.583 MRR=0.623 nDCG=0.523 P50≈10ms
原生 A : R10=0.483 MRR=0.530 nDCG=0.445 P50≈4ms
```

该脚本实时重算轻量方案，并读取 `benchmark/results/v3-summary.json` 的历史原生 A 行作同口径对照；它**不重新调用原生 MCP**。frozen 集在本轮开发中曾用于调参，不是完全独立测试集。

复核四种纯轻量排序配置：

```bash
node scripts/audit-configs.mjs
```

期望 Recall@10 分别为 C 纯 BM25 `0.583`、BM25+领域 `0.528`、BM25+重排 `0.552`、BM25+领域+重排 `0.511`。这解释了为什么发布默认采用纯 BM25 排序。

### 2.2 重新运行 150 个 frozen 任务的确定性模式

```bash
BENCH_OUT_DIR=/tmp/bw-bench-bc node benchmark/run-v3.mjs --no-backend --only-frozen
cat /tmp/bw-bench-bc/v3-summary.json
```

没有可选语义索引时，脚本只运行 `B-v0.2` 与 `C-metadata-bm25`，并明确跳过 A/D/E/F/G，不会把无语义模式冒充混合/领域结果。期望 frozen Recall@10：

```text
B-v0.2            0.431
C-metadata-bm25   0.583
```

`BENCH_OUT_DIR` 防止覆盖仓库中的冻结结果。若不设置，它会写入 `benchmark/results/`。

有本地 ToolUniverse 后端时去掉 `--no-backend`，会额外运行 A-native-find_tools（真实 `uvx tooluniverse`）；期望 A frozen Recall@10 `0.483`。后端首次下载和网络会影响该实时行。

### 2.3 完整七模式

D/E/F/G 依赖可选 e5-small 语义索引，该大文件/模型不随公开仓库或 Release 分发。愿意下载开发模型时可在开发者环境执行 `node scripts/embedding-build.mjs` 构建 ignored 的 `data/embeddings/index.*`，再运行完整 500 任务和 MCP 原生模式。该可选模型实验没有在本次全新外部用户审计中下载验证；不应把它当作普通安装要求。

## 3. 直接复算已发布 EXP-01 指标

此步骤无需模型凭据，也不会调用模型。为避免覆盖仓库文件，先复制到临时目录：

```bash
export EXP01_REVIEW="$(mktemp -d)"
cp -R experiments/exp-01-agent-tool-activation/. "$EXP01_REVIEW/"
cd "$EXP01_REVIEW"
python3 review.py
```

期望生成 60 条记录（A/B 各 30）并得到：

```text
主动发现率：A 21/24 = 87.5%，B 24/24 = 100%
平均加载去重工具：B 3.7（最大同时 9）
平均总 Token：A 411,096.3，B 299,694.2
科研任务完成：A 24/24，B 24/24
负例误触发：A 0/6，B 0/6
```

`review.py` 从公开的派生 traces/results 与 `judgments.json` 重算，不依赖私人目录。公开轨迹的原始响应已脱敏；脚本通过冻结的 `anchor_sequences`、执行标签和 `originalTraceSHA256` 保持历史可审计性。它只重算**已评审的冻结数据**，不能自动替新回答打分。

## 4. 重跑新的 EXP-01 Agent 对照

### 4.1 必要条件

- 与历史可比的模型：`stepfun/step-5`，`reasoningEffort=high`。仓库不提供该模型 API Key，也不保证第三方网关可访问；需要自行获得服务并配置模型。
- 两个全新 DSH profiles：A 原生 ToolUniverse Compact，B BioWorkbench；两者使用同一模型。
- 上游 ToolUniverse 源码克隆包含 `plugin/skills`，固定修订 `285ae4debd6d1a51f575049aaea95685684dd731`：

```bash
git clone https://github.com/mims-harvard/ToolUniverse.git "$HOME/ToolUniverse"
git -C "$HOME/ToolUniverse" checkout 285ae4debd6d1a51f575049aaea95685684dd731
export TU="$HOME/ToolUniverse"
```

- Chrome、Node.js 20+、项目根目录已执行 `pnpm install --frozen-lockfile`，后端已用相同 uv 缓存完成首次初始化。
- 设置 `STEPFUN_API_KEY` 或 DSH 凭据库中同名凭据；不要把密钥粘贴进脚本。

### 4.2 准备 profile A（原生 Compact）

```bash
export DSH="/path/to/dsh"
export PROFILE_A=exp01-native
"$DSH" --profile "$PROFILE_A" --from-default-profile web --dump-config >/dev/null
```

在 `$DSH_HOME/profiles/$PROFILE_A/cordis.patch.yml` 写入以下完整内容（这是新 profile；若已有内容请只合并对应条目）：

```yaml
- insert:
    - id: mcp-tooluniverse
      name: '@deepseek-ai/dsh-mcp-client'
      config:
        serverName: tooluniverse
        transport: stdio
        command: uvx
        args: ['tooluniverse']
        env:
          PYTHONIOENCODING: utf-8
        toolLoading: eager
        failOnStartupError: false
- id: agent-default-model
  name: "@deepseek-ai/dsh-agent-default-model"
  config:
    provider: stepfun
    model: step-5
    reasoningEffort: high
- id: llm-pi-ai
  name: "@deepseek-ai/dsh-llm-pi-ai"
  config:
    providers:
      stepfun:
        displayName: step-5
        apiKeyEnv: STEPFUN_API_KEY
        api: openai-completions
        baseURL: https://your-provider.example/v1
        models:
          - id: step-5
            name: step-5
            input: [text, image]
            reasoningEfforts:
              off: null
              low: low
              medium: medium
              high: high
```

A 的初始工具应包含 5 个 `mcp__tooluniverse__*` 入口；`start-a.sh` 会加载 `$TU/plugin/skills` 的官方技能。`uvx` 必须在 PATH 或用本机路径替换 `command`。

### 4.3 准备 profile B（BioWorkbench）

```bash
export PROFILE_B=exp01-bioworkbench
"$DSH" --profile "$PROFILE_B" --from-default-profile web --dump-config >/dev/null
"$DSH" plugin --profile "$PROFILE_B" add /path/to/bioworkbench-dsh-0.3.0.tgz
```

在 B 的 `cordis.patch.yml` 加入 [configuration.md](configuration.md) 中相同的 `agent-default-model` 与 `llm-pi-ai` 两段（不要加 `mcp-tooluniverse`）。首次启动 B 后在 BioWorkbench **后端设置** 测试连接，确认 `uvx tooluniverse` 已连接。

### 4.4 执行

```bash
cd /path/to/bioworkbench-dsh/experiments/exp-01-agent-tool-activation
export DSH="/path/to/dsh"
export TU="$HOME/ToolUniverse"
export PROFILE_A=exp01-native
export PROFILE_B=exp01-bioworkbench
export PORT_A=3107 PORT_B=3108
export CHROME_PATH="/path/to/chrome"
export SESSION_ROOT="$HOME/.dsh/sessions"
./reproduce.sh
```

脚本先跑白蛋白 smoke，再跑 30 对科研正题和 6 个负题。它使用临时 `RUN_DIR`，不会覆盖归档结果；结束时打印临时目录。`logs.mjs`/`run.mjs` 会递归搜索 `SESSION_ROOT`，不要求开发者机器上的固定工作区目录。

新运行会产生真实模型费用并受配额/网络影响。历史实验为单次运行、无盲法独立双评，不能保证精确复现 Token、耗时或成功率。B 的工具调用成功比例历史上低于 A，但任务完成率相同，不能只展示有利指标。

### 4.5 评审新结果

`review.py` 只在 `$EXP01_REVIEW` 副本上重算冻结评审。新跑出的回答必须按 [protocol.md](../experiments/exp-01-agent-tool-activation/protocol.md) 重新独立评审，使用新的 `judgments`/`reviewed` 记录，不能把历史 verdict 直接套到新回答，也不能只看字符串命中就判正确。

## 5. 影响复现差异的因素

- 模型采样随机性、模型版本/别名变化、配额与超时；
- ToolUniverse 包版本、Python 依赖解析、首次下载网络；
- 公开数据库更新、限流、SSL/连接、返回顺序和日志截断；
- 缓存和 `totalTokens` 口径；总 Token 包含缓存读取，不等同费用；
- 3,179 目录对齐可用字段不是逐轮实时可用性；
- frozen 检索集曾用于调参；EXP-01 样本小且非盲法独立双评。

指标可比较的前提是固定任务、模型、工具契约、评审规则和失败处理方式。结果不一致时先按上述因素记录，不要修改任务标签或删除失败样本。

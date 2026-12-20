# 模型、ToolUniverse 后端与插件配置

BioWorkbench 本身不保存模型 API Key，也不把任何密钥打进插件包。模型由 DeepSeek Harness 提供，科研数据库由 ToolUniverse 后端执行；两者是独立连接。

## 1. DeepSeek Harness profile

每个实验/日常用途建议使用独立 profile：

```bash
export DSH="${DSH:-dsh}"
"$DSH" --profile bw-demo --from-default-profile web --dump-config >/dev/null
```

Profile 位于 `$DSH_HOME/profiles/bw-demo/`（未设置 `DSH_HOME` 时通常是 `~/.dsh/profiles/bw-demo/`）。它包含 `cordis.yml`、`cordis.patch.yml`、`package.json` 和独立依赖。不要在不同项目间直接复制包含密钥的文件。

## 2. 配置模型

### 方式一：DSH 界面（界面随 DSH 版本变化）

打开 DSH 设置/模型页面：

- 使用已登录的 DeepSeek 账号；或
- 添加组织提供的 OpenAI-compatible provider；或
- 选择已在桌面客户端可用的其他模型。

新 profile 默认使用 web 模板，并不自动继承桌面 profile 的所有自定义 provider。如果模型菜单只看到 DeepSeek，而你需要自定义 provider，请按方式二配置该 profile。本次外部审计实际验证的是方式二的 patch 配置；方式一的具体入口和字段取决于 DSH 版本与账号类型。

模型只负责推理和选择工具，不执行业务数据库查询。使用不同模型可以完成科研任务，但工具选择行为、Token 和成功率可能不同。

### 方式二：profile patch（本次审计验证的 Step-5 High 配置形状）

先把 API Key 配到 DSH 凭据系统，或仅在启动 DSH 的当前 shell 中设置环境变量；不要把 key 写入 YAML 文件。例如：

```bash
# 只写入当前进程环境；不要把真实 key 粘贴到命令历史、脚本或 Git
export STEPFUN_API_KEY="<your-key>"
```

在全新 profile 的 `cordis.patch.yml` 中使用以下配置（如果文件不是初始空数组 `[]`，先备份并只合并/追加对应项，不要覆盖已有插件）：

```yaml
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
            input:
              - text
              - image
            reasoningEfforts:
              off: null
              low: low
              medium: medium
              high: high
```

`apiKeyEnv: STEPFUN_API_KEY` 表示从 DSH 凭据/环境中读取同名密钥。**仓库和发布包不提供 STEPFUN_API_KEY、网关账号或模型权重。** 上面的 `baseURL` 是占位示例；EXP-01 实际使用组织提供的一个 OpenAI-compatible 网关，该地址和访问权不随项目分发，请向你的服务提供方获取。EXP-01 的精确复跑需要相同的 Step-5 High 模型；普通演示可使用 DeepSeek 或其他可用模型。

重启 profile 后检查模型选择器/对话输入栏是否显示目标模型和 High。不要通过复制他人的 `.credentials.yaml` 配置模型。

## 3. ToolUniverse 后端

### 默认本地 stdio 连接

BioWorkbench 默认配置：

```text
command: uvx
args: tooluniverse
transport: stdio
```

在 BioWorkbench 的 **后端设置** 中：

1. 保持命令 `uvx`、参数 `tooluniverse`（每行/单条参数）。
2. 点击 **测试连接** 或页面右上角刷新。
3. 成功时显示后端版本；正式实验环境为 ToolUniverse `4.2.10`，Compact 入口暴露 5 个工具。
4. 可选开启 `autoConnect`。

如果桌面应用从图标启动、找不到 `uvx`，在终端执行 `command -v uvx` 得到本机可执行路径，并在“后端设置”的命令栏填入该路径。不要把个人绝对路径提交到项目文件。

### 首次初始化

在启动 DSH 的 shell 中：

```bash
export UV_CACHE_DIR="${UV_CACHE_DIR:-$HOME/.cache/bioworkbench-uv}"
```

首次 `uvx tooluniverse` 会下载 Python 包及依赖，可能耗时数分钟到数十分钟。之后复用缓存启动会快很多。后端连接与模型连接分开：模型可用但后端未连接时，本地搜索仍工作，但真实工具执行会失败/等待连接。

## 4. BioWorkbench 设置

后端设置中可调：

| 设置 | 默认值 | 作用 |
|---|---:|---|
| `candidateLimit` | 10 | 每次发现返回候选数 |
| `loadBudget` | 40 | 当前会话最多加载工具数 |
| Schema Token budget | 30,000 | 当前会话已加载 Schema 的预算 |
| `autoConnect` | false | 是否在操作时尝试连接后端 |
| logging | true | 记录真实活动 |

建议使用默认值。扩大预算会增加上下文和模型选择难度，不代表结果质量自动提高。

## 5. API Key 策略

- 目录有 3,179 个工具；当前元数据中 2,818 个标为目录对齐可用。多数常用公开工具无需额外 Key，例如 HGNC、UniProt、PubMed、NCBI Gene、ChEMBL、Reactome、RCSB PDB、STRING、InterPro。
- 约 213 个不可用/需凭据条目带 `gated` 标记，例如需要 `BIOGRID_ACCESS_KEY`、`OMIM_API_KEY`、`DISGENET_API_KEY`、`BOLTZ_API_KEY`、`NVIDIA_API_KEY` 的工具。可用性以实际后端和 provider 为准。
- 第三方工具凭据应配置在启动后端的环境或组织凭据系统中，由具体工具读取；不要在 BioWorkbench 输入框、Issue 或 Git 中保存。
- 某个工具要求凭据不代表其他工具也不可用。失败信息应被保留，不能把缺失凭据包装成成功回答。

## 6. 可选语义检索（默认关闭）

默认发布不下载 Embedding/Reranker。只有在显式设置 `BIOWB_SEMANTIC=1`、安装开发依赖并构建 `data/embeddings/index.*` 后，可选向量通道才开启。普通用户无需配置；没有索引时插件自动使用确定性 BM25。

## 7. 卸载与清理

```bash
"$DSH" plugin --profile bw-demo remove bioworkbench-dsh
```

插件卸载不会删除共享 uv 模型/包缓存。独立测试 profile 可在确认没有其他任务后按 profile 管理流程处理。不要删除不认识的共享缓存目录。

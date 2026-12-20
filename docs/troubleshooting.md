# 常见错误与排查

## 后端显示“后端未连接”

含义：本地 ToolUniverse 执行服务尚未连接。Agent 在线、目录搜索和本地索引是独立状态。

检查：

1. `uvx --version` 是否成功；没有 uv 时先安装。
2. 在启动 DSH 的同一 shell 中运行 `UV_CACHE_DIR=/tmp/test-uv-cache uvx tooluniverse --help` 可验证下载与入口。
3. BioWorkbench → 后端设置，命令 `uvx`、参数 `tooluniverse`。
4. 如果从桌面图标启动、GUI PATH 找不到 uvx，在终端运行 `command -v uvx`，把该本机路径填入后端命令栏（不要提交到仓库）。
5. 首次下载可能持续数分钟至数十分钟，保持进程和网络稳定，然后重新测试连接。

“Agent 在线”只表示 DSH 推理会话可用；后端未连接时仍能搜索本地目录，但真实数据库调用不会成功。

## 新 profile 中看不到我的 Step-5/自定义模型

每个 profile 有自己的 `cordis.patch.yml`。从 web 模板新建 profile 不会自动继承 desktop profile 的全部自定义 provider。按 [configuration.md](configuration.md) 在目标 profile 加入 `agent-default-model` 和 `llm-pi-ai` 配置，或通过 DSH 模型设置添加 provider。密钥从 `STEPFUN_API_KEY`/DSH 凭据库读取，不要写在 `baseURL`。

## 模型调用 401/402/403

- 401/403：检查 provider 配置、`apiKeyEnv` 名称与凭据是否对应、baseURL 是否正确。
- 402 / Insufficient Balance：模型账户/网关配额不足，不是插件检索或 ToolUniverse 的问题。历史 v0.4 首轮就因官方 DeepSeek 402 改用 Step-5；部分 `web_search` 遇到 402 被单独记录，主模型会话仍可能完成。

不要为排查问题把真实 Key 发到 Issue 或聊天。先重试模型设置页的小请求，再排查工具。

## “后端未连接”修复后，工具仍报 API Key/凭据缺失

某些工具自身需要额外凭据，例如 BioGRID、OMIM、DrugBank、BOLTZ 等。查看候选的 `gated`/`required_api_keys`。把密钥配置到后端环境；这属于单个工具的门控，不是所有工具不可用。答案应如实说明缺少凭据。

## 后端下载失败、SSL、连接超时或限流

公开数据库和 uv 下载都受网络影响。记录完整错误文本，区分：

- 网络/TLS/连接失败；
- HTTP 429 限流；
- 空结果；
- 记录未命中；
- 参数或标识错误；
- 工具内部后端错误。

对同一请求可检查网络后重试，但不要在实验中只保留成功重跑、删除失败。更换模型或改变任务后应视为新实验，不能混入原对照统计。

首次 `uvx tooluniverse` 初始化需要下载较多 Python 包。默认索引很慢时，可在启动 DSH 前使用你信任的 PyPI 镜像和独立缓存，例如：

```bash
export UV_CACHE_DIR="$HOME/.cache/bioworkbench-uv"
export UV_INDEX_URL="https://mirrors.aliyun.com/pypi/simple"
"$DSH" --profile "$PROFILE" --host 127.0.0.1 --port 3099 --no-open
```

本次外部用户审计实测公开 Aliyun 镜像可在默认索引十分钟未完成下载时完成首次初始化；请按所在网络选择可信索引源，不要把私有凭据写进 `UV_INDEX_URL`。

## 工作台找不到可用工具/搜索返回 0

先确认查询适合生物医学领域，尝试更具体的英文或中文实体名和数据库名，例如 `PubMed CRISPR cancer`、`UniProt TP53`。无关日常问题不应强行推荐科研工具。检查目录统计是否显示 3,179；如果为 0，插件包或 profile 安装不完整。

中文输入与英文 Agent 查询用途不同：UI 支持中文展示与搜索；Agent 会把需求归一化为英文查询。中文字段不进 Agent 上下文。

## 工具加载失败/预算到达

默认每个会话最多 40 个工具、30,000 Schema Token。先卸载不需要的工具，或缩小任务分步加载。提高预算会增加上下文负担，不建议盲目调到很大。会话隔离生效时，新会话已加载数为 0 是正常现象。

## `Port busy` / 无法启动实验

`reproduce.sh` 默认使用 3107/3108。先检查占用：

```bash
lsof -nP -iTCP:3107 -sTCP:LISTEN
lsof -nP -iTCP:3108 -sTCP:LISTEN
```

不要把无关项目进程直接杀掉。可以为 EXP-01 设置其它端口：

```bash
export PORT_A=3207 PORT_B=3208
```

DSH profile、脚本和 `connect.mjs` 都接受端口环境变量。

## macOS/Linux 找不到 Chrome

EXP-01 自动化脚本默认使用 macOS 标准 Chrome 路径。其他系统安装 Chrome/Chromium 后设置：

```bash
export CHROME_PATH="/path/to/chrome-or-chromium"
```

普通使用 BioWorkbench 不需要 Puppeteer 或该变量。

## EXP-01 脚本报告 profile/目录不存在

检查变量是否显式设置：

```bash
export DSH="/path/to/dsh"
export TU="/path/to/ToolUniverse"
export PROFILE_A=exp01-native
export PROFILE_B=exp01-bioworkbench
export SESSION_ROOT="$HOME/.dsh/sessions"
```

脚本不再默认读取开发者的固定项目目录或固定 `bw-v4` profile。Profile A 必须按 [reproduce-experiments.md](reproduce-experiments.md) 配置原生 ToolUniverse MCP；Profile B 必须安装插件并连接后端。`TU` 需包含固定修订的 `plugin/skills`。

## EXP-01 的 `review.py` 为什么只得到历史结果？

它重算仓库冻结的脱敏评审记录，并验证 `reviewed.json` 与 `originalTraceSHA256` 血缘。新实验的新 session/answer 不在冻结 `reviewed.json` 中，不能直接套用旧评审；必须重新独立评审。

## 静态复算显示 semantic index unavailable / 跳过 D/E/F/G

这是预期行为。公开 Release 不包含大型可选向量索引/模型，脚本只跑 B/C（有后端时加 A），不会把降级结果标成混合模式。完整七模式需开发者环境另行构建可选索引，见 [reproduce-experiments.md](reproduce-experiments.md)。

## 安装失败或版本不一致

确认使用推荐 Release `bioworkbench-dsh-0.3.0.tgz` 并校验 SHA256；确认 DSH 为 `0.3.0-rc.x`。查看：

```bash
"$DSH" --version
"$DSH" plugin --profile bw-demo list
```

如果 DSH 版本不兼容，优先使用 `0.3.0-rc.4`。不要用旧桌面 profile 的本地链接覆盖 Release 制品来“修复”安装。

## 公开仓库里为什么看不到某些原始响应？

长第三方数据库响应因再分发与隐私/许可边界被替换为存储片段 SHA256；Task、参数、调用序列、最终回答、评审和派生事实保留。要复现事实请重新查询公开数据库。详见 [release-security.md](release-security.md)。

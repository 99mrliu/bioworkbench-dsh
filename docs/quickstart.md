# 从零快速开始

本教程面向第一次接触 BioWorkbench 的科研用户。目标是只用 GitHub 上的正式 Release 包，在独立 profile 中完成安装、连接 ToolUniverse、打开工作台并执行第一次真实科研查询。无需克隆或编译源码。

## 1. 准备软件

| 软件 | 要求 | 检查命令 |
|---|---|---|
| DeepSeek Harness | `0.3.0-rc.x`；推荐桌面版 0.3.0-rc.4 | `dsh --version` |
| Node.js | ≥20 | `node --version` |
| pnpm | 用于 DSH 插件安装 | `pnpm --version` |
| uv / uvx | 运行 ToolUniverse 后端 | `uv --version && uvx --version` |
| 浏览器 | 打开 DSH Web 工作台 | Chrome / Edge / Safari |
| Python 3 | 仅复算 EXP-01 时需要，普通使用可不装 | `python3 --version` |

安装工具示例：

```bash
# macOS：安装 uv；其他系统见 https://docs.astral.sh/uv/
brew install uv
corepack enable
```

DeepSeek Harness 可按官方说明安装：<https://github.com/deepseek-ai/deepseek-harness>。例如上游支持的 npm 预览方式为 `npx @deepseek-ai/dsh web`。BioWorkbench 已在桌面版 `0.3.0-rc.4` 上完整验证；npm/其他版本可能需要调整 UI 控件定位。

为后续命令统一 `DSH` 可执行文件。如果 `dsh` 已在 PATH 中：

```bash
export DSH="$(command -v dsh)"
```

macOS 桌面版默认路径：

```bash
export DSH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh"
```

不要在 profile 路径中使用别人的用户名或开发者机器目录。

## 2. 下载并校验 Release

推荐 Release：<https://github.com/99mrliu/bioworkbench-dsh/releases/tag/v0.3.0-hotfix.1>

可以浏览器下载 `bioworkbench-dsh-0.3.0.tgz`，或使用 GitHub CLI：

```bash
mkdir -p ~/Downloads/bioworkbench
gh release download v0.3.0-hotfix.1 \
  --repo 99mrliu/bioworkbench-dsh \
  --pattern "bioworkbench-dsh-0.3.0.tgz" \
  --dir ~/Downloads/bioworkbench
cd ~/Downloads/bioworkbench
shasum -a 256 bioworkbench-dsh-0.3.0.tgz
```

期望 SHA256：

```text
a14c47d9873b31642227478019edf264d970b485f23cd09cb376d5a4b2c8f1ee
```

## 3. 创建独立 profile 并安装插件

```bash
export PROFILE=bw-demo
"$DSH" --profile "$PROFILE" --from-default-profile web --dump-config >/dev/null
"$DSH" plugin --profile "$PROFILE" add ./bioworkbench-dsh-0.3.0.tgz
```

期望输出包含 `+ bioworkbench-dsh 0.3.0`。不要把实验插件安装到重要日常 profile，除非你确定需要。

## 4. 配置模型

至少需要一个可用于 Agent 的模型。可以在 DSH 界面配置内置账号/兼容 provider，也可以按 [configuration.md](configuration.md) 修改 profile 的 `cordis.patch.yml`。

普通使用不要求 Step-5。只有需要精确复跑 EXP-01 时才使用 `stepfun/step-5` High；仓库不包含模型凭据，也不保证第三方网关可用。

不要把 API Key 写进仓库、聊天消息、README 或 profile 的 `baseURL`。密钥只放在 DSH 凭据库或启动 DSH 时的环境变量中。

## 5. 启动并连接 ToolUniverse

```bash
"$DSH" --profile "$PROFILE" --host 127.0.0.1 --port 3099 --no-open
```

首次启动 ToolUniverse 会下载较大的 Python 依赖，耗时取决于网络。若希望隔离缓存：

```bash
export UV_CACHE_DIR="$HOME/.cache/bioworkbench-uv"
"$DSH" --profile "$PROFILE" --host 127.0.0.1 --port 3099 --no-open
```

打开终端输出的带 token URL（不要把 URL 发给别人）。在 DSH 中：

1. 打开右侧边栏的 **BioWorkbench**。
2. 点击 **完整工作台**。
3. 进入 **后端设置**。
4. 确认命令为 `uvx`，参数为 `tooluniverse`。
5. 点击 **测试连接**，等待后端版本出现。不要看到“后端未连接”就以为模型离线：Agent 在线和后端连接是两个独立状态。

首次下载期间保持页面打开。下载完成后若仍失败，查看 [troubleshooting.md](troubleshooting.md)。

## 6. 打开工作台

工作台包含九个视图：科研工作台、能力生态、能力图谱、会话工具箱、工具实验台、研究工作室、证据与活动、Benchmark Lab、后端设置。入口见 [user-guide.md](user-guide.md)。

![工作台](../artifacts/screenshots/verify/verify-dashboard.png)

## 7. 第一次真实科研调用

在 DSH 对话中直接输入自然语言，不要写插件内部工具名：

> 查询人类 TP53 基因的官方符号、染色体位置、UniProt accession，并给出一个已知 PDB 结构编号和来源。

正常流程应观察到：

1. Agent 调用 `bioworkbench_find_tools` 或等价入口发现候选；
2. 调用 `bioworkbench_load_tools` 动态加载少量工具；
3. 经 ToolUniverse 调用 HGNC、UniProt、PDB 等真实工具；
4. 回答包含 `TP53`、`HGNC:11998`、`P04637`、`3D06` 等可核验标识和来源。

数据库连接/查询失败必须如实显示，不能由模型凭记忆补成“成功”。

## 8. 下一步

- [配置模型与后端](configuration.md)
- [使用九视图工作台](user-guide.md)
- [真实案例与示例问题](examples.md)
- [复现实验](reproduce-experiments.md)
- [故障排查](troubleshooting.md)

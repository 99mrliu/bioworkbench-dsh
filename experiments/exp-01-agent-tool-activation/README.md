# EXP-01 · DSH Web / Step-5 High

先读 [报告](report.md) 和 [冻结规则](protocol.md)。问题见 tasks.jsonl，环境见 environment.json。results/group-a 与 group-b 保存首轮问题、最终回答、会话与计量，traces 以相同编号保存工具轨迹，seq 对应宿主事件。smoke 不入组。results/*-review.json 含证据定位和逐次调用评价，anchor_sequences 只作定位，不能单凭字符串命中推断正确。research-artifacts 为三例数据、裁去侧栏的 DSH 实拍及说明。

## 复核

在本目录运行 `python3 review.py`。reviewed.json 将本轮逐题评审绑定到会话、答案和轨迹摘要。judgments.json 记录人工规则下的判读说明及调用修正。evidence.txt 是阅卷后整理的定位索引。重算只适用于已评审数据，不能沿用到新回答。

公开轨迹中的长原始数据库响应已替换为存储片段 SHA256，Discover 候选 Schema、参数、状态、最终回答与评审保留。脚本在检测到脱敏响应时复用冻结的 `anchor_sequences` 和执行标签，并通过 `originalTraceSHA256` 核对脱敏前血缘；60 条记录及指标已验证不变。需要重新进行全文科学复核时，必须使用私有原始会话重新查询，不能只凭公开哈希重建证据。

## 复跑

在原 Mac 确认 DSH 默认工作区仍为本次会话目录、Chrome、Node 24、项目 puppeteer-core、uvx、ToolUniverse 源码和已有 bw-v4-native、bw-v4 两个 Step-5 High profile 可用。需本地已有 STEPFUN_API_KEY。其他工作区请设置 SESSION_ROOT 指向对应的 DSH 会话父目录。A 只挂 Compact MCP，B 安装 0.3.0，无原生 MCP。3107 和 3108 空闲后执行 `./reproduce.sh`。运行会消耗模型额度。脚本使用临时私有目录，不覆盖冻结结果。页面语言为中文，版本不同可能需要调整控件定位。A 使用插件目录里的官方 Skill，通过 native.mjs 适配 DSH 注册；B 在设置页测试并连接本地后端。复跑时请检查每题首轮及是否存在串话，按冻结规则重新评审。repair.mjs 仅用于此次已确认的 B29/B30 串话，不是通用重试逻辑。不要提交本机临时启动日志或未裁切整屏截图。

只归档工具返回中 DSH 实际保留的文本，来源截断或临时文件不保证可恢复。省去 Skill 正文、模型思考及鉴权信息。仓库仅提供本机复现实验层，不含凭据、上游环境和模型服务。

## 外部用户在新 profile 中复跑

完整准备步骤见 [复现实验教程](../../docs/reproduce-experiments.md)。脚本支持以下环境变量覆盖，不再要求开发者的固定目录或 profile：

```bash
export DSH="/path/to/dsh"
export TU="/path/to/ToolUniverse"       # 固定上游修订，包含 plugin/skills
export PROFILE_A=exp01-native
export PROFILE_B=exp01-bioworkbench
export PORT_A=3107
export PORT_B=3108
export CHROME_PATH="/path/to/chrome"
export SESSION_ROOT="$HOME/.dsh/sessions"
./reproduce.sh
```

A/B profile 必须按教程分别配置原生 ToolUniverse Compact 与 BioWorkbench，并使用相同的 Step-5 High 模型。模型凭据由使用者自行配置，不包含在仓库中。历史实验各运行一次；重跑结果用于新评估，不应覆盖冻结归档或直接套用历史 verdict。

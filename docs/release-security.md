# 开源发布安全与脱敏说明

## 发布边界

本次发布在独立副本中清理历史，原始工作区保持不变。公开仓库不包含 API Key、Token、密码、私钥、认证文件、私有患者数据、个人绝对路径、`node_modules`、模型权重、下载缓存或原始 DSH zstd 会话。远程初始 LICENSE 提交通过普通 merge 保留，未使用强制推送。

完整历史扫描发现的真实风险主要是本机项目目录、DSH profile 和会话路径；这些路径已在发布副本中替换为可移植占位符。扫描命中的 `secret` 测试占位符、Token 变量名和 `[redacted]` 标记不属于实际凭据。

## 原始科研响应处理

公开历史保留：

- 实验协议、任务数据集、模型/后端环境和指标；
- 最终回答、结构化科研记录、人工规则与逐题评审；
- 工具名、参数、时间戳、调用序号、callId、状态与错误分类；
- 工具发现结果、候选 Schema、派生事实、证据定位、截图与数据表；
- EXP-01 的 `originalTraceSHA256` 和响应/片段 SHA256，支持血缘校验。

长原始第三方响应从 `result`、`resultPreview`、`_preview`、`result_excerpt`、`key_excerpt` 和 `verbatim_excerpts` 中移除，并替换为：

```text
[release-removed: third-party response payload omitted; sha256=<stored-value-hash>]
```

哈希只对应**实际存储的响应或片段**，不得把该值理解为完整上游数据库记录哈希。`originalTraceSHA256` 对应脱敏前整个轨迹文件，用于 EXP-01 血缘核对。`artifacts/RELEASE-SANITIZATION.json` 记录公开文件的原始/脱敏哈希与策略。

## 对复核的影响

- `experiments/exp-01-agent-tool-activation/review.py` 在脱敏轨迹上使用冻结的 `anchor_sequences` 和执行标签，保持 60 条记录与指标不变；新实验仍应使用私有原始会话独立评审。
- TP53、EGFR 和人肺案例的 `quality.json` 明确区分脱敏前科学审计与公开版结构校验。历史“直接原文匹配”检查不能在被移除的响应上重放。
- 公开文件可复核 Schema、字段完整性、标识符、参数、调用元数据、派生事实与哈希链；需要完整科学复核时，应重新执行公开数据库查询，不应声称哈希本身重新证明了原结论。

## 许可证处理

- ToolUniverse 衍生目录附完整 Apache-2.0 文本、上游 Team/Contributors/EBI OLS attribution、固定修订和修改通知，见 `licenses/Apache-2.0.txt`、`NOTICE` 与 `data/catalog-manifest.json`。
- UniProt 摘要附 CC BY 4.0 文本，ChEMBL 摘要附 CC BY-SA 3.0 文本和修改说明。
- 其他科研提供方仍适用各自条款；来源名称或 URL 不被当作额外的再分发授权。
- 目录生成脚本保留实际存在的 `author`、`attribution`、`license`、`source_file` 和源文件哈希，不再只保留类别字段。

## 公开前检查

发布流程包含：完整历史凭据/个人路径扫描、JSON/CSV 可读性检查、EXP-01 指标复算、类型检查、lint、构建、自动化测试、打包内容检查、独立 DSH profile 安装与九视图验收、远程 main SHA 对比和截图/文档相对路径检查。任何一项失败都必须停止发布。

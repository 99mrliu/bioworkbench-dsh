# 中英双语 E5 语义索引 dev 实测（v2）

测量时间：2026-12-19T04:26:31.714Z。模型始终为 `Xenova/multilingual-e5-small@761b726dd34fb83930e26aab4e9ac3899aa1fa78`，q8、384 维；查询使用 `query: `，索引文本使用 `passage: `，mean pooling + L2 normalize，检索为全量余弦 top-10。

## 结论

- 双语文本使 dev 纯向量 **overall Recall@10 从 0.421026 提升到 0.501711**，增加 **8.068 个百分点**。
- 中文从 **0.264238 提升到 0.455298**，增加 **19.106 个百分点**；中文零召回题从 78/151 降至 38/151。
- 英文从 **0.577815 降到 0.548124**，下降 **2.969 个百分点**，零召回题从 15/151 增至 22/151。因此这是明显的中文收益和整体收益，**不是全语言无回退的提升**。
- 建议保留双语 E5 索引作为当前候选，尤其在重视中文检索的场景；英文回退需要如实保留在决策中。暂不直接切换到尚未实测的 BGE-M3，可将其作为后续对比候选。

本次复测的中文旧索引基线是 0.264238，并非任务背景中的历史值 0.243。下表全部使用本次备份索引、同一评估脚本和同一 dev 题目重新运行所得，不混用历史数字。

## 评估方法与结果

数据源为 `benchmark/v3/tasks.jsonl`。dev 共 350 题，仅评估 relevance 中至少一个工具分值大于 0 的 **302 题**；48 个空 relevance 题跳过。中文、英文各 151 题，未使用 frozen 集评估或调参。416 个不同的相关工具 ID 全部能在索引中精确匹配，无目录缺项。

单题 `Recall@10 = top10 中 relevance > 0 的去重工具数 / 该题全部 relevance > 0 的工具数`，表中为单题召回的宏平均；relevance 1 和 2 在该指标中等权。评估只调用 `SemanticRetriever`，没有关键词、BM25、领域过滤或重排。

| 分组 | 题数 | 旧英文文本 Recall@10 | 双语文本 Recall@10 | 变化（百分点） | 旧零召回题 | 双语零召回题 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| overall | 302 | 0.421026 | **0.501711** | **+8.068** | 93 | 60 |
| 中文 `zh` | 151 | 0.264238 | **0.455298** | **+19.106** | 78 | 38 |
| 英文 `en` | 151 | 0.577815 | 0.548124 | **-2.969** | 15 | 22 |

补充的去重命中计数：overall 368/962 → 436/962；中文 110/481 → 197/481；英文 258/481 → 239/481。对应 micro Recall@10 分别为 overall 0.382536 → 0.453222、中文 0.228690 → 0.409563、英文 0.536383 → 0.496881。主结论采用任务要求的宏平均，而非 micro。

完整逐题 top-10、相关命中、原始数值和差值见 `artifacts/embedding-eval-v2.json`。

## 文本与索引改动

`src/registry/semantic.ts`：

- `SEMANTIC_TEXT_FORMAT_VERSION` 从 1 升至 2，强制使旧文本向量不兼容。
- 每个工具的文本依次包含：原始 name（下划线换空格）、`nameEn`、`nameZh`、aliases、`keywordsEn`、`keywordsZh`、`summaryEn`、`summaryZh`、压缩空白后且最多 600 字符的原始 description。
- 双语字段置于 description 前，完整文本另设 1200 字符上限，优先截掉尾部描述，避免长描述挤掉双语元数据。

`scripts/embedding-build.mjs` 先读取 `data/metadata/tools.json`，通过 `enrichIndex` 按不可变工具 ID 合并到 catalog，再生成文本和向量。实测 3179/3179 工具均匹配元数据，所需双语字段均存在。

使用缓存的实际 E5 分词器测量全部 3179 条、包含 `passage: ` 和特殊 token 的输入：中位数 297 tokens，P90 391，P95 409，P99 436，最大 470；**超过 512 的文本为 0 条**。

## 全量构建与运行开销

实际命令使用 `--full --offline`，模型未重新下载，batch size 16。

| 项目 | 实测值 |
| --- | ---: |
| 新嵌入 / 复用 | 3179 / 0 |
| 总构建耗时 | 129.042 s |
| 其中模型加载 | 0.527 s |
| 其中批量嵌入 | 128.380 s |
| 峰值采样进程 RSS | 1799.328 MiB |
| 构建结束进程 RSS | 1802.953 MiB |
| 新索引 JSON | 450,771 B |
| 新索引 Float32LE 向量 | 4,882,944 B |
| 索引覆盖 | 3179 × 384，重载校验通过 |

RSS 是脚本采样值，不是系统级或硬件精确高水位。新索引进程评估 302 题共耗时 2.101 s，冷启动总计 463.093 ms，评估峰值采样 RSS 774.016 MiB；这些数字仅描述本机本次运行。

构建报告保存在 `/tmp/e5-bilingual-build.json`。旧索引备份为 `/tmp/e5-old-index.json` 和 `/tmp/e5-old-index.bin`；新索引已原子写入 `data/embeddings/index.json` 和 `data/embeddings/index.bin`。

## BGE-M3 可行性（只查元数据，未下载权重）

直接访问 `huggingface.co` 的 API 本次连接失败；通过 `https://hf-mirror.com/api/models/Xenova/bge-m3?blobs=true` 成功取得文件清单。仓库 revision 为 `4de13258303883538bd53b696b452bf8099f0858`。没有启动 ONNX 或模型权重下载，也没有运行 BGE-M3 推理。

| 文件 | API 返回大小 | MiB |
| --- | ---: | ---: |
| `onnx/model_quantized.onnx`（q8） | 569,694,530 B | 543.303 |
| `onnx/model_int8.onnx` | 568,456,694 B | 542.123 |
| `tokenizer.json` | 17,082,821 B | 16.291 |
| `sentencepiece.bpe.model` | 5,069,051 B | 4.834 |

结论：

1. **现成量化 ONNX 可用，q8 主文件小于 700 MB，具备后续构建对比的条件。** 按本机约 10 MB/min 的网络条件，主文件下载仍可能接近一小时，因此本次未尝试。
2. BGE-M3 是 **1024 维**，不能直接复用当前 384 维索引。3179 个 Float32 向量预计为 13,021,184 B，是当前 4,882,944 B 向量文件的 2.67 倍；运行内存和延迟也需重新实测。
3. 它不是只换模型 ID：当前 provider 要改为 **CLS pooling**（不是 E5 的 mean pooling），并去除 BGE-M3 不需要的 `query: ` / `passage: ` 角色前缀；还需调整模型/维度元数据、文本或索引版本并全量重建。
4. 本次没有 BGE-M3 的 Recall、内存或延迟数据，不能声称其质量优于双语 E5。**建议暂不无实测切换；若后续需要更高中文召回，可先做同口径 dev 对比，再决定是否采用。**

## 验证与复现

- `npm run build`：通过。
- `node --test test/semantic.test.mjs`：3/3 通过，包括新索引上的真实中文查询。
- 独立从逐题结果重算 overall/zh/en 宏平均及差值：与 JSON 一致。
- 基线评估：`node scripts/embedding-eval2.mjs --index=/tmp/e5-old-index-eval.json --output=/tmp/e5-old-dev.json --label=baseline-original-english`。临时 `e5-old-index-eval.json` 仅复制旧元数据并将 `vectorFile` 指向 `/tmp/e5-old-index.bin`。
- 新索引评估：`node scripts/embedding-eval2.mjs --label=bilingual-v2 --baseline-result=/tmp/e5-old-dev.json --output=artifacts/embedding-eval-v2.json`。

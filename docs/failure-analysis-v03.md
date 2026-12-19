# BioWorkbench v0.3.0 — 检索与产品缺陷的失败分析（如实记录）

本文记录 v0.3 开发过程中**真实复现的缺陷、根因、修复与未达指标**。所有数字来自真实运行（benchmark/results/v3-summary.json、会话日志、真实安装）。未达标项不粉饰。

## 1. 用户实测缺陷 → 根因 → 修复

### 1.1 「查找文献/找论文」中文零召回（最高优先级）
- **根因**：v0.2 把中文整句当单一 token；无中英概念映射；无语义召回兜底。实测「查找文献」「找论文」「文献检索」→ 0 候选。
- **修复**：中文概念词典最长匹配 + CJK bigram 兜底 + 标识符保留；接入双语增强元数据（3179 工具的中英名/双语关键词/别名）进 BM25；语义通道可降级兜底。
- **验证**：dev 集「查找文献」类查询从零召回变为返回 PubMed_search_articles/PubTator3_LiteratureSearch 等真实文献工具；中文 Recall@10 从 0.253 → 0.514（frozen，E 模式）。

### 1.2 缺少真正的语义向量召回
- **根因**：v0.2 仅 BM25+人工规则。
- **修复**：本地 transformers.js + multilingual-e5-small(q8) 向量索引（3179×384），RRF 融合；模型/索引缺失自动降级关键词+领域。
- **迭代**：初版索引用纯英文原始描述，中文纯向量 Recall@10 仅 0.243。改用**中英双语增强文本**重建后，dev 纯向量 overall 0.421→0.502、中文 0.264→0.455（+19pp），英文微降约 3pp。
- **模型选型**：实测对比了 e5-small 原始 vs 双语；核查 BGE-M3（有 q8 ONNX 569.7MB，但需 CLS pooling、去 E5 前缀、1024 维）。因本机网速慢（约 10MB/min）且双语已覆盖大部分跨语言增益，**暂保留 e5-small+双语**，BGE-M3 作为下一步建议（见第 3 节）。

### 1.3 EGFR/eGFR 等实体混淆
- **修复**：标识符边界识别（UniProt P\d{5}、PMID、GSE、ChEMBL、PDB、HGNC、基因符号），大写基因符号与医学缩写区分；加权 1.5。测试覆盖 TP53/EGFR/BRCA1 等。

### 1.4 不同页面/Agent 用不同检索实现
- **根因**：workbench search2 用新引擎，但 host 还残留旧 `search` 路由走 router/discovery；Agent find_tools 又是另一套。
- **修复**：find_tools / search2 / 旧 search 统一调用 Discovery Engine；删除失效的 router discover 引用。测试锁定 search2 中文候选与 benchmark 下钻。

### 1.5 英文描述当显示名 / 中文界面英文
- **根因**：client `primaryToolLabel` 直接取 `description` 首句当名称。
- **修复**：新增 `localizedName/localizedSummary`，主标题用 nameZh/nameEn（回退原始 ID），摘要按语言显示，原始 ID 次级可复制；目录/详情/实验台/图谱全面接入。

### 1.6 图谱节点过小、标签重叠
- **修复**：放大节点、按缩放/选中控制标签显隐、支持中文名搜索定位与加入会话；仅用真实目录边，不虚构科研实体关系。

### 1.7 安装后 Benchmark Lab 读不到结果
- **根因**：v3 结果写入 `v3-summary.json/v3-report.md`，而路由读的是 v2 的 `summary.json/report.md`；且发布文件未含 v3 任务集。
- **修复**：benchmark 路由优先读 v3（v2 回退），新增 `benchmark/mode?mode=X` 逐任务下钻；package.json 发布文件纳入 v3 任务集与 E2E 任务集；前端新增 v3 消融视图（概览/七模式表/中英分组/失败下钻/原始报告）。
- **验证**：干净安装的 0.3.0 上 Benchmark Lab 真实渲染七模式消融表（截图 artifacts/screenshots/verify/verify-benchmark.png）。

## 2. 开发中发现并修复的工程缺陷

- **重排器一度帮倒忙**：激进乘性系数（如显式库名 ×2.2）让排名靠后的同族工具反超相关工具，把相关工具挤出 top-10。dev 消融定位：领域通道中性(+0.001)，重排致 -0.043。调温和后净效应收窄至约 -0.01（F≈E）。
- **元数据品牌被 camel 拆分**：`PubMed`→"Pub Med"、`ChEMBL`→"Ch EMBL"。根因 `ID_TOKENS` 漏了 pubmed。修复为模块级 SPECIAL_TOKENS 共享保护表，words()/titleResource() 统一保护；规则测试 6/6。
- **干净安装失败（我引入的新问题）**：v0.3 新增 @huggingface/transformers 硬依赖，其 onnxruntime-node 原生构建脚本在受管 pnpm 下触发 ERR_PNPM_IGNORED_BUILDS → 安装非零退出。移到 devDependencies（仅供编译期类型+开发环境），运行期动态 import、可解析则启用语义、否则降级。全新 bw-clean2 profile 安装 exit 0。
- **E2E 测量假阴性（测量工具的 bug，非插件缺陷）**：初版驱动器靠 `body.innerText` 找 "bioworkbench" 字面量，但 DSH UI 折叠工具卡片导致误判"未用插件"。读地面真相会话日志后纠正：Agent 实际完整执行了 skill→status→find→load→真实 PubMed 调用。这避免了误报一个不存在缺陷。

## 3. 未达标项（如实）

- **frozen Recall@10 目标 0.75 未达**：最好模式 E=0.599、F/G=0.584；v0.2 基线 0.431，原生 A=0.483。相对 v0.2 提升约 39%，超过原生检索，但未达 0.75。
  - **主因**：e5-small 跨语言语义上限；任务平均 2.68 个相关工具且同族近重复工具多，top-10 内竞争激烈。
  - **下一步建议**：升级 BGE-M3/e5-base（更强跨语言）；改进融合归一化；对困难负样本与多相关工具题做更细的相关性分级。**不允许**为达标而改测试标签或硬编码查询，故如实报告当前值。
- **误推荐率**：E overall unsuitableInTopK=0.308，比 v0.2（0.204）略升。混合检索召回更广带来少量误推荐，需后续在保持召回的同时抑制。
- **零召回率**：E overall=0.104（含 50 困难负样本/不支持任务），v0.2 为 0.318，显著下降；对"目录明确支持的常见任务"零召回已消除（中文文献等），但整体口径未达 <2%（含本就应拒答的负样本）。
- **语义为可选**：为保干净安装，transformers 不作安装期依赖；在不可解析的环境中语义自动降级为关键词+领域（仍有 C≈0.58 的可用水平）。需要语义时按文档单独启用。

## 4. 证据与可复跑
- 消融：benchmark/run-v3.mjs → benchmark/results/v3-summary.json + 各模式逐任务行 + v3-report.md。
- 双语对比：artifacts/embedding-eval-v2.md/.json。
- 真实安装与九视图走查：bw-clean2 profile（dsh CLI 安装 0.3.0 tgz，exit 0），截图 artifacts/screenshots/verify/。
- 真实 Agent E2E：benchmark/e2e-tasks.json + scripts/run-e2e-v3.mjs，逐任务会话日志与状态见 artifacts/e2e-v3/。

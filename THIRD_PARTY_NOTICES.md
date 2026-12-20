# 第三方依赖、上游来源与数据说明

BioWorkbench 自身代码采用 MIT 许可（见 LICENSE）。本文件与根目录 NOTICE 共同说明第三方代码、工具目录、科研数据及脱敏边界。

## ToolUniverse（Apache License 2.0）

- 上游：Harvard Medical School / mims-harvard ToolUniverse，固定修订 `285ae4debd6d1a51f575049aaea95685684dd731`。
- 上游版权与 attribution：ToolUniverse team、ToolUniverse Contributors、EBI OLS。
- 完整许可证：`licenses/Apache-2.0.txt`。固定上游修订中未发现单独 NOTICE 文件。
- 衍生文件：`data/catalog-index.json`、`catalog-index.prev.json`、`catalog-schemas.json`、`metadata/tools.json`、`artifacts/catalog-snapshot.json` 及目录/后端对齐产物。
- 修改说明：规范化、去重、领域标签、中英文名称/摘要/别名、可用性对齐、派生证据和公开发布脱敏。来源修订、源文件与衍生文件哈希见 `data/catalog-manifest.json`。
- 生成管线保留每条实际存在的 `author`、`attribution`、`license` 与 `source_file`；缺省上游归属为 ToolUniverse Contributors / Apache-2.0。
- 论文：Nature Methods (2026), https://www.nature.com/articles/s41592-026-03412-3 ；arXiv:2509.23426。
- 官网：https://aiscientist.tools/ ；文档：https://zitniklab.hms.harvard.edu/ToolUniverse/ 。

## 运行时与开发组件

- **DeepSeek Harness**（deepseek-ai/deepseek-harness）— MIT；遵循 Cordis 插件接口，不修改官方运行时。
- **Cordis**（cordiverse/cordis）— MIT。
- **@modelcontextprotocol/sdk** — MIT。
- **React**（DSH 宿主提供）— MIT。
- **@huggingface/transformers** — MIT；仅开发期/可选语义实验使用，正式运行时不需要。
- **TypeScript** — Apache-2.0；**oxlint** — MIT；**puppeteer-core** — Apache-2.0；**@types/node** — MIT。

## 科研数据与派生摘要

公开历史不包含长原始数据库响应。保留的是公开科研对象（如 TP53/P04637、EGFR、BRCA1、阿司匹林 CHEMBL25）对应的查询参数、调用元数据、派生事实、最终回答、评价和证据定位。脱敏字段中的 SHA256 只对应实际存储的响应或片段，不能误称为完整上游记录哈希。

- **UniProtKB/Swiss-Prot**：CC BY 4.0。许可文本见 `licenses/CC-BY-4.0.txt`，说明见 https://www.expasy.org/resources/uniprotkb-swiss-prot 。
- **ChEMBL**：CC BY-SA 3.0。许可文本见 `licenses/CC-BY-SA-3.0.txt`，说明见 https://www.ebi.ac.uk/chembl/ 。涉及其内容的派生说明按相同许可及修改说明处理。
- **NCBI Gene / PubMed / GEO**：https://www.ncbi.nlm.nih.gov/ 。
- **RCSB PDB**：https://www.rcsb.org/ 。
- **Reactome**：https://reactome.org/ 。
- **Ensembl**：https://www.ensembl.org/ 。
- **CELLxGENE**：https://cellxgene.cziscience.com/ 。
- **Open Targets**：https://www.ebi.ac.uk/intogen/ 。
- **InterPro / Pfam**：https://www.ebi.ac.uk/interpro/ 、http://pfam.xfam.org/ 。
- **STRING**：https://string-db.org/ 。

这些来源的名称和链接用于归属说明，不表示其全部数据均可无条件再分发。其他提供方仍适用各自使用条款；公开历史中的长原始 UniProt、ChEMBL、Open Targets/IntOGen、CELLxGENE、GEO、Reactome、Ensembl、InterPro/Pfam、STRING、PubMed 等响应已替换为存储片段哈希。历史质量结论属于脱敏前审计，公开版只能复核结构化结果和哈希链，不能据此重新读取被移除的原始内容。

## 其他参考（未复制代码）

- 书生·青囊 Sage-Med-Harness（uni-medical/Sage-Med-Harness）— 产品形态/组件组织参考。
- OriGeneMCP（GENTEL-lab/OrigeneMCP）— 参考。
- bioos-dsh（用户本地项目）— DSH 插件接口工作范例参考，未复制其代码。

## 隐私

实验仅使用公开科研对象，不含私有患者数据。API Key 由 ToolUniverse 后端环境配置，不写入仓库。模型权重、模型缓存、node_modules 与原始数据库长响应不纳入公开 Git 历史或正式插件包。

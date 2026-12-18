# 第三方依赖与上游来源

BioWorkbench 自身代码以 MIT 许可（见 LICENSE）。以下第三方组件与上游来源按其各自许可证使用：

## 上游科研平台
- **ToolUniverse**（Harvard Medical School, mims-harvard/ToolUniverse）— **Apache License 2.0**。
  - 本项目通过其 MCP 服务调用科研工具，不修改上游源码。
  - `data/catalog-index.json` 与 `data/catalog-schemas.json` 的工具元数据/参数 Schema **衍生自 ToolUniverse 源码数据文件**（`src/tooluniverse/data/*.json`，Apache-2.0）。这些衍生数据保留上游来源 attribution（每条记录含 `source_file`/`category`），并遵循 Apache-2.0。
  - 论文：Nature Methods (2026), https://www.nature.com/articles/s41592-026-03412-3 ；arXiv:2509.23426。
  - 官网 https://aiscientist.tools/ ；文档 https://zitniklab.hms.harvard.edu/ToolUniverse/ 。

## 运行时与框架
- **DeepSeek Harness**（deepseek-ai/deepseek-harness）— MIT。本插件遵循其 Cordis 插件接口，不修改官方运行时。
- **Cordis**（cordiverse/cordis）— MIT。插件框架。
- **@modelcontextprotocol/sdk** — MIT。MCP 客户端（stdio 传输）。

## 前端
- **React**（经 DSH 宿主提供）— MIT。客户端 UI 通过宿主 `require('react')` 使用。

## 开发依赖
- **TypeScript** — Apache-2.0。
- **oxlint** — MIT。
- **puppeteer-core** — Apache-2.0。UI 测试驱动本机 Chrome。
- **@types/node** — MIT。

## 参考（未复制代码）
- 书生·青囊 Sage-Med-Harness（uni-medical/Sage-Med-Harness）— 仅作产品形态/组件组织参考，未复刻其实现。
- OriGeneMCP（GENTEL-lab/OrigeneMCP）— 参考。
- bioos-dsh（用户本地项目）— 作为 DSH 插件接口的工作范例参考，未复制其代码。

## 数据与隐私
- 测试使用公开科研对象（TP53/P04637、EGFR、BRCA1、阿司匹林 CHEMBL25 等），不含私有患者数据。
- 不硬编码任何密钥；API Key 经 ToolUniverse 后端环境配置。
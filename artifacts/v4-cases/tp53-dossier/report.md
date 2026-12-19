# TP53 基因与蛋白质多维知识档案（复核版）

## 1. 复核结论

本报告仅整理 `case_id=tp53-dossier` 的真实工具证据，不以模型既有知识补数。最终形成 **24 条记录**，均能在所列成功工具返回中直接找到依据，`unsupported_record_ids` 为空。覆盖 HGNC、Ensembl、NCBI Gene、UniProtKB/Swiss-Prot、InterPro（含 Pfam 集成签名）、RCSB PDB、Reactome 和 PubMed。

原始会话共 39 次调用，其中科学工具调用 19 次。按结果体而非仅看传输层 `isError` 判定，**12 次成功、7 次失败**；失败为 trace 12、13、14、15、16、25、33。原始模型报告中的“5 次失败、19 次成功”与 trace 不符，本版已纠正。质量总评为 **partial**：核心字段齐全且记录均有证据，但 16 条记录仍只有单一数据库来源，且有原始结果截断及全文未复核等限制。

## 2. 核心档案

以下 trace 编号均对应 `execution-trace.json`；时间为实际主证据调用时间（UTC），不再统一使用报告生成时间。

| 维度 | 经工具结果核验的事实 | 来源与调用 |
|---|---|---|
| 基因标识 | 官方符号 **TP53**，名称 **tumor protein p53**，**HGNC:11998** | HGNC，trace 6；NCBI 在 trace 8 交叉一致 |
| 其他基因标识 | **NCBI Gene 7157**；Ensembl gene ID **ENSG00000141510** | NCBI trace 8；Ensembl trace 7；HGNC trace 6 交叉一致 |
| 染色体位置 | **17p13.1** | HGNC trace 6；NCBI trace 8 交叉一致 |
| GRCh38.p14 坐标 | **NC_000017.11:7668421-7687490，负链** | NCBI Gene 7157，trace 8 |
| 蛋白标识 | **P04637 / P53_HUMAN**，UniProtKB reviewed (Swiss-Prot) | UniProt trace 20；HGNC、NCBI 对 P04637 交叉一致 |
| 推荐名称与长度 | **Cellular tumor antigen p53**；**393 aa** | UniProt trace 20；长度另见 InterPro trace 17 |
| 功能注释 | UniProt FUNCTION 将其注释为多功能转录因子：结合靶 DNA 序列后诱导细胞周期阻滞、DNA 修复或凋亡；在多种肿瘤类型中作为肿瘤抑制因子，并依生理环境和细胞类型诱导生长阻滞或凋亡 | UniProt P04637，trace 20；属数据库注释，不是本次实验结论 |
| DNA 结合结构域 | **IPR011615，p53, DNA-binding domain**；Pfam 集成签名 **PF00870**；P04637 残基 **100–288** | InterPro trace 17；未进行独立 Pfam 查询 |
| 实验结构 | **PDB 3D06**；标题 **Human p53 core domain with hot spot mutation R249S (I)**；X-RAY DIFFRACTION；**1.2 Å** | RCSB 检索 trace 34 与元数据 trace 36 |
| Reactome 通路 | **TP53 Regulates Transcription of Genes Involved in G1 Cell Cycle Arrest**；**R-HSA-6804116**，返回版本 **R-HSA-6804116.6** | Reactome trace 26 |
| 直接相关文献 | **Deep CRISPR mutagenesis characterizes the functional diversity of TP53 mutations.**；**PMID 39774325**；DOI **10.1038/s41588-024-02039-4** | PubMed trace 27；题录与摘要已核对，全文未复核 |

完整字段、真实参数、逐条观察时间和 callId 见 `case.json` 与 `records.csv`。

## 3. 跨库一致性与解释边界

- HGNC、Ensembl、NCBI Gene 和 UniProt 对 **TP53—HGNC:11998—NCBI Gene 7157—ENSG00000141510—P04637** 的关联一致。
- Ensembl trace 7 还返回 `LRG_321`；它是额外返回记录，本档案没有把它当作 `ENSG` 标识。
- HGNC 的基因名称 `tumor protein p53` 与 UniProt 的推荐蛋白名称 `Cellular tumor antigen p53` 属于不同命名层级，不构成冲突。
- InterPro 中不同条目具有不同边界；残基 100–288 仅对应 IPR011615，未与其他家族或超家族条目混用。
- **数据库关联、结构注释、UniProt 功能注释和 Reactome 通路成员映射均不等于本研究独立实验验证了因果机制。** PubMed 摘要所报告的实验属于相应论文，而非本次工具整理所完成的实验。

## 4. 失败、排除与截断

1. UniProt 专用名称和功能端点在 trace 12、13、15、16 因 TLS `UNEXPECTED_EOF_WHILE_READING` 失败；trace 20 改用 UniProt entry 工具成功，蛋白事实只采用成功结果。
2. InterPro trace 14 失败，trace 17 重试成功；PDBe SIFTS trace 25 连接失败，故没有 PDBe 直接结构映射。
3. RCSB trace 33 连接失败，trace 34 成功。宽泛检索所得 **8SVI** 经 trace 32 核验为 53BP1 Tudor 相关结构，属于误配并排除；**9C5S** 是 p53 衍生肽二聚体，未选作本档案代表结构。
4. **3D06 是 R249S 突变的 p53 核心结构域结构，不是野生型全长 TP53 结构。** 本报告只据此陈述 PDB 标识、标题、实验方法和分辨率。
5. UniProt trace 20 的结果文本在 40000 字符处带 `…[truncated 29343 chars]`，但 raw 的 `resultTruncated=false`。执行轨迹已按实际内容标为截断；本档案只使用截断点之前可逐字检查的标识、长度和 FUNCTION 文本。
6. 39 次调用的参数、时间和传输层 `isError` 已与原始 zstd session 对账一致；完整结果仍保留在 raw，不在本目录复制大型无关返回。

## 5. 缺失与待核验事项

- 任务要求的档案字段均已获得，**必需字段缺失：无**。
- 未获得 PDBe SIFTS 直接映射；未核验野生型全长 TP53 结构；未读取 PMID 39774325 全文。
- 16 条记录只有单一数据库来源。它们的 `verified` 仅表示“值可由所列工具输出直接复核”，不表示已有第二独立来源确认。
- 部分 `source_url` 是依据已核验标识构造的数据库规范链接；本次整理没有重新联网抓取这些页面。实际返回 URL 与规范构造 URL 的区别已在 `evidence.json` 标明。

## 6. 数据资产

- `case.json`：24 条标准化记录及限制。
- `records.csv`：与 `case.json.records` 一致，数组和对象序列化为 JSON 字符串。
- `evidence.json`：实体、来源、记录到调用的映射及必要原文摘录。
- `execution-trace.json` / `.csv`：全部 39 次调用的参数、时间、错误和截断状态及关键摘录。
- `quality.json`：Schema、完整性、去重、跨库一致性、映射、抽查、第二来源与不确定性检查。

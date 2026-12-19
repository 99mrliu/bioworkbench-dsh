# BioWorkbench 设计系统（v0.2 Research Edition）

## 设计原则
专业、现代、冷静、克制。面向生物医学科研场景的可信工作台，而非调试面板。
- 信息优先：数据关系正确 > 美观。
- 原始技术字段（genomics/drug_target 等）一律本地化命名；工具原始 ID 保留但非主视觉。
- 避免同质化灰表单、装饰性渐变/阴影/动画堆叠。

## 品牌与色彩
- 核心品牌色：墨绿/深森林绿 `--bw-brand: #1f6f54`（亮）、`#37a37e`（悬停）。
- 浅色主题：暖白底 `#fbfaf7`、柔和中性文本；深色主题：跟随宿主 `prefers-color-scheme` / `--dsw-alias-*` 令牌，用 `currentColor` + `color-mix` 保持主题中性。
- 领域低饱和区分色（`data/domain-colors`）：genomics 蓝绿、proteomics 青、drug_target 琥珀、disease_phenotype 紫、pathways_networks 靛蓝、literature_evidence 灰蓝、transcriptomics 绿、single_cell 粉、metabolomics 橙、epigenomics 玫红、multi_omics 深青、general_scientific 灰。
- 语义色：success `#2f8f6f` / error `#c0392b` / warning `#b8860b` / info `#3a7ca5`。

## 排版
- 字体：系统栈；代码/ID 用 `ui-monospace`。
- 层级：H1 22px/650、H2 14px/650、正文 12.5px、辅助 11px、标签 10.5px。
- 行高 1.5–1.6；字距标题 -0.03em、kicker +0.18em 大写。

## 组件
- 卡片：圆角 12px、1px `color-mix` 边线、`--bw-tint` 底、内边距 14px。
- 按钮：主（品牌实心）/次（tint 描边）/危险；统一 8px 圆角、7px/10px 内边距。
- 标签/芯片：单等大写字重 600，可用状态点（绿/红/灰）。
- 领域色点：每个领域卡片/标签左侧色点，提升可扫描性。
- 表格：行分隔线、11.5px、列宽自适应、长内容截断+展开。
- 图标：统一 inline SVG 细线（stroke 1.25），不使用 emoji。
- 空态/加载/错误：统一的虚线状态卡 + 明确文案。

## 布局与响应式（宿主右侧栏 + 中央 main 面板）
- 窄（~360px）：单列、卡片堆叠、图表简化、表格转卡片。
- 中（~480/640px）：双列卡片、紧凑表格。
- 宽（~960px+，main 面板）：多列网格、图谱+详情并排、表格全列。
- 用 `container-type: inline-size` + `cqi` 单位与容器查询，而非视口查询，适配任意面板宽度。

## 国际化
- `t(cn, en)` 依据 `navigator.language`；领域/意图/可用性/状态均本地化。

## 可访问性
- 按钮 `aria-pressed`/焦点可见 outline；状态用语义 `role=status/alert`；`prefers-reduced-motion` 关闭动画。
- 键盘：Tab 可达所有交互，Enter/Space 激活。
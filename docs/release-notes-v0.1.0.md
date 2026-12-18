# BioWorkbench v0.1.0 Release Notes

发布日期：2026-12-18 ｜ 结论：**COMPLETE**（9/9 核心验收 Gate 通过）

## 一句话定位
面向 DeepSeek Harness 的领域感知型生物医学科研工具工作台，基于 ToolUniverse，用极少初始上下文实现 3000+ 科研工具的渐进式发现与动态原生加载。

## 亮点
- **三级渐进式加载**：领域感知（初始 ~5.7KB）→ 候选发现（任务路由+检索）→ 动态 agent 级原生工具注入。初始上下文相对全量暴露缩减 **99.84%**。
- **真实模型全链路验证**：DeepSeek-V4.1-Flash 自主完成 find_tools→load_tools→动态注入工具按名调用→真实 TP53 结果（Cellular tumor antigen p53）并标注 UniProtKB 来源。
- **7 领域真实执行**：蛋白质组学/文献/转录组/基因组/药物靶点/通路/疾病。
- **可视化操作台**：概览/领域浏览/工具箱/活动/设置五功能区，中英文、深浅主题自适应，8 张真实截图。
- **工具目录**：3179 工具，12 领域多标签分类（84.2% 覆盖），后端 v4.2.10 对齐 2818 可用。
- **Benchmark**：24 任务四模式比较，D 召回 100% / 领域命中 95.8%。

## 质量
- 34 项单元/集成/异常测试全过；`pnpm verify` 退出码 0；typecheck/build/lint（0 警告）全绿。
- 独立代码审查：0 P0；3 P1 已全部修复并复验（适配层关闭/死亡检测/重连、重建清理、命令白名单、设置生效、schema 递归、预算幂等序、请求体限制）。
- tgz 真实安装/运行/卸载验证。

## 安装
```bash
pnpm install && pnpm build && pnpm pack
DSH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh"
"$DSH" plugin --profile <profile> add ./bioworkbench-dsh-0.1.0.tgz
```
详见 README.md。

## 已知限制（v0.2 方向）
- 仅 Standard/native 模式验证；PTC 模式待适配。
- 远程 OAuth MCP 后端待接入。
- 503 工具未分类 → 改进分类规则/语义检索。
- UI 手动加载与 Agent 加载隔离语义统一；会话结束自动清理。
- 活动日志持久化到会话日志；四模式全量真实模型对照 benchmark。

## 许可证
MIT（自身代码）；ToolUniverse 上游 Apache-2.0（衍生目录数据已归属）。见 THIRD_PARTY_NOTICES.md。
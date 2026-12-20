#!/usr/bin/env python3
"""Phase C: 从 catalog-snapshot.json 生成领域化轻量索引 + Schema 缓存 + 覆盖率报告。
分类规则来自 data/domain-rules.json（自动 substring/keyword 多标签 + 人工规则文件）。
输出 data/catalog-index.json、data/catalog-schemas.json、artifacts/catalog-report.md。
"""
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
snapshot = json.loads((ROOT / "artifacts/catalog-snapshot.json").read_text(encoding="utf-8"))
rules = json.loads((ROOT / "data/domain-rules.json").read_text(encoding="utf-8"))
backend_path = ROOT / "artifacts/backend-tools.json"
backend_names = None
backend_version = None
if backend_path.exists():
    backend_doc = json.loads(backend_path.read_text(encoding="utf-8"))
    backend_names = set(backend_doc.get("names", []))
    backend_version = (backend_doc.get("serverVersion") or {}).get("version")
domains_meta = rules["domains"]
category_rules = [(r["pattern"].lower(), r["domains"]) for r in rules["category_rules"]]
keyword_rules = [(r["pattern"].lower(), r["domains"]) for r in rules["keyword_rules"]]

def classify(tool):
    found = []
    cat = (tool.get("category") or "").lower()
    text = ((tool.get("name") or "") + " " + (tool.get("description") or "")).lower()
    for pat, doms in category_rules:
        if pat in cat:
            for d in doms:
                if d not in found:
                    found.append(d)
    for pat, doms in keyword_rules:
        if pat in text:
            for d in doms:
                if d not in found:
                    found.append(d)
    return found or ["unclassified"]

index = []
schemas = {}
domain_counts = Counter()
unclassified = []
gated = 0
for tool in snapshot["tools"]:
    doms = classify(tool)
    for d in doms:
        domain_counts[d] += 1
    if doms == ["unclassified"]:
        unclassified.append(tool["name"])
    keys = tool.get("required_api_keys") or []
    if keys:
        gated += 1
    index.append({
        "name": tool["name"],
        "category": tool.get("category"),
        "source_file": tool.get("source_file"),
        "author": tool.get("author", "ToolUniverse Contributors"),
        "license": tool.get("license", "Apache-2.0"),
        "attribution": tool.get("attribution", tool.get("author", "ToolUniverse Contributors")),
        "type": tool.get("type"),
        "description": tool.get("description") or "",
        "domains": doms,
        "required_api_keys": keys,
        "gated": bool(keys),
        "timeout": tool.get("timeout"),
        "has_parameter": bool(tool.get("parameter")),
        "available": (backend_names is None) or (tool["name"] in backend_names),
    })
    if tool.get("parameter"):
        schemas[tool["name"]] = {
            "parameter": tool.get("parameter"),
            "return_schema": tool.get("return_schema"),
            "test_examples": tool.get("test_examples"),
            "source_file": tool.get("source_file"),
            "author": tool.get("author", "ToolUniverse Contributors"),
            "license": tool.get("license", "Apache-2.0"),
            "attribution": tool.get("attribution", tool.get("author", "ToolUniverse Contributors")),
        }

index.sort(key=lambda r: r["name"].lower())
catalog_version = snapshot.get("generated_at", "")
index_doc = {
    "version": catalog_version,
    "source": snapshot.get("source"),
    "source_commit": snapshot.get("source_commit"),
    "source_file_hashes": snapshot.get("source_file_hashes", {}),
    "derivative_notice": snapshot.get("derivative_notice"),
    "backend_version": backend_version,
    "total": len(index),
    "available_total": sum(1 for t in index if t["available"]),
    "domains": domains_meta,
    "tools": index,
}
(ROOT / "data").mkdir(exist_ok=True)
(ROOT / "data/catalog-index.json").write_text(json.dumps(index_doc, ensure_ascii=False), encoding="utf-8")
(ROOT / "data/catalog-index.prev.json").write_text(json.dumps(index_doc, ensure_ascii=False), encoding="utf-8")
(ROOT / "data/catalog-schemas.json").write_text(json.dumps(schemas, ensure_ascii=False), encoding="utf-8")

metadata_path = ROOT / "data/metadata/tools.json"
if metadata_path.exists():
    metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
    index_by_name = {tool["name"]: tool for tool in index}
    for record in metadata:
        tool = index_by_name.get(record.get("id"), {})
        record["upstreamAuthor"] = tool.get("author", "ToolUniverse Contributors")
        record["upstreamLicense"] = tool.get("license", "Apache-2.0")
        record["upstreamAttribution"] = tool.get("attribution", tool.get("author", "ToolUniverse Contributors"))
        record["upstreamSourceCommit"] = snapshot.get("source_commit")
        record["derivativeNotice"] = "Modified by BioWorkbench: bilingual names, summaries, aliases and research-domain metadata added."
    metadata_path.write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

classified = len(index) - len(unclassified)
coverage = classified / len(index) * 100 if index else 0
lines = [
    "# ToolUniverse 工具目录统计报告",
    "",
    f"- 目录版本（快照时间）：{catalog_version}",
    f"- 来源：{snapshot.get('source')}",
    f"- 工具总数（唯一）：**{len(index)}**",
    f"- 已分类（≥1 领域）：**{classified}**（覆盖率 {coverage:.1f}%）",
    f"- 未分类（unclassified）：**{len(unclassified)}**",
    f"- 需 API Key（gated）：**{gated}**",
    f"- 领域数（含 unclassified）：{len(domain_counts)}",
    "",
    "## 各领域工具数（多标签，合计 > 总数）",
    "",
    "| 领域 | 中文 | 工具数 |",
    "|---|---|---|",
]
for d, c in domain_counts.most_common():
    zh = domains_meta.get(d, {}).get("zh", d)
    lines.append(f"| {d} | {zh} | {c} |")
lines += ["", "## 未分类工具（前 50）", ""]
lines += [f"- {n}" for n in unclassified[:50]]
(ROOT / "artifacts").mkdir(exist_ok=True)
(ROOT / "artifacts/catalog-report.md").write_text("\n".join(lines), encoding="utf-8")

idx_mb = (ROOT / "data/catalog-index.json").stat().st_size / 1e6
sch_mb = (ROOT / "data/catalog-schemas.json").stat().st_size / 1e6
print(f"total={len(index)} classified={classified} coverage={coverage:.1f}% unclassified={len(unclassified)} gated={gated}")
print(f"index={idx_mb:.2f}MB schemas={sch_mb:.2f}MB")
print("DOMAINS:", domain_counts.most_common())
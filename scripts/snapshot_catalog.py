#!/usr/bin/env python3
"""Phase A/C: 从 ToolUniverse 本地源码直接快照工具目录（不依赖 MCP/安装）。
读取 default_config.default_tool_files 映射，加载各 JSON，标准化、去重、统计。
输出 artifacts/catalog-snapshot.json 与 artifacts/catalog-stats.json。
"""
import importlib.util
import json
import sys
from collections import Counter
from pathlib import Path

TU_SRC = Path("<TOOLUNIVERSE_SRC>/src/tooluniverse")
OUT = Path(__file__).resolve().parent.parent / "artifacts"
OUT.mkdir(parents=True, exist_ok=True)

spec = importlib.util.spec_from_file_location("tu_default_config", TU_SRC / "default_config.py")
cfg = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cfg)
mapping = cfg.default_tool_files

records = {}
dupes = []
missing_files = []
category_counts = Counter()
field_counts = Counter()
gated = []
total_raw = 0

for category, fpath in mapping.items():
    p = Path(fpath)
    if not p.exists():
        missing_files.append(str(p))
        continue
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
    except Exception as e:
        missing_files.append(f"{p}: {e}")
        continue
    items = data if isinstance(data, list) else data.get("tools", []) if isinstance(data, dict) else []
    for it in items:
        if not isinstance(it, dict) or "name" not in it:
            continue
        total_raw += 1
        name = it["name"]
        category_counts[category] += 1
        for k in it.keys():
            field_counts[k] += 1
        rec = {
            "name": name,
            "category": category,
            "source_file": p.name,
            "type": it.get("type"),
            "description": it.get("description", ""),
            "parameter": it.get("parameter"),
            "return_schema": it.get("return_schema"),
            "required_api_keys": it.get("required_api_keys", []),
            "optional_api_keys": it.get("optional_api_keys", []),
            "required_packages": it.get("required_packages", []),
            "timeout": it.get("timeout"),
            "test_examples": it.get("test_examples"),
        }
        if rec["required_api_keys"]:
            gated.append(name)
        if name in records:
            dupes.append(name)
        else:
            records[name] = rec

snapshot = {
    "source": str(TU_SRC),
    "generated_at": __import__("datetime").datetime.now().isoformat(),
    "total_unique": len(records),
    "total_raw": total_raw,
    "tools": list(records.values()),
}
(OUT / "catalog-snapshot.json").write_text(json.dumps(snapshot, ensure_ascii=False), encoding="utf-8")

stats = {
    "total_unique": len(records),
    "total_raw": total_raw,
    "duplicates": dupes,
    "category_count": len(category_counts),
    "category_distribution": dict(category_counts.most_common()),
    "field_coverage": dict(field_counts.most_common()),
    "gated_required_api_keys_count": len(gated),
    "missing_files": missing_files,
}
(OUT / "catalog-stats.json").write_text(json.dumps(stats, ensure_ascii=False, indent=2), encoding="utf-8")

print(f"unique={len(records)} raw={total_raw} categories={len(category_counts)} dupes={len(dupes)} gated={len(gated)}")
print("TOP CATEGORIES:", category_counts.most_common(20))
print("missing_files:", len(missing_files))
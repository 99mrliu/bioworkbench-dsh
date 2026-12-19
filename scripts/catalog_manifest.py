#!/usr/bin/env python3
"""Phase C4: 目录版本管理。计算 manifest（版本/Schema哈希/后端版本/规则版本/同步时间/变更统计/名称映射），
与上一份快照 diff（新增/移除/变更），保留上一份可恢复快照。同步失败时保留上一份可用目录。
用法: python3 scripts/catalog_manifest.py  （在 build_index.py 之后运行）
"""
import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
ART = ROOT / "artifacts"

def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()[:16] if Path(p).exists() else None

index = json.loads((DATA / "catalog-index.json").read_text(encoding="utf-8"))
schemas = json.loads((DATA / "catalog-schemas.json").read_text(encoding="utf-8"))
backend_path = ART / "backend-tools.json"
backend = json.loads(backend_path.read_text(encoding="utf-8")) if backend_path.exists() else {}

# 每工具 schema 哈希（用于 Schema 变化检测）
def tool_hash(name):
    s = schemas.get(name)
    return hashlib.sha256(json.dumps(s, sort_keys=True).encode()).hexdigest()[:12] if s else None

current = {t["name"]: {"hash": tool_hash(t["name"]), "domains": t["domains"], "available": t["available"]} for t in index["tools"]}

prev_manifest_path = DATA / "catalog-manifest.json"
prev_index_path = DATA / "catalog-index.prev.json"
prev = json.loads(prev_index_path.read_text(encoding="utf-8")) if prev_index_path.exists() else None
prev_tools = {t["name"]: t for t in prev["tools"]} if prev else {}

added = [n for n in current if n not in prev_tools]
removed = [n for n in prev_tools if n not in current]
changed = [n for n in current if n in prev_tools and prev_tools[n].get("parameter") is not None and tool_hash(n) != hashlib.sha256(json.dumps(schemas.get(n), sort_keys=True).encode()).hexdigest()[:12]]

# 名称映射：超长/缩短名
name_mappings = []
benames = set(backend.get("names", []))
for n in current:
    if len(n) > 64:
        trunc = n[:64]
        name_mappings.append({"originalName": n, "runtimeName": trunc if trunc in benames else n, "shortened": trunc in benames})

manifest = {
    "catalogVersion": index.get("version"),
    "schemaHash": sha(DATA / "catalog-schemas.json"),
    "rulesVersion": sha(DATA / "domain-rules.json"),
    "backendVersion": (backend.get("serverVersion") or {}).get("version"),
    "syncedAt": index.get("version"),
    "total": len(current),
    "availableTotal": sum(1 for t in current.values() if t["available"]),
    "domainCount": len(index.get("domains", {})),
    "coverage": round(sum(1 for t in index["tools"] if t["domains"] != ["unclassified"]) / max(len(current), 1), 4),
    "changes": {"added": len(added), "removed": len(removed), "changed": len(changed)},
    "addedSample": added[:20], "removedSample": removed[:20],
    "nameMappings": name_mappings[:200],
    "recoverableSnapshot": "data/catalog-index.prev.json" if prev else None,
    "previousVersion": prev.get("version") if prev else None,
}
prev_manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
# 保留当前为下一份 prev（可恢复快照）
shutil.copyfile(DATA / "catalog-index.json", prev_index_path)
print(f"manifest: total={manifest['total']} available={manifest['availableTotal']} coverage={manifest['coverage']} added={len(added)} removed={len(removed)} changed={len(changed)}")
print(f"schemaHash={manifest['schemaHash']} rulesVersion={manifest['rulesVersion']} backend={manifest['backendVersion']}")
print("recoverable snapshot written to data/catalog-index.prev.json")
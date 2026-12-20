#!/bin/bash
set -eu
umask 077
export PATH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin:$PATH"
export TU="${TU:-$HOME/ToolUniverse}"
export RUN_DIR=$(mktemp -d)
cd "$(dirname "$0")"
mkdir -p "$RUN_DIR/exp"
cp *.mjs *.py *.txt tasks.jsonl start-a.sh "$RUN_DIR/exp/"
ln -s "$PWD/../../node_modules" "$RUN_DIR/node_modules"
cd "$RUN_DIR/exp"
echo "Local run: $PWD"
for p in 3107 3108;do if lsof -tiTCP:$p -sTCP:LISTEN >/dev/null;then echo "Port busy $p";exit 1;fi;done
sh start-a.sh "$RUN_DIR" >"$RUN_DIR/3107.log" 2>&1 & a=$!
(cd "$TU";exec dsh --profile bw-v4 --host 127.0.0.1 --port 3108 --no-open) >"$RUN_DIR/3108.log" 2>&1 & b=$!
trap 'kill "$a" "$b" 2>/dev/null || true' EXIT
for p in 3107 3108;do for i in {1..60};do grep -q 'token=' "$RUN_DIR/$p.log" && break;sleep 1;done;done
(cd "$RUN_DIR"; node exp/connect.mjs 3108 >connect.txt;grep -q '连接成功' connect.txt)
node run.mjs --smoke
node extract.mjs
node --input-type=module -e 'import fs from "fs";for(let g of "AB"){let s=JSON.parse(fs.readFileSync("results/group-"+g.toLowerCase()+"/"+g+"smoke.json"));if(!s.tools.length||s.end!=="completed")throw Error("smoke")}'
node run.mjs
node extract.mjs
echo 'Review new traces independently against protocol.md before scoring. Do not reuse previous verdicts.'

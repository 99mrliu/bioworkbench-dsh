#!/bin/bash
set -eu
umask 077
DSH="${DSH:-dsh}"
TU="${TU:?Set TU to your ToolUniverse repository clone}"
PROFILE_A="${PROFILE_A:-exp01-native}"
PROFILE_B="${PROFILE_B:-exp01-bioworkbench}"
PORT_A="${PORT_A:-3107}"
PORT_B="${PORT_B:-3108}"
export DSH TU PROFILE_A PROFILE_B PORT_A PORT_B
export SESSION_ROOT="${SESSION_ROOT:-$HOME/.dsh/sessions}"
export CHROME_PATH="${CHROME_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
export RUN_DIR="$(mktemp -d)"
cd "$(dirname "$0")"
mkdir -p "$RUN_DIR/exp"
cp *.mjs *.py *.txt tasks.jsonl start-a.sh "$RUN_DIR/exp/"
ln -s "$PWD/../../node_modules" "$RUN_DIR/node_modules"
cd "$RUN_DIR/exp"
echo "Local run: $PWD"
for p in "$PORT_A" "$PORT_B"; do if lsof -tiTCP:"$p" -sTCP:LISTEN >/dev/null; then echo "Port busy $p"; exit 1; fi; done
sh start-a.sh "$RUN_DIR" >"$RUN_DIR/$PORT_A.log" 2>&1 & a=$!
(cd "$TU"; "$DSH" --profile "$PROFILE_B" --host 127.0.0.1 --port "$PORT_B" --no-open) >"$RUN_DIR/$PORT_B.log" 2>&1 & b=$!
trap 'kill "$a" "$b" 2>/dev/null || true' EXIT
for p in "$PORT_A" "$PORT_B"; do
  for i in $(seq 1 120); do
    grep -q 'token=' "$RUN_DIR/$p.log" && break
    sleep 1
  done
  grep -q 'token=' "$RUN_DIR/$p.log" || { echo "DSH did not start on port $p"; exit 1; }
done
(cd "$RUN_DIR"; node exp/connect.mjs "$PORT_B" >connect.txt; grep -q '连接成功' connect.txt)
node run.mjs --smoke
node extract.mjs
node --input-type=module -e 'import fs from "fs";for(let g of "AB"){let s=JSON.parse(fs.readFileSync("results/group-"+g.toLowerCase()+"/"+g+"smoke.json"));if(!s.tools.length||s.end!=="completed")throw Error("smoke")}'
node run.mjs
node extract.mjs
echo 'Review new traces independently against protocol.md before scoring. Do not reuse previous verdicts.'

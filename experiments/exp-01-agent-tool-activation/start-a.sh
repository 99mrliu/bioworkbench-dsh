#!/bin/bash
set -eu
DSH="${DSH:-dsh}"
TU="${TU:?Set TU to your ToolUniverse repository clone}"
PROFILE_A="${PROFILE_A:-exp01-native}"
PORT_A="${PORT_A:-3107}"
export TU
printf '%s\n' '- insert:' '    - id: tu-skills' "      name: $PWD/native.mjs" > "$1/native.yml"
cd "$TU"
exec "$DSH" --profile "$PROFILE_A" --patch "$1/native.yml" --host 127.0.0.1 --port "$PORT_A" --no-open

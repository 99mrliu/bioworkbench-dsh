set -eu
export TU="${TU:-$HOME/ToolUniverse}"
printf '%s\n' '- insert:' '    - id: tu-skills' "      name: $PWD/native.mjs" > "$1/native.yml"
cd "$TU"
exec dsh --profile bw-v4-native --patch "$1/native.yml" --host 127.0.0.1 --port 3107 --no-open

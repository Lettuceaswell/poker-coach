#!/bin/sh
# E002b: 6 small unraked turn spots solved tight, LP value vs the theorem bound.   sh run-b.sh <python-with-scipy> [workdir]
PY=${1:-python3}; W=${2:-$(mktemp -d)}; HERE=$(cd "$(dirname "$0")" && pwd); OUT="$HERE/results-b.jsonl"; : > "$OUT"
for s in 41 42 43 44 45 46; do
  sy=$([ $(($s % 2)) -eq 0 ] && echo sym || echo asym)
  STACK=15 TARGET=0.0002 CAP=200000 node "$HERE/export-b.mjs" $s "$W/b$s.json" turn 18 $sy && "$PY" "$HERE/oracle.py" "$W/b$s.json" --lp >> "$OUT"; rm -f "$W/b$s.json"
done
echo done

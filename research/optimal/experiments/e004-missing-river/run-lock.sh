#!/bin/sh
# PROOF run 4 Part A test 2: lock one player on small turns; solver best responses vs the E002 oracle.
#   sh run-lock.sh <python-with-scipy> [workdir]
PY=${1:-python3}; W=${2:-$(mktemp -d)}; HERE=$(cd "$(dirname "$0")" && pwd); OUT="$HERE/results-lock.jsonl"; : > "$OUT"
O="$HERE/../e002-turn-flop/oracle.py"
go() { node "$HERE/export-lock.mjs" "$@" && "$PY" "$O" "$2" >> "$OUT"; rm -f "$2"; }
go 2 "$W/k2.json" 40 sym short all
go 4 "$W/k4.json" 40 sym short turn
go 1 "$W/k1.json" 40 asym random all
go 3 "$W/k3.json" 40 asym random turn
go 5 "$W/k5.json" 40 asym random all rake
go 6 "$W/k6.json" 40 sym short all rake
echo done

#!/bin/sh
# E001: app river solver vs an independent exact oracle.   sh run.sh <python-with-scipy> [workdir]
# Writes results.jsonl next to this script. 16 unraked spots (LP value + independent BR), 10 raked (independent BR).
PY=${1:-python3}; W=${2:-$(mktemp -d)}; HERE=$(dirname "$0"); : > "$HERE/results.jsonl"
for s in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16; do
  n=$([ $s -gt 15 ] && echo 300 || echo 120)   # one 300-combo spot; bigger LPs take HiGHS many minutes
  node "$HERE/export.mjs" $s "$W/u$s.json" $n >/dev/null && "$PY" "$HERE/oracle.py" "$W/u$s.json" >> "$HERE/results.jsonl"
done
for s in 101 102 103 104 105 106 107 108 109 110; do
  node "$HERE/export.mjs" $s "$W/r$s.json" 120 rake >/dev/null && "$PY" "$HERE/oracle.py" "$W/r$s.json" >> "$HERE/results.jsonl"
done

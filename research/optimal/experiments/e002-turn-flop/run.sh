#!/bin/sh
# E002: app turn and depth-limited flop solver vs an independent oracle.   sh run.sh <python-with-scipy> [workdir]
# Even seeds: three of a suit on the board + suit-symmetric ranges (the solver's isomorphism shortcut is on).
# Odd seeds: two of a suit + random (non-symmetric) ranges.
PY=${1:-python3}; W=${2:-$(mktemp -d)}; HERE=$(cd "$(dirname "$0")" && pwd); OUT="$HERE/results.jsonl"; : > "$OUT"
sym() { [ $(($1 % 2)) -eq 0 ] && echo sym || echo asym; }
for s in 1 2 3 4 5 6 7 8; do node "$HERE/export.mjs" $s "$W/t$s.json" turn 80 $(sym $s) && "$PY" "$HERE/oracle.py" "$W/t$s.json" >> "$OUT"; rm -f "$W/t$s.json"; done
for s in 101 102 103 104; do node "$HERE/export.mjs" $s "$W/t$s.json" turn 80 $(sym $s) rake && "$PY" "$HERE/oracle.py" "$W/t$s.json" >> "$OUT"; rm -f "$W/t$s.json"; done
for s in 21 22 23 24 25 26; do node "$HERE/export.mjs" $s "$W/f$s.json" flop 40 $(sym $s) && "$PY" "$HERE/oracle.py" "$W/f$s.json" >> "$OUT"; rm -f "$W/f$s.json"; done
for s in 121 122; do node "$HERE/export.mjs" $s "$W/f$s.json" flop 40 $(sym $s) rake && "$PY" "$HERE/oracle.py" "$W/f$s.json" >> "$OUT"; rm -f "$W/f$s.json"; done
for s in 31 32 33 34; do node "$HERE/export.mjs" $s "$W/l$s.json" turn 16 $(sym $s) && "$PY" "$HERE/oracle.py" "$W/l$s.json" --lp >> "$OUT"; rm -f "$W/l$s.json"; done
echo done

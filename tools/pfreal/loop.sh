#!/bin/bash
# Measure -> fit -> solve -> average the ranges -> measure again, until the preflop answer stops moving. Resumable per step.
#   tools/pfreal/loop.sh <work dir> <first round> <last round>     (round 1's measurement must exist in <work dir>/r1)
set -eu
cd "$(dirname "$0")/../.."; W=$1; T=13
gcc -O3 -march=native -pthread tools/pfreal/solve.c -lm -o $W/solve
[ -f $W/m0.bin ] || cp data/preflop-8.bin $W/m0.bin
for ((k=$2; k<=$3; k++)); do p=$((k-1)); echo "== round $k $(date +%T)"
  if [ ! -f $W/t$k.done ]; then prev=""; [ $k -gt 1 ] && prev="--prev $W/t$p.json --damp 0.5"
    node tools/pfreal/fit.mjs --in $W/r$k --out $W/t$k.json --threads $T --river $W/river.json $prev | cut -c1-200; touch $W/t$k.done; fi
  if [ ! -f $W/s$k.bin ]; then node tools/pfreal/export.mjs $W/t$k.json $W/g.game; $W/solve run $W/g.game data/eq169.bin 150 $k $T $W/s$k; rm $W/g.game; fi
  a=data/preflop-8.bin; [ $k -gt 1 ] && a=$W/s$p.bin; node tools/pfreal/compare.mjs $a $W/s$k.bin
  [ -f $W/m$k.bin ] || node tools/pfreal/mix.mjs $W/m$p.bin $W/s$k.bin 0.5 $W/m$k.bin
  n=$((k+1)); off=$(node -p "((.5+$k*.37)%1).toFixed(2)")
  node tools/pfreal/measure.mjs --bin $W/m$k.bin --out $W/r$n --spots 26 --add 'BTN|CO|1,BTN|MP|1,CO|UTG1|1,BTN|SB|1' --flops 22 --offset $off --ms 50000 --target 1.0 --workers $T
done; echo "== loop done $(date +%T)"

#!/bin/bash
# Finish the vs-this-table file after the poker-r7-pool-sN units end: merge the seeds (visit-weighted), write
# data/preflop-8-pool.{bin,vis}, pack .gz, decode-check against buildPoolTree(8), print the spot table, append to the log.
#   tools/pool-finish.sh [outdir=/tmp/r7-pool] [seeds="1 2 3 4 5 6 7 8"]   (run on cores 2-7,14-15 only)
set -e
cd "$(dirname "$0")/.."
OUT=${1:-/tmp/r7-pool}
SEEDS=${2:-$(ls $OUT/seed*.rows 2>/dev/null | sed 's/.*seed\([0-9]*\)\.rows/\1/' | sort -n | tr '\n' ' ')}
P=${POOL_P:-$(sed -n 's/.*chosen p \([0-9.]*\).*/\1/p' $OUT/tune.log 2>/dev/null | head -1)}
export POOL_P=${P:-0.7}
if systemctl --user is-active --quiet 'poker-r7-pool-s*' 2>/dev/null; then echo "poker-r7-pool units still running"; exit 3; fi
for s in $SEEDS; do grep -q '^done' $OUT/seed$s.log || echo "warning: seed $s log has no 'done' (using its last checkpoint)"; done
taskset -c 2-7,14-15 node tools/solve-pool.js merge $OUT $SEEDS
node -e "
const fs=require('fs'),z=require('zlib');
for (const e of ['bin','vis']) { const f='data/preflop-8-pool.'+e; const gz=z.gzipSync(fs.readFileSync(f),{level:9}); fs.writeFileSync(f+'.gz',gz); console.log(f, fs.statSync(f).size,'->',gz.length); }"
taskset -c 2-7,14-15 node tools/run7-poolsolve-test.js --data | tee -a /tmp/r7-pool-finish-test.txt | tail -12
taskset -c 2-7,14-15 node tools/pool-spots.js --json /tmp/r7-pool-spots.json | tee /tmp/r7-pool-spots.txt
{ echo; echo "finish $(date -Is): seeds $SEEDS, p $POOL_P"; echo "gz sizes: $(stat -c '%n %s' data/preflop-8-pool.bin.gz data/preflop-8-pool.vis.gz | tr '\n' ';')"; echo "spot table:"; cat /tmp/r7-pool-spots.txt; } >> data/preflop-8-pool.log
[ -f $OUT/tune.log ] && { echo "tune:"; cat $OUT/tune.log; } >> data/preflop-8-pool.log
echo finished

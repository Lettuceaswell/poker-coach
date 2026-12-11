#!/bin/bash
# HEAL A-POOLSOLVE overnight launch: 6 seeds of tools/solve-pool.js (limp lock on, rake 5% cap 6 BB, p 0.9) on cores 8-13,
# then a finisher unit that waits for them and merges into $OUT/final (never data/).
#   tools/heal/poolsolve-launch.sh <minutes> [out=lanes/heal/A-POOLSOLVE/out]
set -e
cd "$(dirname "$0")/../.."
W=$PWD; MIN=${1:?minutes}; OUT=${2:-$W/out}; SEEDS="201 202 203 204 205 206"
mkdir -p $OUT/run $OUT/final
i=8
for s in $SEEDS; do
  systemd-run --user --unit=heal-poolsolve-s$s --collect --working-directory=$W \
    --setenv=POOL_P=0.9 --setenv=POOL_RAKE_CAP=6 --setenv=POOL_LIMPLOCK=1 -p MemoryMax=2500M \
    taskset -c $i /usr/bin/node tools/solve-pool.js run $MIN $s $OUT/run
  i=$((i+1))
done
systemd-run --user --unit=heal-poolsolve-finish --collect --working-directory=$W \
  --setenv=POOL_P=0.9 --setenv=POOL_RAKE_CAP=6 --setenv=POOL_LIMPLOCK=1 --setenv=POOL_OUT=$OUT/final -p MemoryMax=6G \
  /bin/bash -c "sleep 120; while systemctl --user is-active --quiet 'heal-poolsolve-s2*'; do sleep 60; done; taskset -c 8-13 /usr/bin/node tools/solve-pool.js merge $OUT/run $SEEDS > $OUT/final/merge.txt 2>&1 && echo merged \$(date -Is) >> $OUT/final/merge.txt"
echo "launched $(date -Is): seeds $SEEDS, $MIN min, out $OUT"

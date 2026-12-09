#!/bin/bash
# Launch flop-library runners as systemd user units, one per core. Usage: tools/solve9/launch.sh <core>...
# Each unit: Nice 19, MemoryMax 800M, pinned to one core, hard stop at 04:45 (RuntimeMaxSec), runner deadline 04:40.
cd "$(dirname "$0")/../.." || exit 1
end=$(date -d 'today 04:45' +%s); now=$(date +%s); [ "$end" -lt "$now" ] && end=$(date -d 'tomorrow 04:45' +%s)
for c in "$@"; do
  systemd-run --user --unit=poker-solve9-r$c -p Nice=19 -p MemoryMax=800M -p RuntimeMaxSec=$((end - now)) \
    --working-directory="$PWD" taskset -c "$c" /usr/bin/node tools/solve9/run.js --plan tools/solve9/plan.json \
    --runner "$c" --deadline 04:40 --secs 100 --target 0.3
done

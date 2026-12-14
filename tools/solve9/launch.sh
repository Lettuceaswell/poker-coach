#!/bin/bash
# Launch flop-library runners as systemd user units, one per core. Usage: tools/solve9/launch.sh <core>...
# Each unit: Nice 19, MemoryMax 800M, pinned to one core, hard stop at 06:05 (RuntimeMaxSec), runner deadline 06:00.
# (rake-night 2026-12-14; solve9 2026-12-09 used 04:45 / 04:40.)
cd "$(dirname "$0")/../.." || exit 1
end=$(date -d 'today 06:05' +%s); now=$(date +%s); [ "$end" -lt "$now" ] && end=$(date -d 'tomorrow 06:05' +%s)
for c in "$@"; do
  systemd-run --user --unit=poker-rake-r$c -p Nice=19 -p MemoryMax=800M -p RuntimeMaxSec=$((end - now)) \
    --working-directory="$PWD" taskset -c "$c" /usr/bin/node tools/solve9/run.js --plan tools/solve9/plan.json \
    --runner "$c" --deadline 06:00 --secs 100 --target 0.3
done

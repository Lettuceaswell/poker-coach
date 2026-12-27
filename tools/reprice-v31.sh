#!/usr/bin/env bash
# Re-price every stored HEADS-UP TURN after PRICE_VERSION 4 (gauge v31-exactturn: worked out in full). Every other spot keeps its record byte for byte.
# Run in a snapshot (git worktree) of the commit that holds the new engine:
#   systemd-run --user --unit=pc-reprice31 -p WorkingDirectory=$SNAP bash tools/reprice-v31.sh
set -u; export PART=turn2; cd "$(dirname "$0")/.."; L=reprice-logs; W=${WORKERS:-4}; mkdir -p $L/before; cp data/*.json js/rung-value.js $L/before/
step() { local n=$1 t=$(date +%s); shift; "$@" > $L/$n.log 2>&1; echo "$(date +%T) $n rc=$? $(( $(date +%s) - t ))s" | tee -a $L/run.log; }
OLD=$(node -e "const d=JSON.parse(require('fs').readFileSync('data/club-post-lessons.json'));process.stdout.write(d.model.slice(8))")
NEW=$(node -e "import('./js/model.js').then(m=>process.stdout.write(m.MODEL_HASH))"); echo "$OLD -> $NEW" | tee -a $L/run.log
sed -i "s/$OLD/$NEW/g" data/club-post-lessons.json data/club-lessons.json data/winrate.json data/pool-check.json js/rung-value.js
step split node tools/merge-v26.mjs split
step items node tools/build-club-post-items.js &
step drills node tools/build-club-drills.js --reprice --workers $W
step checkup node tools/build-club-drills.js --reprice --workers $W --out data/checkup-spots.json
wait
step reads node tools/add-drill-reads.mjs data/postflop-club-drills.json data/checkup-spots.json
step merge node tools/merge-v26.mjs merge $L/before
step shallow node tools/reasons-v2/withhold-shallow.mjs
step dep node tools/mark-rated-dep.mjs --jobs $W
step rate node tools/rate-spots.js
step reasons node tools/heal/bake-reasons.js
step rebuild node tools/heal/rebuild-all-data.js --check
step invariant node tools/heal/data-invariant-test.js
step diff node tools/reprice-diff.mjs $L/before $L/diff.json
echo done >> $L/run.log

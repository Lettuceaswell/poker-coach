#!/usr/bin/env bash
# Re-price every stored "vs this table" answer after PRICE_VERSION 2 (gauge v24-onepair: his later streets inside the rollout look one step ahead).
# bots.js did not change, so the files that hold paired bot sims (no engine price in them: club-post-lessons, club-lessons, winrate, pool-check,
# rung-value) keep their numbers and only get the new stamp. Run in a snapshot of one commit, as tools/reprice-all.sh explains:
#   systemd-run --user --unit=yc-reprice --working-directory=$SNAP bash tools/reprice-v24.sh
set -u; cd "$(dirname "$0")/.."; L=reprice-logs; W=${WORKERS:-10}; mkdir -p $L/before; cp data/*.json js/rung-value.js $L/before/
step() { local n=$1 t=$(date +%s); shift; "$@" > $L/$n.log 2>&1; echo "$(date +%T) $n rc=$? $(( $(date +%s) - t ))s" | tee -a $L/run.log; }
OLD=$(node -e "const d=JSON.parse(require('fs').readFileSync('data/club-post-lessons.json'));process.stdout.write(d.model.slice(8))")
NEW=$(node -e "import('./js/model.js').then(m=>process.stdout.write(m.MODEL_HASH))"); echo "$OLD -> $NEW" | tee -a $L/run.log
sed -i "s/$OLD/$NEW/g" data/club-post-lessons.json data/club-lessons.json data/winrate.json data/pool-check.json js/rung-value.js
step items node tools/build-club-post-items.js & 
step drills node tools/build-club-drills.js --reprice --workers $W
step checkup node tools/build-club-drills.js --reprice --workers $W --out data/checkup-spots.json
wait
step reads node tools/add-drill-reads.mjs data/postflop-club-drills.json data/checkup-spots.json
step shallow node tools/reasons-v2/withhold-shallow.mjs
step dep node tools/mark-rated-dep.mjs --jobs $W
step rate node tools/rate-spots.js
step reasons node tools/heal/bake-reasons.js
step rebuild node tools/heal/rebuild-all-data.js --check
step invariant node tools/heal/data-invariant-test.js
step diff node tools/reprice-diff.mjs $L/before $L/diff.json
echo done >> $L/run.log

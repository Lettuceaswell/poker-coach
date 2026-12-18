#!/usr/bin/env bash
# Re-price every baked "vs this table" file on the model the tree runs (js/model.js MODEL). DECISIONS D14, D15, D16, D27.
# Run it in a snapshot of one commit (never the live worktree: workers load code as they start), as a systemd unit:
#   SNAP=~/.cache/pc-reprice-v9; git archive <commit> | tar -x -C $SNAP; ln -s <repo>/node_modules $SNAP/node_modules
#   ln -s <repo>/data/eq169.bin $SNAP/data/eq169.bin
#   systemd-run --user --unit=reprice-v9 -p Nice=19 -p MemoryMax=6G --working-directory=$SNAP bash tools/reprice-all.sh
#   wait: systemctl --user is-active reprice-v9 ; log: $SNAP/reprice-logs/run.log
# Files (all stamped model = MODEL): data/postflop-club-drills.json and data/checkup-spots.json (--reprice: same spots, every
# price on K=5 seeds, tools/multiseed-price.js), data/club-post-items.json (full Ladder re-price, 5 seeds), data/pool-check.json,
# data/club-post-lessons.json (six rungs, paired sim, same seeds; tools/reprice-merge.mjs keeps the old numbers as passes),
# data/club-lessons.json (6 BB cap), js/rung-value.js; then reads, Decider reasons, the gates, and E013 on the new model.
# At most 7 busy workers at once (another solver job shares the machine).
set -u
cd "$(dirname "$0")/.."
L=reprice-logs; mkdir -p "$L"
log() { echo "$(date '+%F %T') $*" | tee -a "$L/run.log"; }
step() { local name=$1; shift; local t0=$(date +%s); log "start $name: $*"; "$@" > "$L/$name.log" 2>&1; local rc=$?; log "end   $name rc=$rc $(( $(date +%s) - t0 ))s"; return $rc; }
MODEL=$(node -e "import('./js/model.js').then(m=>process.stdout.write(m.MODEL))")
log "re-price on $MODEL at $(cat COMMIT 2>/dev/null || echo '?')"
mkdir -p "$L/before"; cp data/postflop-club-drills.json data/checkup-spots.json data/club-post-items.json data/club-post-lessons.json data/club-lessons.json data/pool-check.json js/rung-value.js "$L/before/"

# phase 1: the Ladder items (one thread, ~45 min) beside the drills (6 workers), then the check-up (6 workers)
step items node tools/build-club-post-items.js & ITEMS=$!
step drills node tools/build-club-drills.js --reprice --workers 6
step checkup node tools/build-club-drills.js --reprice --workers 6 --out data/checkup-spots.json
wait $ITEMS; log "items done"
# phase 2: pool realism check (2 seeds) beside the six preflop lessons (one worker each)
step poolcheck node tools/pool-check-r8.js & PC=$!
step clublessons node tools/club-lessons.js --hands 60000
wait $PC
# phase 3: the six postflop Ladder rungs, then the merge (old numbers kept as passes) and the rung values
mkdir -p data/club-post-passes
step postlessons node tools/club-post-lessons.js --hands 300000 --min 150000 --workers 7 --out data/club-post-passes/v9.json \
  --only club-post-fold-river,club-post-no-bluff-station,club-post-thin-value,club-post-mw-cbet,club-post-call-maniac,club-post-pot-control
step merge node tools/reprice-merge.mjs data/club-post-passes/v9.json "$L/before/club-lessons.json" v9
# phase 4: reads + Decider reasons from the stored prices, then the gates
step reads node tools/add-drill-reads.mjs data/postflop-club-drills.json data/checkup-spots.json
step reasons node tools/heal/bake-reasons.js
step invariant node tools/heal/data-invariant-test.js
step reasonscheck node tools/heal/bake-reasons.js --check
step drillstest node tools/run8-drills-test.js --part data
step lessonstest node tools/run7-lessons-test.js --part data
step laddertest node tools/run8-ladder-test.js --part data
step ledgertest node tools/heal/ledger-test.js
# phase 5: E013 under this model (39 pool variants x 114 Ladder spots), 6 slices in parallel, then its analysis
E=research/optimal/experiments/e013-model-risk
rm -rf "$E/out"; log "start e013"
for r in "0 7" "7 14" "14 20" "20 26" "26 33" "33 39"; do set -- $r; (cd "$E" && node run.mjs run "$1" "$2" > "../../../../$L/e013-$1.log" 2>&1) & done
wait; log "end   e013"
cp "$E/results.jsonl" "$L/before/e013-results.jsonl"; cp "$E/summary.json" "$L/before/e013-summary.json"
cat "$E"/out/*.jsonl > "$E/results.jsonl"
step e013analyse bash -c "cd $E && python3 analyse.py"
cp "$E/results.jsonl" "$E/results-v9.jsonl"; cp "$E/summary.json" "$E/summary-v9.json"
cp "$L/before/e013-results.jsonl" "$E/results.jsonl"; cp "$L/before/e013-summary.json" "$E/summary.json"
step diff node tools/reprice-diff.mjs "$L/before" "$L/diff.json"
log "all done"

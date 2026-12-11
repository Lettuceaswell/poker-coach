#!/bin/bash
# A-SHIP2 gates: every tools/heal test, the LOG.md tests, solve9 accept + lib-test, table-shots. Usage: gates.sh <tag>
cd /home/lettuceaswell/Projects/poker-coach/lanes/heal/A-SHIP2
L=heal/A-SHIP2/runs/gates-$1; mkdir -p $L; out=$L/summary.txt; : > $out
run() { local n=$1; shift; local s=$(date +%s); timeout 2400 "$@" > $L/$n.log 2>&1; local rc=$?; echo "$n exit $rc $(( $(date +%s)-s ))s :: $(grep -v '^\s*$' $L/$n.log | tail -1 | cut -c1-220)" >> $out; }
for t in tools/heal/*-test.js; do run heal-$(basename $t .js) node $t; done
for t in coach-test coach-test-limp replay-explain-test r1-grading-test calib-verdict-test run7-answers-test run7-pool-test pool-answer-browser-test run6-today-test concepts-test; do run $t node tools/$t.js; done
run run7-poolsolve-test node tools/run7-poolsolve-test.js --data
for t in br robust grade small ladder proof brute gauge-sim gaugeui drills; do run run8-$t-test node tools/run8-$t-test.js; done
run run8-table-test node tools/run8-table-test.js --shots /tmp/ship2-r8-table-$1
run solve9-accept node tools/solve9/accept.js
run solve9-lib-test node tools/solve9/lib-test.js
git checkout -- data/club-flop-lib/manifest.json tools/solve9/rejects.json
run table-shots node tools/table-shots.js
echo DONE >> $out

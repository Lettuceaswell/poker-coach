#!/bin/bash
cd /home/lettuceaswell/Projects/poker-coach/lanes/heal/A-SHIP2
L=heal/A-SHIP2/runs/sendback; mkdir -p $L; out=$L/summary.txt; : > $out
run() { local n=$1; shift; local s=$(date +%s); timeout 2400 "$@" > $L/$n.log 2>&1; local rc=$?; echo "$n exit $rc $(( $(date +%s)-s ))s :: $(grep -v '^\s*$' $L/$n.log | tail -1 | cut -c1-200)" >> $out; }
for t in tools/heal/*-test.js; do run heal-$(basename $t .js) node $t; done
run run7-answers-test node tools/run7-answers-test.js
run run8-small-test node tools/run8-small-test.js
run pool-answer-browser-test node tools/pool-answer-browser-test.js
run table-shots node tools/table-shots.js
echo DONE >> $out

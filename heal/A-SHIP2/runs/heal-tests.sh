#!/bin/bash
cd /home/lettuceaswell/Projects/poker-coach/lanes/heal/A-SHIP2
out=heal/A-SHIP2/runs/heal-tests-$1.txt; : > $out
for t in tools/heal/*-test.js; do s=$(date +%s); timeout 1500 node $t > /tmp/ship2-$(basename $t).log 2>&1; rc=$?; echo "$(basename $t) exit $rc $(( $(date +%s)-s ))s :: $(tail -1 /tmp/ship2-$(basename $t).log | cut -c1-200)" >> $out; done
echo DONE >> $out

#!/bin/bash
cd /home/lettuceaswell/Projects/poker-coach/lanes/heal/A-SHIP2
s=$(date +%s); V8_WORKERS=8 node tools/score/v8/app-score-v8.js --root $PWD --json heal/A-SHIP2/runs/paired.json --only soundness --sub paired > heal/A-SHIP2/runs/paired.txt 2>&1; echo "paired exit $? $(( $(date +%s)-s ))s" >> heal/A-SHIP2/runs/paired.txt
bash heal/A-SHIP2/runs/gates.sh pre

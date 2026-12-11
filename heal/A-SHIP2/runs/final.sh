#!/bin/bash
cd /home/lettuceaswell/Projects/poker-coach/lanes/heal/A-SHIP2
s=$(date +%s); V8_WORKERS=12 node tools/score/v8/app-score-v8.js --root $PWD --json heal/A-SHIP2/runs/paired-final.json --only soundness --sub paired > heal/A-SHIP2/runs/paired-final.txt 2>&1; echo "paired exit $? $(( $(date +%s)-s ))s" >> heal/A-SHIP2/runs/paired-final.txt
bash heal/A-SHIP2/runs/gates.sh final

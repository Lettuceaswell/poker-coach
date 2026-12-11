#!/bin/bash
# A-SHIP2 re-price on the merged river model (cc53ccf2): drills re-price, then the full ClubWPT items build.
cd /home/lettuceaswell/Projects/poker-coach/lanes/heal/A-SHIP2
L=heal/A-SHIP2/runs
s=$(date +%s); node tools/build-club-drills.js --reprice --workers 8 > $L/reprice-drills.txt 2>&1; echo "drills exit $? $(( $(date +%s)-s ))s" >> $L/reprice-status.txt
s=$(date +%s); node tools/build-club-post-items.js > $L/reprice-items.txt 2>&1; echo "items exit $? $(( $(date +%s)-s ))s" >> $L/reprice-status.txt
echo DONE >> $L/reprice-status.txt

#!/bin/bash
# A-SHIP2 Ladder paired sim: the six ClubWPT postflop rungs on CLUB_MODEL_VERSION 7 (A-RIVER), 6 BB cap, 300k hands each, seeds 9200000+
cd /home/lettuceaswell/Projects/poker-coach/lanes/heal/A-SHIP2
while systemctl --user is-active --quiet heal-ship2-reprice; do sleep 20; done
s=$(date +%s); node tools/club-post-lessons.js --workers 8 --only club-post-fold-river,club-post-no-bluff-station,club-post-thin-value,club-post-mw-cbet,club-post-call-maniac,club-post-pot-control --out data/club-post-passes/heal-a-ship2.json > heal/A-SHIP2/runs/ladder-sim.txt 2>&1
echo "ladder exit $? $(( $(date +%s)-s ))s" >> heal/A-SHIP2/runs/ladder-sim.txt

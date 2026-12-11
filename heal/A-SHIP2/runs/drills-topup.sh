#!/bin/bash
# A-SHIP2: the re-price dropped 15 spots (253 -> 238 < the 240 floor); a --merge harvest at fresh seeds 9600000+ tops the library up.
cd /home/lettuceaswell/Projects/poker-coach/lanes/heal/A-SHIP2
node tools/build-club-drills.js --hands 1200 --workers 8 --target 24 --seed 9600000 --only club-post-call-maniac,club-post-pot-control,club-post-fold-river --merge data/postflop-club-drills.json > heal/A-SHIP2/runs/drills-topup.txt 2>&1; echo "harvest exit $?" >> heal/A-SHIP2/runs/drills-topup.txt
node tools/add-drill-reads.mjs >> heal/A-SHIP2/runs/drills-topup.txt 2>&1; echo "reads exit $?" >> heal/A-SHIP2/runs/drills-topup.txt
node tools/heal/bake-reasons.js >> heal/A-SHIP2/runs/drills-topup.txt 2>&1; echo "bake exit $?" >> heal/A-SHIP2/runs/drills-topup.txt
echo DONE >> heal/A-SHIP2/runs/drills-topup.txt

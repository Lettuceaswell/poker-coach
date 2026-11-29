#!/bin/bash
# Run 4 calibration units, sequential, cheapest table first. Launched under taskset -c 10-13, SOLVE_N0=100.
# 150 s flops, 11 flops/spot, 4 workers. 3p: 2 rounds damp 0.5; 4p/5p: 1 round damp 1.
cd /home/lettuceaswell/Projects/poker-zenith4
C="--flop-ms 150000 --flops 11 --workers 4 --min-iters 100 --hu-minutes 1"
node tools/calib/run.js --players 3 --rounds 2 --minutes 5  --damp 0.5 $C --out data/calib/r4n3
node tools/calib/run.js --players 4 --rounds 1 --minutes 15 --damp 1   $C --out data/calib/r4n4
node tools/calib/run.js --players 5 --rounds 1 --minutes 30 --damp 1   $C --out data/calib/r4n5

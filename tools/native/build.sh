#!/bin/sh
# Build the native solver core. -ffp-contract=off: no fused multiply-add, so every float matches the JS solver.
cd "$(dirname "$0")" && mkdir -p .gen && cc -O3 -march=native -ffp-contract=off -fno-fast-math -pthread -Wall -Wextra -o .gen/solve solve.c -lm

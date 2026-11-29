#!/bin/sh
# Rebuild wasm/kernels.wasm from wasm/kernels.ts (AssemblyScript, devDependency).
cd "$(dirname "$0")/.." && npx asc wasm/kernels.ts -O3 --enable simd --importMemory --initialMemory 1 \
  --runtime stub --noAssert --use abort= -o wasm/kernels.wasm && ls -l wasm/kernels.wasm

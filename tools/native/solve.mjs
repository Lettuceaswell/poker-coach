// solveNative(input, opts): one solve on the native core, returned as the part of the JS solver's API a library
// file needs (actionsAt, strategyTable, strategyAt on the solve's first street, plus exploitability and NashConv).
// The tree, the strategy-table code and the suit mapping are the JS solver's own; only the passes run natively.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { internals, exportTree, ACT } from './tree.mjs';

const BIN = path.join(path.dirname(fileURLToPath(import.meta.url)), '.gen/solve');

/**
 * opts: { threads = 14, target = 0.5 (% of pot, mean gain), gainTarget = -1 (stop on the larger player's gain, D3), maxIters = 2000, check = 10, secs = 3600, dir = os.tmpdir(), onCheck }
 * Returns { actionsAt, strategyTable, strategyAt, exploit, nashConv, maxGain, evs, iterations, secs, exportSecs, checks, rssGB, arenaGB }.
 */
export async function solveNative(input, opts = {}) {
  if (!fs.existsSync(BIN)) throw new Error('native core not built: run tools/native/build.sh');
  const { threads = 14, target = 0.5, gainTarget = -1, maxIters = 2000, check = 10, secs = 3600, dir = os.tmpdir(), onCheck } = opts;
  const I = await internals();
  const tag = `${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
  const tree = path.join(dir, `native-tree-${tag}.bin`), out = path.join(dir, `native-out-${tag}.bin`);
  const t0 = Date.now();
  try {
    const { ctx, nodes, stats } = await exportTree(input, tree, { maxIters });
    const exportSecs = (Date.now() - t0) / 1000;
    const checks = [];
    const res = await new Promise((resolve, reject) => {
      const ch = spawn(BIN, [tree, '--threads', String(threads), '--iters', String(maxIters), '--check', String(check), '--target', String(target), '--gain-target', String(gainTarget), '--secs', String(secs), '--out', out], { stdio: ['ignore', 'pipe', 'pipe'] });
      let so = '', se = '';
      ch.stdout.on('data', d => { so += d; });
      ch.stderr.on('data', d => {
        se += d;
        let i;
        while ((i = se.indexOf('\n')) >= 0) {
          const line = se.slice(0, i); se = se.slice(i + 1);
          try { const j = JSON.parse(line); if (j.it) { checks.push([+j.secs.toFixed(1), j.it, +j.exploit.toFixed(4), +j.gain.toFixed(4)]); if (onCheck) onCheck(j); } } catch { /* not a JSON line */ }
        }
      });
      ch.on('error', reject);
      ch.on('close', code => { if (code !== 0) reject(new Error(`native core exit ${code}: ${se.slice(-300)}`)); else resolve(JSON.parse(so)); });
    });
    // Hand the first street's strategy sums to the JS tree, in the order the core wrote them.
    const buf = fs.readFileSync(out);
    let off = 0;
    for (const n of nodes) {
      if (n.t !== ACT || n.board.length !== ctx.rootStreet) continue;
      const len = n.actions.length * ctx.n[n.player];
      n.sum = new Float32Array(buf.buffer, buf.byteOffset + off, len); off += len * 4;
    }
    if (off !== buf.length) throw new Error(`native: strategy file is ${buf.length} bytes, the tree expects ${off}`);
    const api = I.makeApi(ctx);
    const first = (p) => { if (api.nodeInfo(p).board.length !== ctx.rootStreet) throw new Error('native: only first-street strategies are returned'); return p; };
    return {
      actionsAt: p => api.actionsAt(first(p)),
      strategyTable: p => api.strategyTable(first(p)),
      strategyAt: (p, combo) => api.strategyAt(first(p), combo),
      exploit: res.exploit,
      nashConv: (res.br[0] - res.evs[0] + res.br[1] - res.evs[1]) / ctx.rootPot * 100,
      maxGain: Math.max(res.br[0] - res.evs[0], res.br[1] - res.evs[1]) / ctx.rootPot * 100,
      evs: res.evs, iterations: res.it, secs: res.secs, exportSecs, checks, rssGB: res.rssGB, arenaGB: res.arenaGB, threads: res.threads, stats,
    };
  } finally { fs.rmSync(tree, { force: true }); fs.rmSync(out, { force: true }); }
}

// How often each heads-up flop line reaches the hero at a ClubWPT table (pool bots), with the hero playing the
// Balanced 8-max preflop strategy while the hand stays on the tree (bot logic once it leaves the tree).
//   node tools/solve9/line-freq.js --hands 40000 --seed 7 [--json tools/solve9/line-freq.json]
// Reads js/engine.js and js/bots.js (no edits). Counts only flops where exactly the hero and one opponent are in.
import fs from 'node:fs';
import { Game } from '../../js/engine.js';
import { makeBot, decide } from '../../js/bots.js';
import { treeFor, handClass, strategyAt } from '../../js/coach.js';
import * as C from '../score/v7/pool-config.js';
import { mulberry32 } from '../pool-stats.js';
import { NAMES, loadPreflop8, lineName, loadPool8 } from './lines8.js';
// --pool-tree: walk the limp-aware pool tree (js/preflop-pool.js, one limper) instead of the Balanced tree, so open-limp
// lines are tracked ('l' = the limp-entering call). The hero plays Balanced preflop-8 at base nodes (ids preserved) and
// the pool strategy at limp-extension nodes. Rake is pool-config's (C.RAKE), which only changes bot stacks, not lines.

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const HANDS = +arg('hands', 40000), SEED = +arg('seed', 7);
const POOLTREE = process.argv.includes('--pool-tree');
const rng = mulberry32(SEED), strat = loadPreflop8(), BB = 10;
const baseTree = treeFor(8), POOL = POOLTREE ? loadPool8() : null, tree = POOLTREE ? POOL.tree : baseTree;
const baseCount = baseTree.nodes.length;
// pool row share (full row, file order)
function poolMix(node, cls) {
  const off = POOL.strat.offsets[node.id], k = node.acts.length, d = POOL.strat.data;
  let sum = 0; for (let i = 0; i < k; i++) sum += d[off + cls * k + i];
  return node.acts.map((_, i) => (sum ? d[off + cls * k + i] / sum : 1 / k));
}
const g = new Game({ sb: 5, bb: 10, rng, rake: { pct: C.RAKE.pct, capBB: C.RAKE.capBB } });
let taken = new Set();
for (let i = 0; i < 8; i++) g.addPlayer({ ...(i === 0 ? { name: 'Hero', isHero: true } : makeBot(taken, rng, { pool: 'clubwpt' })), stack: 1000 });
const H = 0, count = new Map(); let huFlops = 0, heroFlops = 0, offTree = 0;
const offWhy = new Map();
for (let h = 0; h < HANDS; h++) {
  if (h > 0 && h % 250 === 0) { taken = new Set(); g.players.forEach((p, i) => { if (i === H) return; const b = makeBot(taken, rng, { pool: 'clubwpt' }); p.persona = b.persona; p.name = b.name; p.pool = 'clubwpt'; }); }
  for (const p of g.players) p.stack = 1000;
  g.startHand();
  let node = tree.nodes[0], on = true; const acts = [];
  const labels = g.positions();
  let counted = false;
  while (!g.handOver) {
    const s = g.toAct;
    if (g.street === 'preflop') {
      const pos = NAMES.indexOf(labels[s]);
      let d;
      if (on && !node.term && node.p === pos && s === H) {
        const cls = handClass(g.players[H].cards);
        let a;
        if (POOLTREE && node.id >= baseCount) {
          const mix = poolMix(node, cls);
          let r = rng(), ai = 0; for (; ai < mix.length - 1; ai++) { r -= mix[ai]; if (r <= 0) break; }
          a = node.acts[ai];
        } else {
          const bn = baseTree.nodes[node.id];
          const mix = strategyAt(strat, bn, cls);
          let r = rng(), ai = 0; for (; ai < mix.length - 1; ai++) { r -= mix[ai]; if (r <= 0) break; }
          a = bn.acts[ai];
        }
        d = a.t === 'f' ? { type: 'fold' } : a.t === 'c' ? { type: 'call' } : { type: 'raise', to: Math.round(a.to * BB) };
      } else d = s === H ? decide(g, s, rng) : decide(g, s, rng);
      const before = g.history.length;
      g.act(d.type, d.to);
      const e = g.history[before];
      if (on) {
        let t = e.type === 'fold' ? 'f' : e.type === 'raise' ? 'r' : 'c';
        let ai = node.term || node.p !== pos ? -1 : node.acts.findIndex(x => x.t === t && !x.limp);
        if (POOLTREE && ai < 0 && t === 'c' && !node.term && node.p === pos) { ai = node.acts.findIndex(x => x.t === 'c' && x.limp); if (ai >= 0) t = 'l'; }
        // a raise off the tree size still maps to 'r' (live preflopRanges does the same); limps / extra callers leave the tree
        if (ai < 0) { on = false; offWhy.set(`${labels[s]}:${t}`, (offWhy.get(`${labels[s]}:${t}`) || 0) + 1); }
        else { acts.push(t); node = tree.nodes[node.acts[ai].next]; }
      }
    } else {
      if (!counted) {
        counted = true;
        const live = g.players.filter(p => !p.folded && !p.out);
        if (live.length === 2) huFlops++;
        if (live.length === 2 && !g.players[H].folded) {
          heroFlops++;
          const key = on && node.term ? acts.join(',') : 'off-tree';
          if (key === 'off-tree') offTree++;
          count.set(key, (count.get(key) || 0) + 1);
        }
      }
      const d = decide(g, s, rng); g.act(d.type, d.to);
    }
  }
}
const rows = [...count.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ acts: k, name: k === 'off-tree' ? 'off-tree' : lineName(k.split(',')), n, share: +(n / heroFlops).toFixed(4) }));
console.log(`hands ${HANDS}, heads-up flops ${huFlops}, hero heads-up flops ${heroFlops}, off-tree ${offTree} (${(100 * offTree / heroFlops).toFixed(1)}%)`);
let cum = 0; for (const r of rows.slice(0, 40)) { cum += r.share; console.log(`${(100 * r.share).toFixed(2).padStart(6)}%  cum ${(100 * cum).toFixed(1).padStart(5)}%  ${r.name.padEnd(22)} ${r.acts}`); }
console.log('top off-tree causes:', [...offWhy.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${k} ${n}`).join(', '));
const out = arg('json', null);
if (out) fs.writeFileSync(out, JSON.stringify({ hands: HANDS, seed: SEED, rake: C.RAKE, poolTree: POOLTREE, huFlops, heroFlops, offTree, rows }, null, 1));

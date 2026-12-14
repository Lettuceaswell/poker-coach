// What rake changed in the flop answers: the same (line, flop) solved unraked (v1 library) and raked (v2), compared
// at every stored first decision. Range-weighted action shares per node kind, over every pair both libraries have.
//   node tools/solve9/rake-compare.js <old spec8> <new spec8> [--json out.json]
// Weights: each combo's line range weight x its own probability of reaching the node (its earlier stored row).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeNode, parseCard } from '../../js/flop-lib.js';
import { lineRanges, solverRanges } from './lines8.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LIB = path.join(ROOT, 'data/club-flop-lib');
const [OLD, NEW] = process.argv.slice(2, 4);
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };

let nodes0 = [];
const kindOf = (n, root) => {
  if (n.path.length === 0) return 'OOP first (lead or check)';
  const first = root.actions[n.path[0]].type;
  if (n.path.length === 1) return first === 'check' ? 'IP after a check (bet or check back)' : first === 'allin' ? 'IP facing an all-in lead' : 'IP facing a 66% lead';
  const ip = nodes0.find(m => m.path.length === 1 && m.path[0] === n.path[0]);
  return ip && ip.actions[n.path[1]].type === 'allin' ? 'OOP after check, facing an all-in' : 'OOP after check, facing a 66% bet';
};
const bucket = (t) => (t === 'allin' || t === 'raise' || t === 'bet' ? 'bet/raise' : t);

function shares(file) {
  const nodes = file.nodes.map(decodeNode), root = nodes.find(n => n.path.length === 0);
  nodes0 = nodes;
  const board = [0, 2, 4].map(i => parseCard(file.flop.slice(i, i + 2)));
  const rng = solverRanges(lineRanges(file.acts.split(',')), board);
  const out = {};
  for (const n of nodes) {
    const k = n.actions.length, kind = kindOf(n, root);
    const par = n.path.length === 2 ? nodes.find(m => m.path.length === 1 && m.path[0] === n.path[0]) : null;
    const anc = n.path.length >= 1 ? root : null; // own earlier row: OOP's root row for path length 2; IP has none
    const acc = (out[kind] ||= { w: 0, a: {} });
    for (let h = 0; h < n.combos.length; h++) {
      const c = n.combos[h];
      let w = rng[n.player][c];
      if (n.path.length === 2 && anc) { const j = anc.combos.indexOf(c); w *= j < 0 ? 0 : anc.q[j * anc.actions.length + n.path[0]] / 255; }
      if (!(w > 0)) continue;
      acc.w += w;
      for (let a = 0; a < k; a++) { const b = bucket(n.actions[a].type); acc.a[b] = (acc.a[b] || 0) + w * n.q[h * k + a] / 255; }
    }
    void par;
  }
  return out;
}

const pairs = [];
for (const line of fs.existsSync(path.join(LIB, NEW)) ? fs.readdirSync(path.join(LIB, NEW)) : []) {
  for (const f of fs.readdirSync(path.join(LIB, NEW, line)).filter(x => x.endsWith('.json'))) {
    const o = path.join(LIB, OLD, line, f);
    if (fs.existsSync(o)) pairs.push([o, path.join(LIB, NEW, line, f)]);
  }
}
const tot = {};
let n = 0;
for (const [o, nw] of pairs) {
  const A = JSON.parse(fs.readFileSync(o)), B = JSON.parse(fs.readFileSync(nw));
  if (A.acts !== B.acts || A.flop !== B.flop) continue;
  n++;
  for (const [which, F] of [['old', A], ['new', B]]) {
    for (const [kind, v] of Object.entries(shares(F))) {
      const T = (tot[kind] ||= { old: {}, new: {}, wOld: 0, wNew: 0 });
      // each flop counts once: normalise per file, then average
      for (const [b, x] of Object.entries(v.a)) T[which][b] = (T[which][b] || 0) + x / v.w;
      T[which === 'old' ? 'wOld' : 'wNew'] += 1;
    }
  }
}
const rows = [];
for (const [kind, T] of Object.entries(tot)) {
  for (const b of new Set([...Object.keys(T.old), ...Object.keys(T.new)])) {
    rows.push({ kind, action: b, unraked: +(100 * (T.old[b] || 0) / T.wOld).toFixed(1), raked: +(100 * (T.new[b] || 0) / T.wNew).toFixed(1) });
  }
}
console.log(`${n} (line, flop) pairs in both libraries (${OLD} unraked, ${NEW} raked)`);
for (const r of rows) console.log(`${r.kind.padEnd(38)} ${r.action.padEnd(10)} ${String(r.unraked).padStart(5)}% -> ${String(r.raked).padStart(5)}%  (${(r.raked - r.unraked >= 0 ? '+' : '') + (r.raked - r.unraked).toFixed(1)})`);
if (arg('json', null)) fs.writeFileSync(arg('json'), JSON.stringify({ pairs: n, old: OLD, new: NEW, rows }, null, 1));

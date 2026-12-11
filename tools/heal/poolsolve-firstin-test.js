// HEAL A-POOLSOLVE gate: can the vs-this-table first-in answers (UTG..BTN folded to hero) be shown again?
//   node tools/heal/poolsolve-firstin-test.js [--pool data/preflop-8-pool.bin] [--base data/preflop-8.bin] [--json out.json]
// The run 7/8 pool solves limp-trapped premiums first-in (UTG first in raised 0.0%), so js/app.js clubFirstIn withholds every
// first-in table answer (R7-D14, B-085). This reads a pool file and checks, at each first-in node UTG..BTN:
//   1. premiums (AA KK QQ JJ TT AKs AKo AQs) limp <= 5% (combo-weighted) and no single premium class limps > 10%;
//   2. premiums raise >= 90%;
//   3. the table opens (raises) at least half as many combos as Balanced and at most 3x (a sane opening range, not a jam-all);
//   4. open-limping overall <= 10% of combos.
// SB first in: premiums complete <= 5% (no class > 10%), premiums raise >= 90%, completes overall <= 10% of combos (no open-share
// bound: Balanced SB completes ~54% and raises ~7%, the table raises instead). pool-spots.js sb-complete is its direction check.
// Exit 0 = every first-in node UTG..SB passes (the first-in guard may be lifted); 1 = any fails (verdict per seat in the table).
import fs from 'fs';
import { buildPoolTree } from '../../js/preflop-pool.js';
import { buildTree } from '../../js/preflop-tree.js';
import { className } from '../../js/coach.js';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const POOL = arg('--pool', 'data/preflop-8-pool.bin'), BASE = arg('--base', 'data/preflop-8.bin');
const P = buildPoolTree(8), B = buildTree(8);
const offs = (nodes) => { const o = new Int32Array(nodes.length).fill(-1); let s = 0; for (const nd of nodes) if (!nd.term) { o[nd.id] = s; s += 169 * nd.acts.length; } return [o, s]; };
const [PO, PS] = offs(P.tree.nodes), [BO, BS] = offs(B.nodes);
const pool = new Uint8Array(fs.readFileSync(POOL)), bal = new Uint8Array(fs.readFileSync(BASE));
if (pool.length !== PS) { console.log(`FAIL ${POOL} is ${pool.length} bytes, pool tree needs ${PS}`); process.exit(1); }
if (bal.length !== BS) { console.log(`FAIL ${BASE} is ${bal.length} bytes, base tree needs ${BS}`); process.exit(1); }
const COMBOS = c => { const x = Math.floor(c / 13), y = c % 13; return x === y ? 6 : x > y ? 4 : 12; };
const PREM = ['AA', 'KK', 'QQ', 'JJ', 'TT', 'AKs', 'AKo', 'AQs'];
const premIdx = Array.from({ length: 169 }, (_, c) => c).filter(c => PREM.includes(className(c)));
const row = (bytes, o, nd, c) => { const k = nd.acts.length, r = []; let s = 0; for (let a = 0; a < k; a++) { r.push(bytes[o + c * k + a]); s += r[a]; } return r.map(v => (s ? v / s : 1 / k)); };
const shares = (bytes, O, nd, cls) => { // combo-weighted { f, c, r } over classes
  const o = { f: 0, c: 0, r: 0 }; let tot = 0;
  for (const c of cls) { const w = COMBOS(c), r = row(bytes, O[nd.id], nd, c); nd.acts.forEach((a, i) => { o[a.t] += w * r[i]; }); tot += w; }
  for (const k in o) o[k] /= tot; return o;
};
const ALL = Array.from({ length: 169 }, (_, c) => c);
const names = P.tree.names;
let id = 0, bad = 0;
const out = [];
const pct = x => (100 * x).toFixed(1) + '%';
console.log('seat | table open/limp/fold | Balanced open/fold | premiums raise/limp | worst premium limp | verdict');
while (!P.tree.nodes[id].term) {
  const nd = P.tree.nodes[id], bn = B.nodes[id], seat = names[nd.p];
  const t = shares(pool, PO, nd, ALL), b = shares(bal, BO, bn, ALL), pr = shares(pool, PO, nd, premIdx);
  let worst = { cls: '-', limp: 0 };
  for (const c of premIdx) { const r = row(pool, PO[nd.id], nd, c), li = nd.acts.findIndex(a => a.t === 'c'); if (li >= 0 && r[li] > worst.limp) worst = { cls: className(c), limp: r[li] }; }
  const gated = true, sb = seat === 'SB';
  const why = [];
  if (sb) {
    if (pr.c > 0.05) why.push(`premiums complete ${pct(pr.c)} > 5%`);
    if (worst.limp > 0.10) why.push(`${worst.cls} completes ${pct(worst.limp)} > 10%`);
    if (pr.r < 0.90) why.push(`premiums raise ${pct(pr.r)} < 90%`);
    if (t.c > 0.10) why.push(`completes ${pct(t.c)} > 10%`);
  } else {
    if (pr.c > 0.05) why.push(`premiums limp ${pct(pr.c)} > 5%`);
    if (worst.limp > 0.10) why.push(`${worst.cls} limps ${pct(worst.limp)} > 10%`);
    if (pr.r < 0.90) why.push(`premiums raise ${pct(pr.r)} < 90%`);
    if (t.r < 0.5 * b.r || t.r > 3 * b.r) why.push(`opens ${pct(t.r)} vs Balanced ${pct(b.r)} (outside 0.5x..3x)`);
    if (t.c > 0.10) why.push(`open-limps ${pct(t.c)} > 10%`);
  }
  const verdict = why.length ? 'FAIL ' + why.join('; ') : 'PASS';
  if (gated && why.length) bad++;
  console.log(`${seat} | ${pct(t.r)}/${pct(t.c)}/${pct(t.f)} | ${pct(b.r)}${bn.acts.some(a => a.t === 'c') ? '/' + pct(b.c) + ' complete' : ''}/${pct(b.f)} | ${pct(pr.r)}/${pct(pr.c)} | ${worst.cls} ${pct(worst.limp)} | ${verdict}`);
  out.push({ seat, table: t, balanced: b, premiums: pr, worstPremiumLimp: worst, gated, pass: gated ? !why.length : null, why });
  const f = nd.acts.find(a => a.t === 'f');
  if (!f || seat === 'SB') break;
  id = f.next;
}
if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(out, null, 1));
console.log(bad ? `FAILED: ${bad} of ${out.filter(x => x.gated).length} first-in seats (UTG..SB) fail; keep the first-in guard for those seats` : `ALL OK: first-in table answers UTG..SB pass (${POOL})`);
process.exit(bad ? 1 : 0);

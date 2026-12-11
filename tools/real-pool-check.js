// Real-pool gap check (2026-12-11): how far the ClubWPT bots sit from the REAL pool.
// Two kinds of evidence, never mixed:
//   measured   research/clubwpt-profiles.csv (profile cards: VPIP/PFR per player; preflop only)
//   levi       research/levi-reads-2026-12-11.md (his read after a long session; not measured)
// Report only. Changes nothing, judges nothing frozen. Usage: node tools/real-pool-check.js [--hands 20000] [--seed 1] [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { poolStats, mulberry32 } from './pool-stats.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const HANDS = +arg('hands', 20000), SEED = +arg('seed', 1);

// Buckets the profile file uses (VPIP / PFR), plus the passive-nit cut the data surfaced.
export const bucketOf = (v, p) => (v <= 20 ? 'nit (VPIP<=20)' : v <= 30 ? 'tight-ish (21-30)' : v <= 40 ? 'middle (31-40)' : p <= 10 ? 'loose passive (41+, PFR<=10)' : 'loose raiser (41+, PFR>10)');
export const BUCKETS = ['nit (VPIP<=20)', 'tight-ish (21-30)', 'middle (31-40)', 'loose passive (41+, PFR<=10)', 'loose raiser (41+, PFR>10)'];

// Shrink a card toward the pool mean by its hand count (small samples say little). K = hands worth of prior.
export function shrink(rows, K = 300) {
  const mv = rows.reduce((t, r) => t + r.vpip, 0) / rows.length, mp = rows.reduce((t, r) => t + r.pfr, 0) / rows.length;
  return rows.map(r => { const w = r.hands / (r.hands + K); return { ...r, vpip: w * r.vpip + (1 - w) * mv, pfr: w * r.pfr + (1 - w) * mp }; });
}

export function loadProfiles(file = path.join(ROOT, 'research/clubwpt-profiles.csv')) {
  const [head, ...lines] = fs.readFileSync(file, 'utf8').replace(/\r/g, '').trim().split('\n');
  const cols = head.split(',');
  return lines.map(l => { const o = Object.fromEntries(l.split(',').map((v, i) => [cols[i], v])); return { ...o, hands: +o.hands, vpip: +o.vpip, pfr: +o.pfr }; });
}

const share = (xs, f) => { const o = Object.fromEntries(BUCKETS.map(b => [b, 0])); xs.forEach(x => { o[f(x).b] += f(x).w; }); const t = Object.values(o).reduce((a, b) => a + b, 0); for (const k in o) o[k] = Math.round(1000 * o[k] / t) / 10; return o; };

// Table-level shape Levi described: open sizes, how many see the flop, flop calls. Measured on the bots here.
async function tableShape() {
  const u = (f) => pathToFileURL(path.join(ROOT, 'js', f)).href;
  const { Game } = await import(u('engine.js')); const B = await import(u('bots.js'));
  const rng = mulberry32(SEED ^ 0x77), g = new Game({ sb: 5, bb: 10, rng, rake: { pct: 0.05, capBB: 8 } }), taken = new Set();
  for (let i = 0; i < 8; i++) g.addPlayer({ ...B.makeBot(taken, rng, { pool: 'clubwpt' }), stack: 1000 });
  const sizes = { '2': 0, '3': 0, '4': 0, '5-7': 0, '8+': 0 }, toFlop = { 2: 0, 3: 0, '4+': 0 };
  let opens = 0, flops = 0, limpedFirst = 0, unopenedFirstIn = 0, flopFaced = 0, flopCalled = 0, flopFolded = 0;
  for (let h = 0; h < HANDS; h++) {
    if (h > 0 && h % 250 === 0) { const t2 = new Set(); g.players.forEach(p => { const b = B.makeBot(t2, rng, { pool: 'clubwpt' }); p.persona = b.persona; p.name = b.name; p.pool = 'clubwpt'; }); }
    for (const p of g.players) p.stack = 1000;
    g.startHand();
    let raises = 0, firstIn = true, saw = false, flopBet = false, faced = new Set();
    while (!g.handOver) {
      const s = g.toAct, st = g.street, d = B.decide(g, s, rng), L = g.legal();
      if (st === 'preflop') {
        if (firstIn && s !== g.sbI && s !== g.bbI && d.type !== 'fold') { unopenedFirstIn++; if (d.type === 'call') limpedFirst++; firstIn = false; }
        if (d.type === 'raise' && raises === 0) { opens++; const x = d.to / g.bb; sizes[x < 2.5 ? '2' : x < 3.5 ? '3' : x < 4.5 ? '4' : x < 7.5 ? '5-7' : '8+']++; }
        if (d.type === 'raise') raises++;
      } else if (st === 'flop') {
        if (!L.canCheck && !faced.has(s) && flopBet) { faced.add(s); flopFaced++; if (d.type === 'call') flopCalled++; if (d.type === 'fold') flopFolded++; }
        if (d.type === 'raise') flopBet = true;
      }
      g.act(d.type, d.to);
      if (!saw && g.street === 'flop' && !g.handOver) { saw = true; flops++; const n = g.players.filter(p => !p.folded && !p.out).length; toFlop[n >= 4 ? '4+' : n]++; }
    }
  }
  const pc = (o, t) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(1000 * v / t) / 10]));
  return { openSizeBB: pc(sizes, opens), playersToFlop: pc(toFlop, flops), firstInLimp: Math.round(1000 * limpedFirst / unopenedFirstIn) / 10, flopFacingBet: { call: Math.round(1000 * flopCalled / flopFaced) / 10, fold: Math.round(1000 * flopFolded / flopFaced) / 10 } };
}

const LEVI = { // research/levi-reads-2026-12-11.md
  openSizeBB: '2, 3 and 5 about equally common; 10 not rare; sizes drift up after big pots',
  playersToFlop: 'two is rare; usually 3, sometimes 4',
  firstInLimp: 'most players limp most hands until someone opens',
  flopFacingBet: 'most of the time people call a flop bet',
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rows = loadProfiles(), big = rows.filter(r => r.hands >= 1000), sh = shrink(rows);
  const S = await poolStats({ root: ROOT, pool: 'clubwpt', hands: HANDS, seed: SEED });
  const arch = S.byArchetype;
  const real = share(sh, r => ({ b: bucketOf(r.vpip, r.pfr), w: 1 }));
  const bots = share(Object.entries(arch), ([, a]) => ({ b: bucketOf(a.vpip, a.pfr), w: a.seatShare }));
  const mean = (xs, k) => Math.round(10 * xs.reduce((t, r) => t + r[k], 0) / xs.length) / 10;
  const shape = await tableShape();
  const out = {
    real: { players: rows.length, with1000: big.length, vpip: mean(rows, 'vpip'), pfr: mean(rows, 'pfr'), buckets: real,
      byStake: Object.fromEntries(['5/10', '?'].map(s => { const x = rows.filter(r => r.stake === s); return [s, { n: x.length, vpip: mean(x, 'vpip'), pfr: mean(x, 'pfr') }]; })) },
    bots: { vpip: S.stats.vpip.v, pfr: S.stats.pfr.v, buckets: bots, byArchetype: Object.fromEntries(Object.entries(arch).map(([k, a]) => [k, { share: Math.round(a.seatShare * 1000) / 10, vpip: a.vpip, pfr: a.pfr, bucket: bucketOf(a.vpip, a.pfr) }])) },
    table: { bots: shape, levi: LEVI },
  };
  if (process.argv.includes('--json')) { console.log(JSON.stringify(out, null, 1)); process.exit(0); }
  console.log(`REAL (cards, shrunk K=300): ${rows.length} players, VPIP ${out.real.vpip} PFR ${out.real.pfr}   BOTS: VPIP ${out.bots.vpip} PFR ${out.bots.pfr}`);
  console.log('stake split:', JSON.stringify(out.real.byStake));
  console.log('\nseat mix (% of seats)          real   bots   gap');
  for (const b of BUCKETS) console.log(`  ${b.padEnd(30)} ${String(real[b]).padStart(5)}  ${String(bots[b]).padStart(5)}  ${(bots[b] - real[b] >= 0 ? '+' : '') + (Math.round((bots[b] - real[b]) * 10) / 10)}`);
  console.log('\nbot archetypes:'); for (const [k, a] of Object.entries(out.bots.byArchetype)) console.log(`  ${k.padEnd(8)} ${String(a.share).padStart(5)}% of seats  ${a.vpip}/${a.pfr}  -> ${a.bucket}`);
  console.log('\ntable shape (bots measured | Levi\'s read, not measured):');
  for (const k of Object.keys(LEVI)) console.log(`  ${k}: ${JSON.stringify(shape[k])}\n      levi: ${LEVI[k]}`);
}

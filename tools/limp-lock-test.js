// VAL-LIMP-001: (1) the closed-form lock table (tools/limp-lock.js) vs the real js/bots.js decide() sampled with
// stub games, per class x bonus (tolerance = 4.5 sigma of the sample); (2) the extension's locked limp acts vs the table
// (the table IS the solver's lock: recomputed from the personas here within 1e-6); (3) layout/sha/log checks.
import fs from 'fs';
import crypto from 'crypto';
import { decide, PERSONA_KEYS } from '../js/bots.js';
import { lockTable, limpProb, classCards } from './limp-lock.js';

const mulberry32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rng = mulberry32(4242);
const bb = 10, T = lockTable();
let worst = 0, bad = 0, fails = [];
const SAMPLES = 20000; // per persona
for (let bonus = 0; bonus < 2; bonus++) for (let c = 0; c < 169; c++) {
  let limps = 0, n = 0;
  for (const k of PERSONA_KEYS) for (let i = 0; i < SAMPLES; i++) {
    // seat 2 of 6, button 2 (fromBtn 0, +1 bonus) or button 5 (fromBtn 3, no bonus)
    const players = Array.from({ length: 6 }, (_, j) => ({ persona: k, cards: j === 2 ? classCards(c) : [0, 1], folded: false, bet: 0 }));
    const game = {
      players, street: 'preflop', button: bonus ? 2 : 5, bb, sb: 5, totalPot: 15, currentBet: bb, raiseCount: 0,
      legal: () => ({ toCall: bb, canCheck: false, canRaise: true, maxTo: 1000 }),
    };
    const d = decide(game, 2, rng);
    if (d.type === 'call') limps++;
    n++;
  }
  const p = limps / n, q = T[bonus][c];
  const sd = Math.sqrt(Math.max(q * (1 - q), 0.0001) / n);
  const err = Math.abs(p - q);
  worst = Math.max(worst, err);
  if (err > 4.5 * sd + 0.002) { bad++; fails.push(`class ${c} bonus ${bonus}: mc ${p.toFixed(4)} closed ${q.toFixed(4)}`); }
}
console.log(`closed form vs decide(): 338 class x bonus cells, worst abs err ${worst.toFixed(4)}, outside tolerance ${bad}`);
for (const f of fails.slice(0, 5)) console.log('  ' + f);
let ok = bad === 0;
// recompute independent of lockTable() (per-persona sum) within 1e-6
for (let b = 0; b < 2; b++) for (let c = 0; c < 169; c++) if (Math.abs(limpProb(c, b) - T[b][c]) > 1e-6) ok = false;
// extension file checks when present
if (fs.existsSync('data/preflop-6-limp.locks.json')) {
  const J = JSON.parse(fs.readFileSync('data/preflop-6-limp.locks.json', 'utf8')).lock;
  let m = 0; for (let b = 0; b < 2; b++) for (let c = 0; c < 169; c++) m = Math.max(m, Math.abs(J[b][c] - limpProb(c, b)));
  console.log(`locks.json vs closed form: max abs diff ${m.toExponential(2)}`);
  if (!(m <= 1e-6)) ok = false;
}
if (fs.existsSync('data/preflop-6-limp.bin')) {
  const buf = fs.readFileSync('data/preflop-6-limp.bin'), sha = crypto.createHash('sha256').update(buf).digest('hex');
  const log = fs.readFileSync('data/preflop-6-limp.log', 'utf8');
  const hasSha = log.includes(sha), it = Math.max(...[...log.matchAll(/\bit (\d+)\b/g)].map(m => +m[1]));
  console.log(`extension sha256 in log: ${hasSha}; iterations ${it}; locks line: ${/^locks?\b/m.test(log)}`);
  if (!hasSha || it < 100 || !/^locks?\b/m.test(log)) ok = false;
}
console.log(ok ? 'limp-lock-test ok' : 'limp-lock-test FAIL');
process.exit(ok ? 0 : 1);

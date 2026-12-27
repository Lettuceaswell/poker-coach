// Fold bars re-fitted so each type folds to a bet as often as today, per street; only WHICH hands fold may change. node fit.mjs -> models.json
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import * as G from './engine.gen.mjs'; import { CLUB_PERSONAS } from '../../../../js/bots.js'; import { chen } from '../../../../js/cards.js';
const H = path.dirname(fileURLToPath(import.meta.url));
export const READ = { fish: 0.15, bigfish: 0.1, casual: 0.3, maniac: 0.2, nit: 0.6, reg: 0.7 }; // research/bot-plans-2026-12-15.md §2, written before this test
const MWB = { reg: 0.5 }; // each opponent after the first halves a regular's bluffs (S05: sourced for regulars only)
let sd = 17; const rnd = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; };
const ST = ['flop', 'turn', 'river'], BAR = { flop: 'fcut', turn: 'fcutL', river: 'fcutR' }, N = 40, HANDS = 160;
// facing a two-thirds-pot bet, one or two opponents in; the bettor bet this street only (odd boards) or every street (even boards)
const sits = {}; ST.forEach((street, k) => { sits[street] = Array.from({ length: N }, (_, i) => {
  const d = Array.from({ length: 52 }, (_, c) => c); for (let q = 0; q < 5 + 2 * HANDS && q < 51; q++) { const j = q + Math.floor(rnd() * (52 - q)); [d[q], d[j]] = [d[j], d[q]]; }
  const board = d.slice(0, 3 + k), rest = d.slice(3 + k), opps = i % 4 === 3 ? 2 : 1, line = [];
  for (let q = i % 2 ? k : 0; q <= k; q++) line.push({ who: 1, len: 3 + q, v: { canCheck: true, toCall: 0, pot: 100, rc: 0, canRaise: true, opps, street: ST[q] } });
  const hands = Array.from({ length: HANDS }, () => { const a = Math.floor(rnd() * rest.length); let b = Math.floor(rnd() * (rest.length - 1)); if (b >= a) b++; return [rest[a], rest[b]]; });
  return { board, opps, line, hands: hands.map(([x, y]) => ({ x, y, E: G.equityVsRandom(board, opps, x, y) })) }; }); });
const rate = (P, street) => { const r = { fold: 0, raise: 0, w: 0 }; for (const s of sits[street]) for (const h of s.hands) {
  const w = 1 - G.preflopProb(P, chen([h.x, h.y]), 0, { unopened: true, canCheck: false, toCallBB: 1, rc: 0, limped: false }, 'fold');
  const ds = G.modelDist(P, G.readE(P, h.E, s.board, s.line, 2, h.x, h.y), { canCheck: false, toCall: 66, pot: 166, cb: 66, rc: 1, canRaise: true, maxTo: 1e9, sb: 1, opps: s.opps, street });
  for (const d of ds) if (d.type in r) r[d.type] += w * d.p; r.w += w; } return { fold: r.fold / r.w, raise: r.raise / r.w }; };
const mk = (scale) => { const out = {}, rows = []; for (const a of G.ARCH) { const P0 = { ...CLUB_PERSONAS[a] }, P = { ...P0, read: scale === 'full' ? 1 : READ[a] }; if (MWB[a]) P.mwb = MWB[a];
  for (const s of ST) { const b0 = rate(P0, s), raw = rate(P, s); let lo = -1.5, hi = 1.5; for (let q = 0; q < 18; q++) { const m = (lo + hi) / 2; rate({ ...P, [BAR[s]]: P0[BAR[s]] + m }, s).fold < b0.fold ? lo = m : hi = m; }
    P[BAR[s]] = +(P0[BAR[s]] + (lo + hi) / 2).toFixed(4); const f = rate(P, s); rows.push([a, s, b0.fold, raw.fold, f.fold, b0.raise, f.raise].map(x => (typeof x === 'number' ? +(100 * x).toFixed(1) : x))); }
  out[a] = P; } console.log(scale, '\ntype street | fold% today, read not fitted, read fitted | raise% today, read'); for (const r of rows) console.log('  ' + r.join('  ')); return out; };
fs.writeFileSync(path.join(H, 'models.json'), JSON.stringify({ read: mk('read'), full: mk('full') }, null, 1));

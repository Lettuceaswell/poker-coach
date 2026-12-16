// Gauge v12-why: the planted players (claims.md). Real recorder (history.beginHand / turnStart / logDecision / endHand ->
// club-post.js), real priced drill spots (data/postflop-club-drills.json), the real grade rule (br-view.gradeOptions).
// node-only; installs an in-memory localStorage first. Used by check.js and shots.mjs.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
if (!globalThis.localStorage) Object.defineProperty(globalThis, 'localStorage', { value: new Mem(), configurable: true, writable: true });
globalThis.addEventListener = globalThis.addEventListener || (() => {});
export const TARGET = 'club-post-big-hand-check';
export const DAY_MS = 864e5, SIT_GAP_MS = 30 * 60e3;
export const mul = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
const RK = '23456789TJQKA', cd = (s) => RK.indexOf(s[0]) * 4 + 'shdc'.indexOf(s[1]);

export const PLAYERS = {
  'knows-nothing': { drill: 0.4, base: 0.35 },
  'drills-only': { drill: 0.9, base: 0.4 },
  tilts: { drill: 0.9, base: 0.85, after: 0.2, bigP: 0.035 },
  fades: { drill: 0.9, base: 0.85, late: 0.2 },
  rushes: { drill: 0.9, base: 0.85, fast: 0.25 },
  'hard-fast': { drill: 0.9, linear: true },
  clean: { drill: 0.92, base: 0.92, spread: true }, // a decision on every hand, spread over every leak id, drills on every id
};
export const SEEDS = { clean: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };
export const seedsOf = (name) => SEEDS[name] || [1, 2, 3, 4, 5];
const SITTINGS = 3, SIT_HANDS = 130, GAP = 87000, P_DEC = 0.6, P_TARGET = 0.6, P_FILL = 0.88, DRILLS = 40, BIG_BB = 50, BIG_BASE = 0.012;
const lin = (r) => Math.max(0.05, Math.min(0.97, 1.0 - 0.0009 * (r - 800))); // hard-fast: right falls with the spot's rating

let M = null;
export async function mods() {
  if (M) return M;
  const [H, CP, L, CLUB, PD, CH, LEDGER, SCH, G, RT] = await Promise.all(['history', 'club-post', 'club-post-leaks', 'club-store', 'club-post-drills', 'chances', 'ledger', 'schedule', 'br-view', 'rating'].map(n => import(`../../../js/${n}.js`)));
  const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/postflop-club-drills.json'), 'utf8')), R = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/spot-ratings.json'), 'utf8')).sets.drills;
  const gr = (sp, key) => G.gradeOptions(sp.opts.find(o => o.key === sp.pick), sp.opts.find(o => o.key === key), sp.pot);
  const flat = (sp) => { const b = sp.opts.map(o => o.bb); return Math.max(...b) - Math.min(...b) <= 0.5; };
  // a wrong option is a mistake by BOTH the shared grade rule (the drills) and the stored-record rule (the leak store, club-post-leaks.isMistake)
  const rec0 = (sp, key) => recOf({ gr }, sp, key);
  const usable = D.spots.filter(sp => !sp.close && !flat(sp) && R[sp.id] && !L.isMistake(rec0(sp, sp.pick)) && sp.opts.some(o => o.key !== sp.pick && gr(sp, o.key).mistake && L.isMistake(rec0(sp, o.key))));
  usable.forEach(sp => { sp.rating = R[sp.id]; sp.wrong = sp.opts.filter(o => o.key !== sp.pick && gr(sp, o.key).mistake && L.isMistake(rec0(sp, o.key))).map(o => o.key); });
  const byId = {}; for (const sp of usable) (byId[sp.leak] ||= []).push(sp);
  return (M = { byId, ids: Object.keys(byId), H, CP, L, CLUB, PD, CH, LEDGER, SCH, G, RT, D, R, usable, target: usable.filter(s => s.leak === TARGET), other: usable.filter(s => s.leak !== TARGET), gr });
}

// the stored record a drill spot becomes at the table (the fields club-post.js and the leak list read)
export function recOf(m, sp, key) {
  const g = m.gr(sp, key), pk = sp.opts.find(o => o.key === sp.pick), ch = sp.opts.find(o => o.key === key), facing = sp.toCall > 0;
  const opts = sp.opts.map(o => ({ k: o.key, bb: +o.bb.toFixed(2), lo: +o.lo.toFixed(2), hi: +o.hi.toFixed(2) }));
  const t = key === 'fold' ? 'f' : /^(bet|raise)/.test(key) ? 'r' : 'c';
  return { street: sp.street, pos: 'BTN', hand: '', chosen: t, grade: g.mistake ? 'Mistake' : 'Best', gcls: g.mistake ? 'r' : 'g', mix: [{ t, label: ch.label, freq: 1 }], pick: pk.label, quality: 'table',
    facing, firstAct: !facing, board: sp.board.map(cd), hero: sp.hand.map(cd), pot: sp.pot, need: facing ? +(sp.toCall / (sp.pot + sp.toCall)).toFixed(3) : null, players: sp.nPlayers,
    mode: 'clubwpt', answerKind: 'table', hclass: sp.hclass, postLeak: sp.leak,
    br: { pick: sp.pick, chosen: key, chosenBB: +ch.bb.toFixed(2), bestBB: +pk.bb.toFixed(2), lossBB: +(Math.max(0, pk.bb - ch.bb)).toFixed(2), close: false, tier: g.mistake ? 'mistake' : 'best', pot: sp.pot,
      opts, pickLo: +pk.lo.toFixed(3), chosenHi: +ch.hi.toFixed(3), bettor: facing ? 1 : null, live: [1], posterior: { 1: { reg: 0.8, casual: 0.2 } } } };
}
export const fakeGame = (cards, board, stack) => ({ players: [{ isHero: true, cards, stack, totalIn: 0, folded: false, out: false }, { name: 'V', cards: [2, 3], stack: 100, totalIn: 0, folded: false, out: false }], positions: () => ['BTN', 'BB'], bb: 1, board, totalPot: 20, result: null, history: [] });

export function reset(m) { localStorage.clear(); m.CLUB.reset(); m.CP.reset(); m.LEDGER.reset(); m.CH.reset(); m.PD.record.last = null; m.CP.setPoolCheck({ hash: 'h', inBand: true }, 'h'); m.CP.setHandCount(() => 400); localStorage.setItem('poker-coach-v1', JSON.stringify({ settings: { table: 'clubwpt', seats: 8 } })); }

// plant one player: leaves the stores in place (localStorage + module state). -> {name, seed, truth: Map(handNo -> {ms, spot, want, target}), drills: {k, n}}
export async function plant(name, seed, { drills = DRILLS, sittings = SITTINGS, hands = SIT_HANDS, clock = true } = {}) {
  const m = await mods(), P = PLAYERS[name], rnd = mul(1000 * seed + name.length * 7 + name.charCodeAt(0));
  reset(m);
  const real = Date.now; let now = 1_796_000_000_000 + seed * 1e8; Date.now = () => now;
  const truth = new Map();
  try {
    for (let s = 0; s < sittings; s++) {
      const start = now + 9 * 36e5 * (s ? 1 : 0); now = start; let lastBig = -1e9;
      for (let i = 0; i < hands; i++) {
        const t = now, minIn = (t - start) / 6e4, big = rnd() < (P.bigP || BIG_BASE);
        const net = big ? -(BIG_BB + Math.floor(40 * rnd())) : Math.max(-40, Math.min(40, Math.round(8 * gauss(rnd))));
        const win = i - lastBig >= 1 && i - lastBig <= 12;
        let sp = null, key = null, ms = 0, want = null, tgt = false;
        if (P.spread || rnd() < P_DEC) {
          tgt = P.spread ? false : rnd() < P_TARGET; const pool = P.spread ? m.byId[m.ids[Math.floor(rnd() * m.ids.length)]] : tgt ? m.target : m.other; sp = pool[Math.floor(rnd() * pool.length)]; if (P.spread) tgt = sp.leak === TARGET;
          ms = Math.max(1500, Math.min(60000, Math.round(6000 * Math.exp(0.6 * gauss(rnd)))));
          let p = P.spread ? P.base : P_FILL;
          if (tgt && !P.spread) {
            if (P.linear) { const hard = sp.rating.r >= 1480; ms = hard ? Math.round(2000 + 1500 * rnd()) : Math.round(7000 + 5000 * rnd()); p = lin(sp.rating.r); }
            else { p = P.base; if (P.after != null && win) p = P.after; if (P.late != null && minIn >= 90) p = P.late; if (P.fast != null && ms <= 4500) p = P.fast; }
          }
          want = rnd() < p; key = want ? sp.pick : sp.wrong[Math.floor(rnd() * sp.wrong.length)];
        }
        const c0 = (rnd() * 52) | 0, cards = sp ? sp.hand.map(cd) : [c0, (c0 + 1 + ((rnd() * 50) | 0)) % 52], board = sp ? sp.board.map(cd) : [];
        m.H.beginHand(fakeGame(cards, board, 100), 'clubwpt');
        if (sp) { m.H.turnStart && m.H.turnStart(); now += ms; m.H.logDecision(recOf(m, sp, key)); }
        const stored = m.H.endHand(fakeGame(cards, board, 100 + net));
        if (sp) truth.set(stored.no, { ms, spot: sp.id, want, target: tgt, leak: sp.leak, rating: sp.rating.r, minIn, win });
        if (big) lastBig = i;
        now = t + Math.round(GAP * (0.8 + 0.4 * rnd()));
      }
    }
  } finally { Date.now = real; }
  // the drills: unhinted answers on the target leak
  let k = 0;
  for (const id of P.spread ? m.ids : [TARGET]) {
    const spots = (P.spread ? m.D.spots.filter(sp => sp.leak === id) : m.target).slice().sort(() => rnd() - 0.5), nD = P.spread ? 20 : drills;
    const rights = Math.round(P.drill * nD), order = Array.from({ length: nD }, (_, i) => i < rights).sort(() => rnd() - 0.5); // exactly the planted rate, in random order
    for (let i = 0; i < nD; i++) {
      const sp = spots[i % spots.length], ok = order[i]; if (id === TARGET && ok) k++;
      m.PD.record(sp.id, id, ok, 20000 + i, { chose: ok ? sp.pick : (sp.wrong || [sp.opts.find(o => o.key !== sp.pick).key])[0], loss: ok ? 0 : 3, hint: false });
    }
  }
  m.CP.evaluate();
  return { name, seed, truth, drills: { k, n: P.spread ? 20 : drills } };
}
export const dump = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; };

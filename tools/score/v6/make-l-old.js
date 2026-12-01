// Generates the L-old fixture: an old-format store exactly as main 42544f5 writes it (poker-coach-history-v1,
// pc-sched-v1, poker-coach-progress-v1, poker-coach-v1). METHOD: drive main's own js/history.js and js/schedule.js
// in node with a localStorage shim and a stubbed clock: beginHand/logDecision/endHand/recordDrill/recordCalibration/
// closeOrbitIfDue/leakOf are the real functions, fed decisions shaped like app.js logHeroDecision output
// (street,pos,hand,chosen,grade,gcls,mix,pick,quality,facing,board,pot,need,sit,leak,assisted). Nothing is hand-edited.
// Usage: node tools/score/v6/make-l-old.js [--root .] ; writes fixtures/l-old/{history,sched,progress,settings}.json
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const ai = process.argv.indexOf('--root'); const root = path.resolve(ai > 0 ? process.argv[ai + 1] : path.join(here, '../../..'));
const store = {};
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
let rs = 20261130; const rnd = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; };
const DAY = 864e5, END = Date.UTC(2026, 10, 30, 18, 0, 0); // fixed "now" so the file is reproducible
const realNow = Date.now; let clock = END - 14 * DAY; Date.now = () => clock;
const H = await import(pathToFileURL(path.join(root, 'js/history.js')));
const S = await import(pathToFileURL(path.join(root, 'js/schedule.js')));
const POS = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
const HANDS = ['AKo', 'QJs', '77', 'KTo', 'A5s', '98s', 'T9s', 'KQs', 'JTo', '55', 'AQo', 'K9s', '65s', 'QTo', 'A9o'];
const cardsOf = (i) => [(i * 7 + 3) % 52, (i * 11 + 20) % 52];
const mixOf = (t, p) => { const o = [{ t: 'f', label: 'Fold', freq: 0 }, { t: 'c', label: t === 'check' ? 'Check' : 'Call', freq: 0 }, { t: 'r', label: 'Bet', freq: 0 }]; for (const k in p) o.find(x => x.t === k).freq = p[k]; return o; };
function rec(h, street, facing, chosen, mix, assisted, quality = 'solved') {
  const best = mix.reduce((a, b) => (b.freq > a.freq ? b : a));
  const r = { street, pos: h.pos, hand: HANDS[h.no % HANDS.length], chosen, grade: 'Best', gcls: 'g', mix, pick: best.label, quality, facing, board: street === 'preflop' ? [] : [5, 17, 30, 41, 50].slice(0, street === 'flop' ? 3 : street === 'turn' ? 4 : 5), pot: 6 + h.no % 9, need: facing ? 0.25 : null };
  if (street === 'preflop') { r.n = 6; r.nodeId = 'o' + (h.no % 12); r.cls = 'AKo'; r.sit = 'first in'; r.quality = 'exact'; }
  else { r.eq = 0.55; r.values = mix.map(m => +(m.freq * 2).toFixed(2)); }
  if (assisted) r.assisted = true;
  r.leak = H.leakOf(r);
  if (r.leak) { r.grade = 'Mistake'; r.gcls = 'r'; }
  return r;
}
const game = { bb: 100, board: [5, 17, 30, 41, 50], result: { showdown: false }, players: [], positions() { return POS.slice(); } };
for (let i = 0; i < 300; i++) {
  clock = END - 14 * DAY + Math.floor(i / 300 * 14 * DAY) + (i % 20) * 60000;
  const pos = POS[i % 6], stack = 10000;
  game.players = [{ isHero: true, stack: stack, totalIn: 0, cards: cardsOf(i), out: false, folded: false }, ...[1, 2, 3, 4, 5].map(j => ({ stack: 10000, totalIn: 0, cards: cardsOf(i + j), out: false, folded: false, name: 'P' + j }))];
  game.positions = () => [pos, ...POS.filter(x => x !== pos).slice(0, 5)];
  H.beginHand(game);
  const h = { no: i + 1, pos };
  const assisted = i % 6 === 0; // ~17% assisted: coach 'always' hands, must stay excluded from stats
  // preflop: mostly right, some too-loose opens
  H.logDecision(rec(h, 'preflop', false, i % 9 === 0 ? 'r' : 'f', i % 9 === 0 ? mixOf('c', { f: 0.9, r: 0.1 }) : mixOf('c', { f: 0.7, r: 0.3 }), assisted));
  const goes = i % 3 !== 2;
  if (goes) {
    // flop c-bet / facing a bet
    H.logDecision(rec(h, 'flop', false, i % 5 === 0 ? 'r' : 'c', i % 5 === 0 ? mixOf('check', { c: 0.8, r: 0.2 }) : mixOf('check', { c: 0.6, r: 0.4 }), assisted));
    if (i % 4 !== 3) {
      H.logDecision(rec(h, 'turn', true, i % 7 === 0 ? 'f' : 'c', i % 7 === 0 ? mixOf('call', { c: 0.85, r: 0.15 }) : mixOf('call', { c: 0.5, f: 0.3, r: 0.2 }), assisted));
      // river: Levi's leak, unfaced check where the solver bets nearly always (planted ~every other river hand)
      H.logDecision(rec(h, 'river', false, i % 2 === 0 ? 'c' : 'r', i % 2 === 0 ? mixOf('check', { c: 0.05, r: 0.95 }) : mixOf('check', { c: 0.3, r: 0.7 }), assisted));
    }
  }
  game.players[0].stack = stack + Math.round((rnd() - 0.46) * 3000);
  game.board = [5, 17, 30, 41, 50]; game.result = { showdown: i % 4 === 0 };
  const done = H.endHand(game); H.closeOrbitIfDue(done);
}
// drills (cross-day), calibration
for (let i = 0; i < 90; i++) {
  clock = END - 10 * DAY + i * 3 * 3600000;
  const type = ['open', 'cbet', 'river'][i % 3], ok = rnd() < 0.55 + 0.1 * (type === 'open');
  H.recordDrill(ok, { type, id: type + (i % 20), prompt: 'drill ' + i });
  S.record(i % 4 === 0 ? 'quiz' : i % 2 ? 'post' : 'pre', type + (i % 25), ok, { type, i });
}
for (let i = 0; i < 40; i++) { const t = 40 + rnd() * 40, lo = t - 8 + (rnd() < 0.2 ? 20 : 0); H.recordCalibration(lo, lo + 16, t); }
// progress sessions: same snapshot shape js/progress.js writes (per-session aggregates of the history)
const hs = H.history.hands, sessions = [];
for (let s = 0; s < 8; s++) {
  const part = hs.slice(Math.floor(s * 300 / 8), Math.floor((s + 1) * 300 / 8)); let dec = 0, ok = 0, bb = 0;
  for (const h of part) for (const r of h.decisions) { if (r.assisted || !r.mix || !(r.quality === 'exact' || r.quality === 'solved')) continue; dec++; if (!r.leak) ok++; else bb += r.leak.ev || 0; }
  sessions.push({ t: part[0].t, dec, ok, bb, dn: 10 + s, dg: 5 + s, cn: 4, ch: 2 + (s % 2) });
}
H.save();
const out = path.join(here, 'fixtures/l-old'); fs.mkdirSync(out, { recursive: true });
const put = (f, v) => fs.writeFileSync(path.join(out, f), JSON.stringify(v, null, 1) + '\n');
put('history.json', JSON.parse(store['poker-coach-history-v1']));
put('sched.json', JSON.parse(store['pc-sched-v1']));
put('progress.json', { sessions });
put('settings.json', { version: 2, settings: { unit: 'bb', fourColor: false, seats: 6, speed: 'fast', felt: 'black', stacks: 'topup', coach: 'after', orbitReview: true, calibration: true, ripple: true }, session: { hands: 300, net: 12.5, buyins: 1, pfN: 0, pfGood: 0 }, hintsLeft: 3 });
Date.now = realNow;
const hist = JSON.parse(store['poker-coach-history-v1']);
const dec = hist.hands.flatMap(h => h.decisions);
console.log(JSON.stringify({ hands: hist.hands.length, decisions: dec.length, assisted: dec.filter(d => d.assisted).length, postflop: dec.filter(d => d.street !== 'preflop').length, leaks: Object.keys(hist.leaks).length, riverLeak: hist.leaks['river first to act|too passive']?.n, drills: hist.drills.n, calib: hist.calib.n, sched: Object.keys(JSON.parse(store['pc-sched-v1']).items).length, sessions: sessions.length }));

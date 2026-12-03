// ClubWPT mode tag + separate record space (VAL-MODE-001/002). node tools/run7-mode-test.js   (exit 0/1)
// A scripted ClubWPT session (36 hands through the real recorders history.beginHand/logDecision/endHand/closeOrbitIfDue)
// must leave every 6-max-derived value byte-identical, while the records carry mode + answerKind.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), FX = path.join(here, 'score/v6/fixtures/l-old');
const rd = (f) => JSON.parse(fs.readFileSync(path.join(FX, f)));
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
globalThis.localStorage = new Mem(); globalThis.addEventListener = () => {};
const seed = { 'poker-coach-history-v1': rd('history.json'), 'pc-sched-v1': rd('sched.json'), 'poker-coach-progress-v1': rd('progress.json'), 'poker-coach-v1': rd('settings.json') };
const rawFixture = {}; for (const [k, v] of Object.entries(seed)) { rawFixture[k] = JSON.stringify(v); localStorage.setItem(k, rawFixture[k]); }
const H = await import('../js/history.js'), C = await import('../js/chances.js'), CLUB = await import('../js/club-store.js');
const LS = await import('../js/leakstate.js'), P = await import('../js/progress.js'), TD = await import('../js/today.js'), LD = await import('../js/ladder.js'), B = await import('../js/backup.js');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const dump = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k.includes('club')) o[k] = localStorage.getItem(k); } return o; };
const derived = () => ({
  leaks: H.topLeaks(60), chances: C.summary(), leakState: LS.spots(), closed: LS.closedList(), hist: H.history.hands.length,
  progress: (() => { try { return P.progressHTML(); } catch (e) { return 'n/a:' + e.message.slice(0, 40); } })(),
  today: (() => { try { return TD.buildPlan(H); } catch (e) { return 'n/a:' + e.message.slice(0, 40); } })(),
  ladder: LD.load(), sched: localStorage.getItem('pc-sched-v1'),
});
// L-old fixture loads unchanged
const strip = (hs) => hs.map(h => ({ no: h.no, t: h.t, pos: h.pos, d: h.decisions.map(d => [d.street, d.chosen, d.grade, JSON.stringify(d.mix)]) }));
ok(same(strip(H.history.hands), strip(seed['poker-coach-history-v1'].hands)) && H.history.hands.every(h => h.mode === undefined), 'L-old fixture loads unchanged (hands, decisions, no mode field; existing migrations only add their own flags)');
const before = derived(), beforeDump = dump();

const mix = (f, c, r) => [{ t: 'f', label: 'Fold', freq: f }, { t: 'c', label: 'Call', freq: c }, { t: 'r', label: 'Bet', freq: r }];
const POS = ['UTG', 'UTG1', 'MP', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
const KINDS = ['table', 'balanced-fallback', 'estimate'];
let n = 0;
for (let i = 0; i < 36; i++) {
  const pos = POS[i % 8], heroI = 0;
  const game = { players: [{ isHero: true, cards: [i % 52, (i + 7) % 52], stack: 100 + (i % 5), totalIn: 0 }], positions: () => [pos], bb: 2, board: [], result: null };
  H.beginHand(game, 'clubwpt');
  const kind = KINDS[i % 3];
  const mk = (o) => { const r = { street: 'preflop', pos, sit: 'first in', chosen: i % 2 ? 'f' : 'r', mix: mix(0, 0.1, 0.9), quality: 'exact', mode: 'clubwpt', answerKind: kind, ...o }; if (kind === 'estimate') r.estimate = true; r.leak = H.leakOf(r); return r; };
  H.logDecision(mk({})); n++;
  H.logDecision(mk({ street: 'flop', facing: true, chosen: 'c', mix: mix(0.9, 0.05, 0.05), quality: 'solved' })); n++;
  game.players[0].stack += 1;
  H.endHand(game);
  H.closeOrbitIfDue({ pos, mode: 'clubwpt', orbit: 1 });
}
const after = derived(), afterDump = dump();
ok(same(before, after), '6-max derived values (Progress, leak list, chances, leak-closed state, Today plan, ladder, schedule) byte-identical after 36 ClubWPT hands');
ok(same(beforeDump, afterDump), 'every non-club localStorage key byte-identical (diff empty)');
LS.evaluate(H.history.leaks); ok(same(LS.spots(), before.leakState), 'LS.evaluate over 6-max leaks unchanged');
ok(H.history.orbit === seed['poker-coach-history-v1'].orbit && H.history.live == null, '6-max orbit and live hand untouched');

// ClubWPT records
const cs = JSON.parse(localStorage.getItem('pc-club-v1'));
ok(cs.hands.length === 36 && cs.hands.every(h => h.mode === 'clubwpt'), '36 club hands stored in pc-club-v1 with mode clubwpt');
const decs = cs.hands.flatMap(h => h.decisions);
ok(decs.length === n && decs.every(d => d.mode === 'clubwpt' && KINDS.includes(d.answerKind)), 'every club decision has mode + answerKind (' + decs.length + ')');
ok(new Set(decs.map(d => d.answerKind)).size === 3, 'all three answer kinds recorded');
const cl = H.topLeaks(60, 'clubwpt');
ok(cl.length > 0 && cl.every(l => l.mode === 'clubwpt'), 'club leaks via topLeaks(n, "clubwpt"): ' + cl.length);
ok(C.summary('clubwpt').length > 0 && C.accuracy('BTN first in', { mode: 'clubwpt' }).chances > 0, 'club chances via lookup(mode)');
ok(JSON.parse(localStorage.getItem('pc-chances-club-v1')).spots && !C.summary().some(s => s.chances === 0), 'club chances in pc-chances-club-v1');
const estLeaks = cl.reduce((s, l) => s + l.n, 0), nonEst = decs.filter(d => !d.estimate && d.leak).length;
ok(estLeaks === nonEst, 'estimate:true records never become leaks (' + estLeaks + ' = ' + nonEst + ')');
ok(H.history.hands.every(h => h.mode !== 'clubwpt') && Object.values(H.history.leaks).every(l => l.mode !== 'clubwpt'), 'no club record in the 6-max history');
// default (no mode) path still records to 6-max
const g6 = { players: [{ isHero: true, cards: [1, 2], stack: 100, totalIn: 0 }], positions: () => ['BTN'], bb: 2, board: [], result: null };
H.beginHand(g6); H.logDecision({ street: 'preflop', pos: 'BTN', sit: 'first in', chosen: 'f', mix: mix(0, 0.1, 0.9), quality: 'exact', leak: null }); H.endHand(g6);
ok(H.history.hands.length === before.hist + 1 && H.history.hands.at(-1).mode === undefined && C.accuracy('BTN first in').chances === (before.chances.find(s => s.where === 'BTN first in')?.chances || 0) + 1, 'a 6-max hand after the session still records as 6-max (no mode field)');

// backup contains the new data and restores equal
const bk = B.makeBackup(localStorage);
ok('pc-club-v1' in bk.stores && 'pc-chances-club-v1' in bk.stores, 'backup contains pc-club-v1 and pc-chances-club-v1');
const m2 = new Mem(); m2.setItem('junk', '1');
const r = B.applyBackup(m2, JSON.parse(JSON.stringify(bk)));
ok(r.ok && [...localStorage.m].every(([k, v]) => k === 'pc-backup-v1' || m2.getItem(k) === v) && m2.getItem('junk') === null, 'restore string-equal on every key');
globalThis.localStorage = m2; CLUB.reset(); C.reset();
ok(CLUB.hands().length === 36 && C.summary('clubwpt').length > 0, 'restored club hands and chances readable');
console.log(fails ? `FAIL (${fails})` : 'PASS'); process.exit(fails ? 1 : 0);

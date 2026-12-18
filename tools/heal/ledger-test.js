// HEAL W1-LEDGER gate (PLAN R1): one ledger. A fixed store with ClubWPT + 6-max hands, assisted, estimate and early decisions and
// more than 400 hands per table, dealt through the real hand recorder (history.js beginHand / logDecision / endHand). Checks:
//   - every screen function returns the same counts per window (ledger summary, the per-leak record, the Leaks list, Progress,
//     Analysis Stats and Leaks, the Report line's window);
//   - lifetime totals never fall when hands are added (B-126), past the 400-hand cap;
//   - every window carries a label; windows partition (stored + retired = all; days sum to all);
//   - a live leak's hands are pinned past the cap (B-129); a decision inside an unsaved hand is not counted (B-162).
//   node tools/heal/ledger-test.js      (exit 0/1, no browser, ~10 s)
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
globalThis.localStorage = new Mem(); globalThis.addEventListener = () => {};
let fails = 0; const ok = (c, m) => { if (!c) { console.log('  FAIL ' + m); fails++; } else if (process.env.V) console.log('  ok   ' + m); };
const H = await import('../../js/history.js'), CP = await import('../../js/club-post.js'), L = await import('../../js/club-post-leaks.js');
const LEDGER = await import('../../js/ledger.js'), AH = await import('../../js/all-hands.js'), PG = await import('../../js/progress.js'), AN = await import('../../js/analysis.js');
const CLUB = await import('../../js/club-store.js');
CP.setPoolCheck({ hash: 'h', inBand: true }, 'h');
const R = '23456789TJQKA'; const cd = (s) => R.indexOf(s[0]) * 4 + 'shdc'.indexOf(s[1]); const cds = (s) => s.split(' ').map(cd);
const REG = { reg: 0.8, casual: 0.2, fish: 0, bigfish: 0, maniac: 0 };
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const opt = (k, bb) => ({ k, bb, lo: bb - 0.4, hi: bb + 0.4 });
// one ClubWPT postflop decision; kind: 'graded' | 'assisted' | 'estimate' (early, no table answer yet)
function clubPost(kind) {
  const facing = rnd() < 0.6, street = rnd() < 0.5 ? 'flop' : 'turn', board = street === 'flop' ? 'Ks 7d 2c' : 'Ks 7d 2c 9h';
  const keys = facing ? ['fold', 'call', 'raise:12'] : ['check', 'bet:7'], pick = keys[Math.floor(rnd() * keys.length)];
  const chosen = rnd() < 0.6 ? pick : keys[Math.floor(rnd() * keys.length)];
  const opts = keys.map(k => opt(k, k === pick ? 0 : -(2 + 5 * rnd())));
  const pk = opts.find(o => o.k === pick), ch = opts.find(o => o.k === chosen);
  const r = { street, facing, need: facing ? 0.3 : null, pot: 20, players: rnd() < 0.3 ? 3 : 2, hero: cds(rnd() < 0.5 ? 'Ah Qc' : 'Kh Ac'), board: cds(board), mode: 'clubwpt', chosen: chosen[0],
    br: { pick, opts, bettor: facing ? 1 : null, live: [1], posterior: { 1: REG }, chosen, chosenBB: ch.bb, bestBB: pk.bb, lossBB: +(pk.bb - ch.bb).toFixed(2), pickLo: pk.lo, chosenHi: ch.hi, close: false } };
  if (kind === 'estimate') Object.assign(r, { answerKind: 'estimate', estimate: true, early: true, quality: 'estimate', grade: 'Not graded', gcls: 'n' });
  else Object.assign(r, { answerKind: 'table', quality: 'table', grade: chosen === pick ? 'Best' : 'Mistake', gcls: chosen === pick ? 'g' : 'r' });
  if (kind === 'assisted') r.assisted = true;
  r.postLeak = L.bookOf(r);
  return r;
}
// ClubWPT preflop: vs the table answer (pool) or Balanced only
function clubPre() {
  const bad = rnd() < 0.3, table = rnd() < 0.7;
  const r = { street: 'preflop', mode: 'clubwpt', chosen: 'f', mix: [{ t: 'r', freq: 1 }], quality: 'exact', grade: bad ? 'Mistake' : 'Best', gcls: bad ? 'r' : 'g' };
  if (table) r.pool = { grade: bad ? 'Mistake' : 'Best', gcls: bad ? 'r' : 'g' }, r.answerKind = 'table';
  return r;
}
// 6-max: Balanced exact spots (some with a priced leak), assisted, and ungraded estimates
function six() {
  const u = rnd();
  if (u < 0.1) return { street: 'preflop', chosen: 'f', mix: [{ t: 'f', freq: 1 }], quality: 'exact', grade: 'Best', gcls: 'g', assisted: true };
  if (u < 0.2) return { street: 'flop', chosen: 'c', mix: [], quality: 'estimate', estimate: true, grade: 'Not graded', gcls: 'n' };
  const bad = rnd() < 0.3;
  return { street: 'preflop', chosen: bad ? 'f' : 'r', mix: [{ t: 'r', freq: 1 }], quality: 'exact', grade: bad ? 'Mistake' : 'Best', gcls: bad ? 'r' : 'g',
    leak: bad ? { key: rnd() < 0.5 ? 'BTN first in|too tight' : 'CO first in|too tight', label: 'too tight', cost: 1, ev: rnd() < 0.8 ? 0.6 : 0 } : null };
}
const game = (stack = 100) => ({ players: [{ isHero: true, cards: [0, 1], stack, totalIn: 0, folded: false }, { name: 'v', cards: [2, 3], stack: 100, totalIn: 0 }], positions: () => ['BTN', 'BB'], bb: 1, board: cds('Ks 7d 2c'), totalPot: 6, result: null });
const real = Date.now; let now = 1_800_000_000_000; Date.now = () => now;
const dealt = { clubwpt: { hands: 0, post: 0, postAssisted: 0, postEst: 0, preT: 0, preB: 0 }, six: { hands: 0, graded: 0, assisted: 0, est: 0 } };
function deal(mode) {
  H.beginHand(game(), mode); const k = dealt[mode];
  const n = 1 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    let rec;
    if (mode === 'clubwpt') {
      const u = rnd();
      if (u < 0.25) { rec = clubPre(); rec.pool ? k.preT++ : k.preB++; }
      else if (u < 0.33) { rec = clubPost('assisted'); k.postAssisted++; }
      else if (u < 0.42) { rec = clubPost('estimate'); k.postEst++; }
      else { rec = clubPost('graded'); k.post++; }
    } else { rec = six(); if (rec.assisted) k.assisted++; else if (rec.estimate) k.est++; else k.graded++; }
    H.logDecision(rec);
  }
  const g = game(100 + Math.round((rnd() - 0.5) * 20)); H.endHand(g); k.hands++;
  now += 9 * 60e3; // 9 minutes a hand; ~5 days of play per 800 hands at 18 h a day is fine for windows
}
// ---- deal 520 hands per table in steps, checking that lifetime totals never fall ----
const keys = ['hands', 'n', 'ok', 'm', 'bb', 'decisions', 'ungraded', 'assisted'];
let prev = { clubwpt: null, six: null }, falls = [];
for (let step = 0; step < 26; step++) {
  for (let i = 0; i < 20; i++) { deal('clubwpt'); deal('six'); }
  if (step % 4 === 3) now += 864e5; // a new day every 80 hands
  for (const sc of ['clubwpt', 'six']) {
    const s = LEDGER.summary({ scope: sc, window: 'all' });
    if (prev[sc]) for (const k of keys) if (s[k] < prev[sc][k] - 1e-9) falls.push(`${sc} ${k} ${prev[sc][k]} -> ${s[k]} at step ${step}`);
    prev[sc] = s;
  }
}
const club = CLUB.load(), sixDb = H.history;
ok(club.hands.length === 400 && sixDb.hands.length === 400, `both stores hold the newest 400 hands (club ${club.hands.length}, six ${sixDb.hands.length}) after ${dealt.clubwpt.hands} + ${dealt.six.hands} dealt`);
ok(!falls.length, 'B-126: lifetime totals never fall as hands are added past the cap' + (falls.length ? ' — ' + falls.slice(0, 4).join('; ') : ''));
// ---- lifetime: the ledger equals what was dealt ----
const A = LEDGER.summary({ scope: 'clubwpt', window: 'all' }), S6 = LEDGER.summary({ scope: 'six', window: 'all' });
ok(A.hands === dealt.clubwpt.hands && S6.hands === dealt.six.hands, `hands played all time = hands dealt (club ${A.hands}/${dealt.clubwpt.hands}, six ${S6.hands}/${dealt.six.hands})`);
ok(A.n === dealt.clubwpt.post, `ClubWPT postflop graded spots all time = graded spots dealt (${A.n}/${dealt.clubwpt.post}); estimates and assisted left out`);
ok(A.assisted === dealt.clubwpt.postAssisted && A.pre.table.n === dealt.clubwpt.preT && A.pre.balanced.n === dealt.clubwpt.preB, `assisted ${A.assisted}/${dealt.clubwpt.postAssisted}; preflop vs this table ${A.pre.table.n}/${dealt.clubwpt.preT} and Balanced ${A.pre.balanced.n}/${dealt.clubwpt.preB} kept apart (B-198)`);
ok(A.ungraded >= dealt.clubwpt.postEst, `early estimates are counted as not graded (${A.ungraded} >= ${dealt.clubwpt.postEst})`);
ok(S6.n === dealt.six.graded && S6.assisted === dealt.six.assisted && S6.ungraded === dealt.six.est, `6-max graded ${S6.n}/${dealt.six.graded}, assisted ${S6.assisted}/${dealt.six.assisted}, not graded ${S6.ungraded}/${dealt.six.est}`);
ok(A.n === A.ok + A.m && S6.n === S6.ok + S6.m, 'right + mistakes = graded spots, both tables');
ok(A.per100Hands === Math.round(10 * 100 * A.bb / A.hands) / 10 && A.perSpot === Math.round(10 * 100 * A.bb / A.n) / 10, `B-132: BB lost per 100 hands played ${A.per100Hands} (headline) and per 100 spots ${A.perSpot} (labelled second number)`);
ok(S6.unpriced > 0 && S6.m > S6.unpriced, `6-max: unpriced mistakes are counted, not priced (${S6.unpriced} of ${S6.m})`);
ok(A.winrate && A.winrate.lo <= A.winrate.per100 && A.winrate.per100 <= A.winrate.hi && typeof A.winrate.buyins === 'number', `B-246: win rate ${A.winrate && A.winrate.per100} BB/100 (${A.winrate && A.winrate.lo} to ${A.winrate && A.winrate.hi}), ${A.winrate && A.winrate.buyins} buy-ins`);
ok(A.balancedPost && A.balancedPost.measured === false && /not|no Balanced/i.test(A.balancedPost.why), 'B-210: ClubWPT Balanced postflop reported as not measured, never 0');
// ---- the per-leak record (club-post.js) and the ledger agree, per id ----
const ids = CP.data().ids; let bad = [];
for (const id of L.BOOK_IDS) { const r = ids[id] || { n: 0, m: 0, loss: 0 }, l = A.leaks[id] || { n: 0, m: 0, loss: 0 }; if (r.n !== l.n || r.m !== l.m || Math.abs(r.loss - l.loss) > 0.11) bad.push(`${id} rec ${r.n}/${r.m}/${(+r.loss).toFixed(1)} ledger ${l.n}/${l.m}/${l.loss}`); }
ok(!bad.length, 'per leak: chances, mistakes and BB in the leak record = the ledger, all time, past the cap' + (bad.length ? ' — ' + bad.join('; ') : ''));
ok(L.BOOK_IDS.reduce((a, id) => a + ((ids[id] || {}).n || 0), 0) === A.n, 'every graded postflop spot is booked to one leak type or "other spots" (B-099 c)');
const rows = AH.clubPostLeaks(); bad = rows.filter(r => r.n !== A.leaks[r.id].n || r.m !== A.leaks[r.id].m).map(r => r.id);
ok(rows.length && !bad.length, `the Leaks list rows match the ledger (${rows.length} rows)` + (bad.length ? ' — ' + bad.join(',') : ''));
const ranked = CP.rankedLeaks();
ok(ranked.length && ranked.every(r => r.n === (r.led ? CP.data().ids[r.id].habits[r.habit].n : A.leaks[r.id].n)) /* v11-leaks: a habit-led row carries the habit's own count */ && CP.topLeak().id === ranked[0].id, `home card leak = first ranked leak (${CP.topLeak() && CP.topLeak().id}), same counts`);
// I-341 part 1: every row written now carries the app + table model version; retired days keep the tags they absorbed
{ const M = await import('../../js/model.js');
  ok(LEDGER.STAMP === M.STAMP_TAG && !!M.tagOf(LEDGER.STAMP) && M.tagOf(LEDGER.STAMP).model === M.MODEL_HASH && M.tagOf(LEDGER.STAMP).app === M.APP_VERSION, 'stamp = a<app>:<model hash> ' + LEDGER.STAMP);
  const stored = H.allHands();
  ok(stored.length > 0 && stored.every(h => h.v === LEDGER.STAMP), `every stored hand row carries the stamp (${stored.filter(h => h.v === LEDGER.STAMP).length} of ${stored.length})`);
  const ret = JSON.parse(localStorage.getItem(LEDGER.KEY) || '{}').retired || {}, rd = Object.values(ret).flatMap(x => Object.values(x));
  ok(rd.length > 0 && rd.every(d => Array.isArray(d.vs) && d.vs.includes(LEDGER.STAMP)), `retired day totals keep the tags they absorbed (${rd.length} days)`);
  const old = { t: 1, no: 1, v: 'a1:0000000000000000' }; LEDGER.stampRow(old); ok(old.v === 'a1:0000000000000000', 'a row with a stamp is never re-tagged'); }
// ---- Progress and Analysis read the same numbers ----
const pg = PG.clubSessionHTML();
const m1 = pg.match(/data-club-headline data-n="(\d+)" data-ok="(\d+)"/);
ok(m1 && +m1[1] === A.n && +m1[2] === A.ok, `Progress headline ${m1 && m1[1]}/${m1 && m1[2]} = ledger ${A.n}/${A.ok}`);
ok(pg.includes(A.label), `Progress names its window: "${A.label}"`);
const x = (table) => ({ settings: { table }, session: { t0: now - 3 * 3600e3, net: 0, hands: 20, pfN: 0, pfGood: 0 }, bb: 1, H, game: () => ({}), heroTurn: () => false });
const st = AN._tabs.stats(x('clubwpt')), lk = AN._tabs.leaks(x('clubwpt'));
ok(st.includes(`${A.pct}% right of ${A.n}`), `Analysis Stats long run: "${A.pct}% right of ${A.n}"`);
ok(st.includes(A.per100Hands.toFixed(1)) && /Balanced postflop<\/span><b>not measured/.test(st), 'Analysis Stats: BB per 100 hands from the ledger; Balanced postflop "not measured"');
const s6 = AN._tabs.stats(x('six'));
ok(s6.includes(`${S6.pct}% right of ${S6.n}`), `Analysis Stats 6-max: "${S6.pct}% right of ${S6.n}"`);
bad = rows.filter(r => !new RegExp(`data-club-leak="${r.id}"[^>]*>.*?<br>${r.n} spot`).test(lk)).map(r => r.id);
ok(!bad.length, 'Analysis Leaks lists every leak with the ledger\'s spot count' + (bad.length ? ' — missing ' + bad.join(',') : ''));
const dc = LEDGER.decisionCounts({ scope: 'clubwpt' });
ok(lk.includes(`${dc.graded} of ${dc.all} decisions graded`), `Analysis Leaks footer: ${dc.graded} of ${dc.all} decisions graded`);
// ---- windows: labels, partitions ----
const W = [{ window: 'all' }, { window: 'last', n: 50 }, { window: 'last', n: 1e9 }, { window: 'day' }, { window: 'session', since: now - 3600e3 }, { window: 'days', days: 2 }];
for (const w of W) for (const sc of ['clubwpt', 'six']) { const s = LEDGER.summary({ scope: sc, ...w }); ok(typeof s.label === 'string' && s.label.length > 2 && s.short, `${sc} ${JSON.stringify(w)}: labelled "${s.label}" (${s.n} spots, ${s.hands} hands)`); }
const last = LEDGER.summary({ scope: 'clubwpt', window: 'last', n: 1e9 });
const days = LEDGER.days('clubwpt', { last: 999 });
ok(days.reduce((a, d) => a + d.n, 0) === A.n && days.reduce((a, d) => a + d.hands, 0) === A.hands, `per-day points (retired days + stored) sum to all time: ${days.reduce((a, d) => a + d.n, 0)} spots in ${days.length} days`);
ok(last.n < A.n && last.storedHands === 400, `Report's window (stored hands) ${last.n} spots < all time ${A.n}, and says so in its label "${last.label}"`);
const l50 = LEDGER.summary({ scope: 'clubwpt', window: 'last', n: 50 }), tally = club.hands.slice(-50).reduce((a, h) => a + LEDGER.handTally(h).n, 0), byHand = club.hands.slice(-50).reduce((a, h) => a + AH.clubPostOf(h).n, 0);
ok(l50.n === tally && tally === byHand, `last 50 hands: ledger ${l50.n} = per-hand tally ${tally} = Hands list rows ${byHand}`);
// ---- pinning past the cap (B-129) ----
const pinned = H.pinnedHands('clubwpt'), cl = new Set(CP.closed());
ok(pinned.length > 0 && pinned.length <= H.PIN_MAX && pinned.every(h => h.decisions.some(d => d.cp && d.postLeak && !cl.has(d.postLeak) && L.isMistake(d))), `B-129: ${pinned.length} hands with an open leak's mistakes pinned past the cap`);
const top = CP.topLeak(), lh = LEDGER.leakHands(top.id, 999);
ok(lh.length > 0 && lh.some(h => !club.hands.includes(h)), `"Where it happened" for ${top.id} reaches pinned hands (${lh.length} hands)`);
// ---- B-162: a decision in a hand that was never saved leaves nothing behind ----
{
  const n0 = LEDGER.summary({ scope: 'clubwpt' }).n, c0 = L.BOOK_IDS.reduce((a, id) => a + ((CP.data().ids[id] || {}).n || 0), 0);
  H.beginHand(game(), 'clubwpt'); H.logDecision(clubPost('graded'));
  const c1 = L.BOOK_IDS.reduce((a, id) => a + ((CP.data().ids[id] || {}).n || 0), 0);
  ok(LEDGER.summary({ scope: 'clubwpt' }).n === n0 && c1 === c0, 'B-162: a graded decision in the live hand is not counted until the hand is saved');
  H.endHand(game());
  ok(LEDGER.summary({ scope: 'clubwpt' }).n === n0 + 1 && L.BOOK_IDS.reduce((a, id) => a + ((CP.data().ids[id] || {}).n || 0), 0) === c0 + 1, 'saved: counted once in both the record and the ledger');
}
// ---- reload: the ledger store and the hand stores read back the same totals ----
{
  const before = LEDGER.summary({ scope: 'clubwpt' });
  LEDGER.reset(); CLUB.reset();
  const after = LEDGER.summary({ scope: 'clubwpt' });
  ok(keys.every(k => Math.abs(after[k] - before[k]) < 1e-6), 'after a reload the lifetime totals are unchanged');
}
// ---- old-format record (before HEAL: no rules field, hands long gone): it migrates, the per-leak counts carry on as legacy ----
{
  localStorage.clear(); CLUB.reset(); LEDGER.reset(); CP.reset(); H.resetHistory();
  localStorage.setItem('pc-club-post-v1', JSON.stringify({ v: 1, ids: { 'club-post-fold-river': { n: 30, m: 12, loss: 20, seq: { f: '', l: '' }, last: 1 }, 'club-post-thin-value': { n: 30, m: 6, loss: 6, seq: { f: '', l: '' }, last: 1 } } }));
  CP.reset();
  const t = CP.topLeak(), s = LEDGER.summary({ scope: 'clubwpt' });
  ok(CP.data().rules === CP.RULES && t && t.id === 'club-post-fold-river' && t.n === 30 && t.m === 12, 'old record migrates; its per-leak counts carry on (top leak fold-river, 12 of 30): ' + JSON.stringify(t && { id: t.id, n: t.n, m: t.m }));
  ok(s.n === 60 && s.m === 18 && s.legacy && s.legacy.n === 60 && s.leaks['club-post-fold-river'].n === 30, `ledger all time counts the 60 legacy spots, labelled legacy (${s.n} spots, legacy ${s.legacy && s.legacy.n})`);
}
Date.now = real;
console.log(fails ? `ledger-test: FAIL (${fails})` : `ledger-test: all passed (${dealt.clubwpt.hands} ClubWPT + ${dealt.six.hands} 6-max hands; ${A.n} postflop graded spots, every screen agrees per window)`);
process.exit(fails ? 1 : 0);

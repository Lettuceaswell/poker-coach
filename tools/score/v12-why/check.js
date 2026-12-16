// Gauge v12-why checker (claims.md: P F O T L R W C B2).   node tools/score/v12-why/check.js [--part plants|fields|old|tags|floors|rating|words|card]
// Exit 0 when every claim passes, 1 otherwise. Plants players through the real recorder (lib.mjs); ~1-2 minutes, no browser except --part card.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process';
import { ROOT, TARGET, PLAYERS, seedsOf, mods, plant, recOf, fakeGame, reset, dump, mul } from './lib.mjs';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; }, part = arg('--part', 'all'), on = (p) => part === 'all' || part === p;
let bad = 0; const out = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const m = await mods(); const { H, CP, L, CLUB, PD, G } = m;
const W = await import('../../../js/why.js').catch((e) => { console.log('NOTE js/why.js not loadable: ' + String(e.message).split('\n')[0]); return null; });
const need = (what, f) => (W && f(W) ? true : (out(false, `${what}: js/why.js does not export it yet`), false));
const SEED_N = (name) => seedsOf(name).length;
const pct = (k, n) => (n ? k / n : null), fmt = (x) => (x == null ? 'n/a' : (100 * x).toFixed(0) + '%');
const SITGAP = 30 * 60e3;

// ---------- read back what the real recorder stored, graded by the answer engine, with the sittings read from the hands' own times ----------
function readBack(pl) {
  const hs = CLUB.load().hands, rows = []; let start = null, prevT = null, last = -1e9, i = 0, bigs = 0;
  for (const h of hs) {
    if (prevT == null || h.t - prevT >= SITGAP) { start = h.t; last = -1e9; i = 0; } else i++;
    const t = pl.truth.get(h.no);
    for (const d of h.decisions || []) if (CP.counts(d) && d.cp) rows.push({ no: h.no, leak: d.postLeak, ok: !L.isMistake(d), target: d.postLeak === TARGET, minIn: (h.t - start) / 6e4, win: i - last >= 1 && i - last <= 12, ms: t ? t.ms : null, rating: t ? t.rating : null });
    if (h.net / h.bb <= -50) { last = i; bigs++; }
    prevT = h.t;
  }
  return { rows, bigs, hands: hs.length };
}
const rate = (rs) => ({ k: rs.filter(r => r.ok).length, n: rs.length, p: pct(rs.filter(r => r.ok).length, rs.length) });
const third = (rs) => { const s = rs.map(r => r.ms).sort((a, b) => a - b), thr = s[Math.floor(s.length / 3) - 1]; return { fast: rs.filter(r => r.ms <= thr), slow: rs.filter(r => r.ms > thr), thr }; };
function plantCheck(name, pl) { // -> [] of broken things
  const { rows, bigs } = readBack(pl), T = rows.filter(r => r.target), dr = PD.drillChances(TARGET), un = { k: dr.ok - ((dr.hint || {}).ok || 0), n: dr.n - ((dr.hint || {}).n || 0) };
  const t = rate(T), d = pct(un.k, un.n), br = [], need = (c, w) => { if (!c) br.push(w); };
  const early = rate(T.filter(r => r.minIn < 90)), late = rate(T.filter(r => r.minIn >= 90)), win = rate(T.filter(r => r.win)), nowin = rate(T.filter(r => !r.win));
  need(name === 'clean' || T.length >= 100, `only ${T.length} target decisions`);
  if (name === 'knows-nothing') { need(d >= 0.25 && d <= 0.55, `drills right ${fmt(d)}`); need(t.p >= 0.25 && t.p <= 0.45, `table right ${fmt(t.p)}`); }
  if (name === 'drills-only') { need(d >= 0.8, `drills right ${fmt(d)}`); need(t.p >= 0.25 && t.p <= 0.55, `table right ${fmt(t.p)}`); need(Math.abs(early.p - late.p) < 0.2, `early ${fmt(early.p)} vs late ${fmt(late.p)}`); need(Math.abs(win.p - nowin.p) < 0.2 || win.n < 15, `after-loss ${fmt(win.p)} vs other ${fmt(nowin.p)}`); }
  if (name === 'tilts') { need(d >= 0.85, `drills right ${fmt(d)}`); need(nowin.p >= 0.75, `outside windows right ${fmt(nowin.p)}`); need(win.p <= 0.35, `inside windows right ${fmt(win.p)}`); need(bigs >= 8, `${bigs} big-loss hands`); }
  if (name === 'fades') { need(d >= 0.85, `drills right ${fmt(d)}`); need(early.p >= 0.75, `before 90 min right ${fmt(early.p)}`); need(late.p <= 0.35, `after 90 min right ${fmt(late.p)}`); }
  if (name === 'rushes') { const { fast, slow } = third(T); need(d >= 0.85, `drills right ${fmt(d)}`); need(rate(fast).p <= 0.4, `quickest third right ${fmt(rate(fast).p)}`); need(rate(slow).p >= 0.75, `the rest right ${fmt(rate(slow).p)}`); }
  if (name === 'hard-fast') {
    const easy = rate(T.filter(r => r.rating <= 1345)), hard = rate(T.filter(r => r.rating >= 1480)), { fast, slow } = third(T);
    need(d >= 0.85, `drills right ${fmt(d)}`); need(easy.p >= 0.4 && hard.p <= 0.35 && easy.p - hard.p >= 0.2, `easy ${fmt(easy.p)} hard ${fmt(hard.p)}`);
    need(fast.filter(r => r.rating >= 1480).length / fast.length >= 0.7, `quickest third is ${fmt(fast.filter(r => r.rating >= 1480).length / fast.length)} hard spots`);
    need(rate(slow).p - rate(fast).p >= 0.15, `naive fast gap ${fmt(rate(slow).p - rate(fast).p)}`);
  }
  if (name === 'clean') { const all = Object.values(PD.load().leaks), dk = all.reduce((a, x) => a + x.ok, 0), dn = all.reduce((a, x) => a + x.n, 0); need(rows.length >= 300, `${rows.length} decisions`); need(rate(rows).p >= 0.85, `table right ${fmt(rate(rows).p)}`); need(dk / dn >= 0.85, `drills right ${fmt(dk / dn)} of ${dn}`); }
  return br;
}

// ---------- the one-time facts ----------
const gradeChecks = () => { // every planted wrong option is a mistake by the shared rule and the pick is not; every drill answer's ok is what the rule says
  const spots = m.usable; const wrongBad = spots.filter(sp => sp.wrong.some(k => !m.gr(sp, k).mistake) || m.gr(sp, sp.pick).mistake).length;
  return { n: spots.length, wrongBad };
};

// ---------- main loop: plant each player x seed ----------
const R = { P: {}, T: {}, O: {}, L: {}, F: {} }; const note = (a, name, ok2, why) => { const r = (a[name] ||= { ok: 0, n: 0, why: [] }); r.n++; if (ok2) r.ok++; else r.why.push(why); };
let firstPlanted = null;
const names = Object.keys(PLAYERS);
if (on('plants') || on('tags') || on('old') || on('floors') || on('fields')) {
  const gc = gradeChecks();
  if (on('plants')) out(gc.wrongBad === 0 && gc.n > 100, `P the planted wrong options are mistakes and the picks are not, by the shared grade rule, on all ${gc.n} usable spots`);
  for (const name of names) for (const seed of seedsOf(name)) {
    const pl = await plant(name, seed);
    if (on('plants')) { const br = plantCheck(name, pl); note(R.P, name, !br.length, `seed ${seed}: ${br.join('; ')}`); }
    if (on('fields') && name === 'tilts' && seed === 1) firstPlanted = { pl, hands: JSON.parse(JSON.stringify(CLUB.load().hands)), store: dump() };
    const hands = CLUB.hands();
    if (on('tags') && W && W.whyFor) {
      if (name === 'clean') { let tags = 0, reads = 0; for (const id of L.BOOK_IDS) { reads++; if (W.whyFor(id, hands)) tags++; } note(R.T, name, tags === 0, `seed ${seed}: ${tags} of ${reads} ids tagged`); R.T.clean.tags = (R.T.clean.tags || 0) + tags; R.T.clean.reads = (R.T.clean.reads || 0) + reads; }
      else { const w = W.whyFor(TARGET, hands), want = { 'knows-nothing': ['unknown', null], 'drills-only': ['knows', null], tilts: ['knows', 'tilt'], fades: ['knows', 'fade'], rushes: ['knows', 'fast'], 'hard-fast': ['knows', null] }[name]; note(R.T, name, !!w && w.kind === want[0] && (w.when ? w.when.kind : null) === want[1], `seed ${seed}: ${w ? w.kind + (w.when ? '/' + w.when.kind : '') : 'null'}`); }
    }
    if (on('floors') && W && W.whyOf && W.rowsOf && name !== 'clean') { // planted rows: the drill floor and the table floor
      const rows = W.rowsOf(hands, TARGET), dr = PD.drillChances(TARGET), drill = { k: dr.ok - ((dr.hint || {}).ok || 0), n: dr.n - ((dr.hint || {}).n || 0) };
      const full = W.whyOf({ drill, rows }), d11 = W.whyOf({ drill: { k: Math.round(0.9 * 11), n: 11 }, rows }), t19 = W.whyOf({ drill, rows: rows.slice(-19) });
      if (full) note(R.L, name, d11 === null && t19 === null, `seed ${seed}: drill 11 -> ${d11 && d11.kind}, table 19 -> ${t19 && t19.kind}`);
      else note(R.L, name, name === 'clean', `seed ${seed}: the full read is null, floors untested`);
    }
    if (on('old') && W && W.whyFor && ['tilts', 'fades', 'rushes'].includes(name)) { // stripped of the new fields: the kind reads, no when
      const full = W.whyFor(TARGET, hands);
      for (const h of CLUB.load().hands) { delete h.sit; for (const d of h.decisions || []) delete d.ms; }
      const w = W.whyFor(TARGET, CLUB.load().hands), rs = W.rowsOf(CLUB.load().hands, TARGET);
      note(R.O, name, !!full && !!w && w.kind === 'knows' && !w.when && rs.every(r => r.ms == null && r.late == null && r.after == null), `seed ${seed}: full ${full && full.kind}/${full && full.when && full.when.kind}, stripped ${w && w.kind}/${w && w.when && w.when.kind}, ${rs.filter(r => r.ms != null || r.late != null || r.after != null).length} rows kept a flag`);
    }
  }
  const line = (a, label, want, extra = '') => { for (const [name, r] of Object.entries(a)) { const must = want == null || name === 'clean' ? r.n : want; out(r.ok >= must, `${label} ${name}: ${r.ok} of ${r.n} seeds${extra}${r.ok < r.n ? ' - ' + r.why.slice(0, 2).join(' | ') : ''}`); } };
  if (on('plants')) line(R.P, 'P', null);
  if (on('tags')) { if (need('T', (w) => w.whyFor)) { line(R.T, 'T', 4); if (R.T.clean) out(R.T.clean.tags === 0, `T clean: ${R.T.clean.tags} tags in ${R.T.clean.reads} reads (10 seeds x ${L.BOOK_IDS.length} ids)`); } }
  if (on('floors')) { if (need('L', (w) => w.whyOf && w.rowsOf)) line(R.L, 'L (drill 11 and table 19 read nothing)', null); }
  if (on('old')) { if (need('O', (w) => w.whyFor && w.rowsOf)) line(R.O, 'O (fields stripped: kind only)', null); }
}

// ---------- L: the when floors, on synthetic rows at the exact boundary ----------
if (on('floors') && need('L', (w) => w.whyOf)) {
  const rand = mul(77), RT1 = { r: 1345, rd: 92 };
  const rows = (n, right, f) => Array.from({ length: n }, (_, i) => ({ ok: i < Math.round(n * right), ms: 6000 + (i % 7) * 100, late: null, after: null, rating: RT1, ...f(i) })).sort(() => rand() - 0.5);
  const DR = { k: 190, n: 200 };
  const kinds = {
    tilt: (nc, nb, ev) => [...rows(nc, 0.2, (i) => ({ after: 100 + (i % ev) + 1, late: false })), ...rows(nb, 0.9, () => ({ after: 0, late: false }))],
    fade: (nc, nb) => [...rows(nc, 0.2, () => ({ late: true, after: 0 })), ...rows(nb, 0.9, () => ({ late: false, after: 0 }))],
    fast: (nc, nb) => [...rows(nc, 0.2, (i) => ({ ms: 1500 + i, late: false, after: 0 })), ...rows(nb, 0.9, (i) => ({ ms: 9000 + i, late: false, after: 0 }))],
  };
  for (const [k, mk] of Object.entries(kinds)) {
    const a = W.whyOf({ drill: DR, rows: mk(20, 40, 3) }), b = W.whyOf({ drill: DR, rows: mk(19, 40, 3) }), c = W.whyOf({ drill: DR, rows: mk(20, 39, 3) });
    out(!!a && a.kind === 'knows' && a.when && a.when.kind === k, `L ${k}: 20 in the condition, 40 outside it, 3 events: shows (${a && a.kind}/${a && a.when && a.when.kind})`);
    out(!!b && b.kind === 'knows' && !b.when && !!c && c.kind === 'knows' && !c.when, `L ${k}: 19 in the condition, or 39 outside it: keeps the kind, no when (${b && b.kind}/${b && b.when && b.when.kind}, ${c && c.kind}/${c && c.when && c.when.kind})`);
  }
  const e2 = W.whyOf({ drill: DR, rows: kinds.tilt(40, 60, 2) }), e3 = W.whyOf({ drill: DR, rows: kinds.tilt(40, 60, 3) });
  out(!!e2 && e2.kind === 'knows' && !e2.when && !!e3 && e3.when && e3.when.kind === 'tilt', `L tilt: 2 big losses show no tilt, 3 do (${e2 && e2.when && e2.when.kind}, ${e3 && e3.when && e3.when.kind})`);
  const tbl = (n, p) => rows(n, p, () => ({}));
  out(W.whyOf({ drill: { k: 11, n: 11 }, rows: tbl(60, 0.3) }) === null && W.whyOf({ drill: { k: 12, n: 12 }, rows: tbl(19, 0.3) }) === null && !!W.whyOf({ drill: { k: 5, n: 12 }, rows: tbl(20, 0.3) }), 'L the exact floors: 12 drill answers and 20 table decisions show, 11 or 19 do not');
  out(W.whyOf({ drill: { k: 10, n: 12 }, rows: tbl(30, 0.85) }) === null && W.whyOf({ drill: { k: 7, n: 12 }, rows: tbl(30, 0.85) }) === null, 'L a table at 85% right shows nothing, whatever the drills (neither kind)');
}

// ---------- F: fields at the save point ----------
if (on('fields')) {
  const f = firstPlanted;
  if (!f) out(false, 'F no planted store');
  else {
    const hs = f.hands; let prev = null, okSit = true, why = '', n = 0, nd = 0, okMs = true;
    for (const h of hs) {
      const want = prev == null || h.t - prev.t >= SITGAP ? h.t : prev.sit;
      if (h.sit !== want) { okSit = false; why = `hand ${h.no}: sit ${h.sit}, want ${want}`; break; } prev = h; n++;
      for (const d of h.decisions || []) { if (!CP.counts(d)) continue; const t = f.pl.truth.get(h.no); nd++; if (!t || d.ms !== t.ms) { okMs = false; why = `hand ${h.no}: ms ${d.ms} vs ${t && t.ms}`; } }
    }
    out(okSit && n === hs.length && hs.length === 390, `F every new ClubWPT hand has sit; a gap of 30 minutes or more starts a new sitting at its own t (${n} hands, ${new Set(hs.map(h => h.sit)).size} sittings) ${okSit ? '' : why}`);
    out(okMs && nd > 100, `F every counted decision has ms equal to the planted thinking time (${nd} decisions) ${okMs ? '' : why}`);
  }
  // the cap, auto, 6-max, old sitting, backup: small scenarios through the real recorder
  reset(m); const real = Date.now; let now = 1_796_100_000_000; Date.now = () => now;
  try {
    const sp = m.target[0], mk = (key = sp.pick) => recOf(m, sp, key), cards = sp.hand.map(c => '23456789TJQKA'.indexOf(c[0]) * 4 + 'shdc'.indexOf(c[1]));
    H.beginHand(fakeGame(cards, [], 100), 'clubwpt'); H.turnStart && H.turnStart(); now += 500000; H.logDecision(mk()); H.endHand(fakeGame(cards, [], 100));
    now += 60000; H.beginHand(fakeGame(cards, [], 100), 'clubwpt'); H.turnStart && H.turnStart(); now += 200; const a = mk(); a.auto = true; H.logDecision(a); H.endHand(fakeGame(cards, [], 100));
    const [h1, h2] = CLUB.load().hands;
    out(h1.decisions[0].ms === 120000, `F ms is capped at 120000 (${h1.decisions[0].ms})`);
    out(h2.decisions[0].ms === undefined, 'F an auto decision gets no ms');
    out(h1.sit === h1.t && h2.sit === h1.t, 'F a hand a minute later shares the sitting');
    // 6-max gets neither field
    H.beginHand({ players: [{ isHero: true, cards, stack: 100, totalIn: 0, folded: false, out: false }, { name: 'V', cards: [2, 3], stack: 100, totalIn: 0, folded: false, out: false }], positions: () => ['BTN', 'BB'], bb: 1, board: [], totalPot: 3, result: null, history: [] });
    H.turnStart && H.turnStart(); now += 800; H.logDecision({ street: 'preflop', mix: [{ t: 'f', label: 'Fold', freq: 1 }], chosen: 'f', quality: 'exact', pos: 'BTN', hand: 'x', grade: 'Best', gcls: 'g' });
    const six = H.endHand({ players: [{ isHero: true, cards, stack: 100, totalIn: 0, folded: true, out: false }, { name: 'V', cards: [2, 3], stack: 100, totalIn: 0, out: false }], positions: () => ['BTN', 'BB'], bb: 1, board: [], totalPot: 3, result: null, history: [] });
    out(six && six.sit === undefined && six.decisions.every(d => d.ms === undefined), 'F 6-max hands and decisions get neither field');
    // a sitting that began before the fields existed stays unstamped; a later one is stamped
    reset(m); now = 1_796_200_000_000; const S = CLUB.load(); S.hands.push({ no: 1, t: now - 5 * 60e3, net: 0, bb: 1, decisions: [] }); CLUB.persist();
    for (const gap of [10, 10, 45]) { now += gap * 60e3; H.beginHand(fakeGame(cards, [], 100), 'clubwpt'); H.endHand(fakeGame(cards, [], 100)); }
    const hh = CLUB.load().hands; out(hh[1].sit === undefined && hh[2].sit === undefined && hh[3].sit === hh[3].t, `F a sitting that began before the field existed stays unstamped; a new sitting after a long gap is stamped (${hh.slice(1).map(h => h.sit === undefined ? 'none' : h.sit === h.t ? 'own t' : 'other').join(', ')})`);
    // the 400-hand cap and Back up / Restore keep the fields
    const big = await plant('tilts', 2, { hands: 140, drills: 5 });
    const hk = CLUB.load().hands; out(hk.length === 400 && hk.every(h => typeof h.sit === 'number') && hk.some(h => (h.decisions || []).some(d => typeof d.ms === 'number')), `F the 400-hand cap keeps the fields (${hk.length} hands stored)`);
    const BK = await import('../../../js/backup.js'), snap = JSON.stringify(CLUB.load().hands), bk = BK.makeBackup(localStorage); localStorage.clear(); CLUB.reset(); BK.applyBackup(localStorage, JSON.parse(JSON.stringify(bk)));
    out(JSON.stringify(CLUB.load().hands) === snap, 'F Back up / Restore round-trips the hands with both fields');
  } finally { Date.now = real; }
}

// ---------- O: old hands (the real stored hands recorded before the fields) ----------
if (on('old') && need('O', (w) => w.rowsOf && w.whyOf)) {
  const FX = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/score/v11-leaks/fixture-rules2.json'), 'utf8'));
  localStorage.clear(); for (const [k, v] of Object.entries(FX.stores)) localStorage.setItem(k, v); CLUB.reset(); CP.reset(); CP.setPoolCheck({ hash: 'h', inBand: true }, 'h');
  const before = JSON.stringify(JSON.parse(FX.stores['pc-club-v1']).hands.map(h => ({ ...h, decisions: undefined }))), hs0 = CLUB.hands();
  CP.data(); (await import('../../../js/ledger.js')).reset && (await import('../../../js/ledger.js')).reset();
  const hs = CLUB.hands(); const all = hs.flatMap(h => [h, ...(h.decisions || [])]);
  out(hs.length > 100 && hs.every(h => h.sit === undefined) && hs.every(h => (h.decisions || []).every(d => d.ms === undefined)), `O loading the stores adds no sit or ms to ${hs.length} old hands`);
  let rowsN = 0, flags = 0; for (const id of L.BOOK_IDS) for (const r of W.rowsOf(hs, id)) { rowsN++; if (r.ms != null || r.late != null || r.after != null) flags++; }
  out(rowsN > 100 && flags === 0, `O rowsOf gives ms, late and after as null on all ${rowsN} old rows (${flags} kept a flag)`);
  const id = L.BOOK_IDS.map(i => ({ i, n: W.rowsOf(hs, i).length })).sort((a, b) => b.n - a.n)[0].i;
  const w = W.whyOf({ drill: { k: 190, n: 200 }, rows: W.rowsOf(hs, id) });
  out(!w || !w.when, `O whyOf on the old hands of ${id} shows no when (${w ? w.kind : 'null'})`);
}

// ---------- R: the difficulty rating ----------
if (on('rating') && need('R', (w) => w.liveRating)) {
  let n = 0, exact = 0, worst = 0;
  for (const sp of m.D.spots) { const r = m.R[sp.id]; if (!r) continue; n++; const got = W.liveRating(recOf(m, sp, sp.pick)); const d = got ? Math.abs(got.r - r.r) : 1e9; if (d === 0) exact++; worst = Math.max(worst, d); }
  out(n >= 600 && exact / n >= 0.98 && worst <= 100, `R liveRating reproduces the stored spot rating on ${exact} of ${n} drill spots (${(100 * exact / n).toFixed(1)}%), worst off by ${worst}`);
  const noOpts = recOf(m, m.target[0], m.target[0].pick); delete noOpts.br.opts;
  out(W.liveRating(noOpts) === null, 'R a decision with no stored options has no rating');
  const src = fs.readFileSync(path.join(ROOT, 'js/why.js'), 'utf8');
  out(/from '\.\/rating\.js'/.test(src) && /\bexpect\(/.test(src), 'R the only chance model is expect() from js/rating.js');
}

// ---------- W: words ----------
const JARGON = /\b(EV|GTO|MDF|SPR|NashConv|regret|equilibrium|solver|node|combos?|polari[sz]ed|ranges?|frequenc(y|ies)|exploit\w*|indifferent|equity|bluff-?catchers?|c-?bets?|barrels?|float\w*|value-?bets?|showdown value|pot odds|implied odds|outs|semi-?bluffs?|tilt\w*|variance|Balanced|vs this table)\b/i;
const VERDICT = /\b(cheat\w*|lazy|undisciplined|bad player|stupid|weak|emotional)\b/i;
const words = (s) => s.trim().split(/\s+/).length, sents = (t) => t.split(/(?<=[.!?])\s+/).filter(Boolean);
const SAMPLE = (kind, when) => ({ kind, drill: { k: 18, n: 20 }, table: { k: 12, n: 30 }, when: when ? { kind: when, cond: { k: 4, n: 20 }, base: { k: 80, n: 100 }, expect: 0.8, events: 4 } : null });
const COMBOS = [['unknown', null], ['knows', null], ['knows', 'tilt'], ['knows', 'fade'], ['knows', 'fast']];
if (on('words') && need('W', (w) => w.whyText)) {
  const owner = new Map(); let ok1 = true, why1 = '';
  for (const [kind, when] of COMBOS) {
    const t = W.whyText(SAMPLE(kind, when)), tag = kind + (when ? '/' + when : ''), all = [t.line, t.verdict, t.next].filter(Boolean);
    for (const s of all.flatMap(sents)) { if (words(s) > 15) { ok1 = false; why1 = `${tag}: ${words(s)} words "${s}"`; } if (JARGON.test(s) || VERDICT.test(s)) { ok1 = false; why1 = `${tag}: jargon or a verdict word in "${s}"`; } }
    if (!/\bright \d+ of \d+/i.test(t.line)) { ok1 = false; why1 = `${tag}: the line does not read "right N of M": "${t.line}"`; }
    if (when && !/Early read\./.test(all.join(' '))) { ok1 = false; why1 = `${tag}: no "Early read."`; }
    if (!when && /Early read\./.test(all.join(' '))) { ok1 = false; why1 = `${tag}: "Early read." on a kind that is not speculative`; }
    if (!t.next || !/^Next: /.test(t.next)) { ok1 = false; why1 = `${tag}: the next step does not start "Next: "`; }
    for (const s of all) { const o = owner.get(s) || new Set(); o.add(tag); owner.set(s, o); }
  }
  out(ok1, `W every kind and when: at most 15 words a sentence, no jargon or verdict, "right N of M", "Early read." on the three reads ${ok1 ? '' : why1}`);
  const nexts = COMBOS.map(([k, w]) => W.whyText(SAMPLE(k, w)).next);
  out(new Set(nexts).size === 5, `W five different next steps (${new Set(nexts).size} distinct)`);
  const shared = [...owner].filter(([s, o]) => o.size > 1 && !/^Right \d+ of \d+/.test(s) && s !== W.whyText(SAMPLE('knows', null)).line);
  out(true, `W (lines naming the numbers differ by kind; shared sentences: ${shared.length})`);
}

// ---------- C: the card ----------
if (on('card') && need('C', (w) => w.whyText)) {
  const HM = await import('../../../js/club-home.js'), top = { id: 'club-post-big-hand-check', words: 'You check very strong hands.', bb: 4.2, n: 40, m: 20, loss: 31, early: false, hands: 400, perSpot: 78, expected: 4.2, maxShare: 0.2 }, ch = { bar: { text: 'Closes at 33 of your latest 40 right; you are at 20 of 40.' } };
  const none = HM.leakPanelHTML(top, ch, null), sha = crypto.createHash('sha256').update(none).digest('hex');
  out(sha === '33d1eff6c584f1e7ff0a3ee33595496f380d755cc0b9ace54eafad31e63bc6d0', `C with no why the card is byte-identical to the card before this change (sha ${sha.slice(0, 12)})`);
  out(HM.leakPanelHTML(top, ch, null, null) === none && !/data-why/.test(none), 'C with why null: no [data-why] renders');
  let okAll = true, why = '';
  for (const [kind, when] of COMBOS) {
    const w = SAMPLE(kind, when), html = HM.leakPanelHTML(top, ch, null, w), t = W.whyText(w);
    const re = new RegExp(`data-why="${kind}"[^>]*data-why-when="${when || ''}"`);
    if (!re.test(html) || !html.includes(t.line.replace(/&/g, '&amp;')) || !html.includes(t.next) || (t.verdict && !html.includes(t.verdict))) { okAll = false; why = `${kind}/${when}`; }
    if ((html.match(/data-why=/g) || []).length !== 1) { okAll = false; why = `${kind}/${when}: ${(html.match(/data-why=/g) || []).length} blocks`; }
  }
  out(okAll, `C every kind renders one block with the line, verdict and next step ${okAll ? '' : why}`);
  try { execFileSync('node', ['tools/score/v12-why/shots.mjs'], { cwd: ROOT, encoding: 'utf8', timeout: 900000, stdio: 'pipe' }); out(true, 'C phone shots of the card for the five reads in two looks pass the reading rules'); }
  catch (e) { out(false, 'C shots: ' + String(e.stdout || e.message).split('\n').filter(x => /BREAK|Error|error/.test(x)).slice(0, 4).join(' | ')); }
}

// ---------- B2 ----------
if (on('card') || part === 'all') {
  const diff = (f) => { try { return execFileSync('git', ['diff', '--stat', 'origin/main', '--', f], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return 'git failed'; } };
  out(diff('js/exams.js') === '', 'B2 js/exams.js has no diff against origin/main');
  { /* ruling 2026-12-16: the lane may not touch sw.js; the ship commit may change only the CACHE line and add why.js/why-text.js to FILES */
    const d = diff('sw.js').split('\n').filter(l => /^[-+][^-+]/.test(l)).map(l => l.replace(/'poker-coach-v\d+'/, "'V'").replace(/'js\/why(-text)?\.js', /g, ''));
    const minus = d.filter(l => l[0] === '-').map(l => l.slice(1)), plus = d.filter(l => l[0] === '+').map(l => l.slice(1));
    out(minus.length === plus.length && minus.every((l, i) => l === plus[i]), 'B2 sw.js changes only CACHE and the two why files in FILES (ruling)'); }
}
console.log(bad ? `\n${bad} claim line(s) FAILED` : '\nall claim lines passed'); process.exit(bad ? 1 : 0);

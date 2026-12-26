// Gauge v25-session: the session log, its sync rules and its report. node tools/session-log-test.mjs (pure, under a second)
class LS { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
globalThis.localStorage = new LS();
const SL = await import('../js/session-log.js'), SY = await import('../js/sync.js'), B = await import('../js/backup.js'), O = await import('../js/opens.js'), { read } = await import('./session-report.mjs');
let bad = 0; const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) bad++; };
const store = () => SL.parse(localStorage.getItem(SL.KEY));
let t = 1e12, w = { s: 'Home', p: 'home' }; const mk = (dev = 'iPhone') => SL.create({ now: () => t, dev, where: () => ({ ...w }) });
let L = mk(); L.active(); t += 20e3;
L.drill({ src: 'today', ok: false, loss: 2.34, leak: 'club-post-light-call', first: true, id: 5 });
L.openWhy({ words: 40, miss: true, leak: 'club-post-light-call' }); t += 6e3; L.hidden(); t += 60e3; L.visible(); t += 6e3; L.closeWhy();
ok(store().s.length === 1 && store().s[0].x.p === 'home', 'leaving the app saves the session with its exit');
L.mark(); L.flush(); const wv = store().s[0].e.find(e => e[0] === 'w');
ok(wv[3] === 12, `time with the app hidden is not reading time (12 s, got ${wv[3]})`);
L = mk(); t += 60e3; L.active(); L.flush(); ok(store().s.length === 1, 'a reload inside 5 minutes carries the session on');
t += 6 * 60e3; L.active(); L.flush(); ok(store().s.length === 2, '5 quiet minutes start a new session');
{ const keep = localStorage.getItem(SL.KEY), n = store().s.length; localStorage.setItem(SL.KEY, keep); const U = SL.create({ now: () => t + 1e3, dev: 'iPhone', av: 181, where: () => ({ ...w }) }); U.active(); U.flush();
  ok(store().s.length === n + 1 && store().s.at(-1).av === 181, 'an app update starts a new session, stamped with its version'); localStorage.setItem(SL.KEY, keep); }
L.hand({ judged: [], net: -1, t: 1 }); L.hand({ judged: [{ ok: false, loss: 3, leak: 'x', ms: 900 }], net: 8, t: 2 }); L.hand({ judged: [{ ok: true, loss: 0, leak: 'x', ms: 900 }, { ok: false, loss: 4, leak: 'x', ms: 900 }], net: -8, t: 3 });
L.tap('act', 70); L.tap('act', 250); L.unit('today', true, 11, 9); L.drill({ src: 'drills', ok: true, loss: 0, leak: 'club-post-light-call', first: true, id: 6 }); L.flush();
const R = read(store());
ok(R.S3['wrong-won'].n === 1 && R.S3['wrong-won'].nextLossPerDecision === 2 && R.S3['wrong-lost'].ended === undefined && R.S3['wrong-lost'].endedPct === 100, 'four cells: a hand with nothing judged is in none; next-hand loss is per decision');
ok(R.S4.read.n === 1 && R.S4.read.missAgainPct === 0 && R.S4.skimmed.n === 0, 'a read Why is matched to the next first-sight answer on that leak');
ok(R.S5.act.over200Pct === 50 && R.continuation.meanDecisionsAfter === 1, 'tap delay bins and decisions after the day\'s set');
const big = SL.trim({ v: 1, s: Array.from({ length: 400 }, (_, i) => ({ id: i, dev: 'a', a: i, x: { p: 'home' }, lat: {}, e: Array.from({ length: 60 }, () => ['t', 1, 1, 0, 'club-post-light-call', 900]) })) });
ok(JSON.stringify(big).length <= SL.MAX_CHARS && big.s.length === 400 && big.s.at(-1).e.length === 60 && big.s[0].cut, 'the store stays under its cap; oldest details go first');
{ const a = JSON.stringify({ v: 1, s: [{ id: 1, dev: 'p', a: 9, x: {}, lat: {}, e: [] }] }), b = JSON.stringify({ v: 1, s: [{ id: 1, dev: 'p', a: 5, x: {}, lat: {}, e: [] }, { id: 3, dev: 'c', a: 4, x: {}, lat: {}, e: [] }] });
  const m = SL.parse(SL.merge(a, b)).s; ok(m.length === 2 && m[0].a === 9, 'two devices join; the longer copy of a session wins'); }
// sync
const H = (s) => SY.hashStores(SY.playStores(s)), D = (s, rev) => SY.decide({ ...JSON.parse(s.getItem('pc-sync-v1')), localHash: H(s), remoteRev: rev, localHasPlay: true });
{ const s = new LS(); s.setItem('pc-club-v1', '1'); s.setItem('pc-sync-v1', JSON.stringify({ baseRev: 3, baseHash: H(s), hashV: 3 }));
  s.setItem('pc-opens-v1', '{"v":1,"t":[1]}'); s.setItem(SL.KEY, '{"v":1,"s":[]}');
  ok(D(s, 4) === 'pull' && D(s, 3) === 'none', 'only opening the app is not a change: newer play loads, no "both changed"');
  ok(SL.KEY in SY.playStores(s) && !B.storeHasPlay(SL.KEY, '{"v":1,"s":[1]}'), 'the log still travels with a push, and never counts as play');
  s.setItem('pc-club-v1', '2'); ok(D(s, 4) === 'conflict', 'real play on both still asks'); }
{ const v2 = (after) => { const s = new LS(); s.setItem('pc-club-v1', '1'); s.setItem('pc-opens-v1', '{"v":1,"t":[1,2]}'); s.setItem('pc-sync-v1', JSON.stringify({ baseRev: 3, hashV: 2, baseHash: SY.hashStores(SY.playStores(s), []) })); after(s); SY.migrateHash(s); return s; };
  ok(D(v2(() => {}), 4) === 'pull', 'update to v179: an untouched device is unchanged');
  ok(D(v2(s => s.setItem('pc-opens-v1', '{"v":1,"t":[1,2,3]}')), 4) === 'pull', 'update to v179: the open that loaded the update is not a change');
  ok(D(v2(s => s.setItem('pc-club-v1', '9')), 4) === 'conflict', 'update to v179: unsynced play is still seen'); }
{ const s = new LS(); s.setItem('pc-opens-v1', '{"v":1,"t":[1,5]}'); s.setItem('pc-x', 'a'); SY.replaceStores(s, { 'pc-x': 'b', 'pc-opens-v1': '{"v":1,"t":[1,3]}' }, { join: true });
  ok(s.getItem('pc-x') === 'b' && s.getItem('pc-opens-v1') === '{"v":1,"t":[1,3,5]}', 'a pull joins the logs and replaces the play');
  SY.replaceStores(s, { 'pc-opens-v1': '{"v":1,"t":[9]}' }); ok(s.getItem('pc-opens-v1') === '{"v":1,"t":[9]}', 'a first sign-in does not mix in this device\'s older log'); }
console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exit(bad ? 1 : 0);

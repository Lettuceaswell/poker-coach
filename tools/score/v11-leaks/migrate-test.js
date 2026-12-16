// Gauge v11-leaks, claims L5 (record safety) and L6 (stage and exams), plus the new ids' machinery (rank, drill fall-through,
// close, reopen) through the real recorder.   node tools/score/v11-leaks/migrate-test.js   (exit 0/1, no browser, ~2 s)
// Fixture: fixture-rules2.json = a rules-2 record written by origin/main's code (make-fixture.mjs): 520 hands, the first 150 no
// longer stored, three closed leaks, and what origin/main's stage code said about it.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
Object.defineProperty(globalThis, 'localStorage', { value: new Mem(), configurable: true, writable: true }); globalThis.addEventListener = () => {};
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { console.log('  FAIL ' + m); fails++; } else if (process.env.V) console.log('  ok   ' + m); };
const FX = JSON.parse(fs.readFileSync(new URL('./fixture-rules2.json', import.meta.url), 'utf8'));
const CP = await import('../../../js/club-post.js'), L = await import('../../../js/club-post-leaks.js'), CLUB = await import('../../../js/club-store.js');
const ST = await import('../../../js/stage.js'), HM = await import('../../../js/club-home.js'), LEDGER = await import('../../../js/ledger.js'), BK = await import('../../../js/backup.js');
const NEW = L.NEW_IDS || [], BIG = 'club-post-big-hand-check', RIV = 'club-post-river-call';
let now = 1_796_000_000_000; Date.now = () => now;
const loadFx = () => { localStorage.clear(); for (const [k, v] of Object.entries(FX.stores)) localStorage.setItem(k, v); CLUB.reset(); CP.reset(); LEDGER.reset(); CP.setPoolCheck({ hash: 'h', inBand: true }, 'h'); };
const r3 = (x) => +(+x).toFixed(3);
const strip = () => { const fams = ST.families(), st = ST.getStage(); return (/<div class="cl-fixed"[^>]*>.*?<\/div>/.exec(HM.climbHTML({ stage: st.stage, name: st.name, next: st.next, of: fams.length, fixed: fams.filter(f => f.closed).length, closedList: [] })) || [''])[0]; };

// ---------- L5: the migration ----------
loadFx();
const old = JSON.parse(FX.stores[CP.KEY]), oldState = JSON.parse(FX.stores[CP.STATE_KEY]), O = old.ids[L.OTHER];
ok(old.rules === 2 && O && O.n > 0 && Object.values(oldState.ids).some(s => s.state === 'closed'), `fixture: a rules-2 store with "other spots" (${O.n} chances, ${O.m} mistakes) and closed leaks`);
const s = CP.data(); // loads and migrates
ok(CP.RULES === 3 && s.rules === 3 && JSON.parse(localStorage.getItem(CP.KEY)).rules === 3, 'the store is at rules 3 after one load');
ok(NEW.length === 2 && NEW.includes(BIG) && NEW.includes(RIV) && NEW.every(id => L.RECORD_IDS.includes(id) && L.LEAK_IDS.includes(id) && !L.STAGE_IDS.includes(id)), 'two new record ids: club-post-big-hand-check and club-post-river-call (listed as leaks, drill-backed since v12-drills, not in the stage count)');
{ // every existing id is byte-identical apart from the added habits field
  const bad = [];
  for (const [id, x] of Object.entries(old.ids)) {
    if (id === L.OTHER) continue;
    const y = { ...(s.ids[id] || {}) }; delete y.habits;
    if (JSON.stringify(y) !== JSON.stringify(x)) bad.push(id);
    for (const k of ['n', 'm', 'loss']) if ((s.ids[id] || {})[k] !== x[k]) bad.push(id + '.' + k);
    if (JSON.stringify((s.ids[id] || {}).seq) !== JSON.stringify(x.seq)) bad.push(id + '.seq');
  }
  ok(!bad.length, `every existing id's n / m / loss / seq (and the rest of its entry) is byte-identical${bad.length ? ' — changed: ' + bad.join(', ') : ''}`);
  ok(JSON.stringify(JSON.parse(localStorage.getItem(CP.STATE_KEY)).ids) === JSON.stringify(oldState.ids), 'every closed state is byte-identical (before any new judging)');
  for (const k of ['early', 'gate', 'legacy']) ok(JSON.stringify(s[k]) === JSON.stringify(old[k]), `store.${k} unchanged`);
}
{ // other + the two new ids sum to the old other
  const a = s.ids[L.OTHER] || { n: 0, m: 0, loss: 0 }, b = s.ids[BIG] || { n: 0, m: 0, loss: 0 }, c = s.ids[RIV] || { n: 0, m: 0, loss: 0 };
  ok(a.n + b.n + c.n === O.n && a.m + b.m + c.m === O.m && r3(a.loss + b.loss + c.loss) === r3(O.loss), `other + big-hand-check + river-call = old other: n ${a.n}+${b.n}+${c.n} = ${O.n}, m ${a.m}+${b.m}+${c.m} = ${O.m}, loss ${r3(a.loss + b.loss + c.loss)} = ${r3(O.loss)} BB`);
  // exactly the stored decisions of the two kinds moved; the gone hands' chances stayed in other
  const hs = CLUB.load().hands; let big = 0, riv = 0, wrong = 0, cp = 0, all = 0, bigM = 0;
  for (const h of hs) (h.decisions || []).forEach((d, i) => { const t = (FX.tags[h.no] || [])[i]; all++; if (d.cp === 1) cp++;
    if (t === 'big') { big++; if (d.postLeak !== BIG) wrong++; if (L.isMistake(d)) bigM++; } else if (t === 'river') { riv++; if (d.postLeak !== RIV) wrong++; } else if (NEW.includes(d.postLeak)) wrong++; });
  ok(b.n === big && c.n === riv && !wrong && b.m === bigM, `the stored spots moved and were re-tagged on their hands: big-hand-check ${b.n} (stored ${big}), river-call ${c.n} (stored ${riv}), wrong tags ${wrong}`);
  ok(cp === all, `every stored decision is still counted once (cp = 1 on ${cp} of ${all})`);
  const g = FX.expected.gone;
  ok(a.n >= g.other && a.n === O.n - big - riv && g.big > 0 && g.river > 0, `chances whose hands are gone stayed in other: ${g.other} gone (${g.big} + ${g.river} of them of the new kinds), other now ${a.n}`);
  // other's latest window = the stored chances that stayed (the gone hands' codes had already left the 100-code window here)
  ok(a.seq.l.length === Math.min(100, a.n - g.other) && a.seq.f === O.seq.f && [...a.seq.l].filter(ch => !((ch.charCodeAt(0) - 97) & 1)).length <= a.m, `other's sequence holds the ${a.seq.l.length} stored chances that stayed (of ${a.n}; ${g.other} are from hands that are gone)`);
  for (const id of NEW) { const x = s.ids[id], w = x && [...x.seq.l].filter(ch => !((ch.charCodeAt(0) - 97) & 1)).length; ok(x && x.seq.l.length === Math.min(100, x.n) && x.seq.f.length === Math.min(20, x.n) && (x.n > 100 || w === x.m), `${id}: its own sequence (${x && x.seq.l.length} codes, ${w} misses = m ${x && x.m})`); }
}
{ // habits were tallied from the stored hands; the two going-forward habits are empty
  const hb = {}; let sum = 0; for (const [id, x] of Object.entries(s.ids)) for (const [h, H] of Object.entries(x.habits || {})) { hb[h] = (hb[h] || 0) + H.n; sum += H.n; if (!L.habitIds(h).includes(id)) ok(false, `habit ${h} filed under ${id}`); }
  let want = 0; for (const h of CLUB.load().hands) for (const d of h.decisions || []) if (L.habitOf(d) && L.habitIds(L.habitOf(d)).includes(d.postLeak)) want++;
  ok(sum === want && sum > 0 && Object.keys(hb).every(h => L.HABIT_KEYS.includes(h)), `habit tallies rebuilt from the stored hands: ${sum} decisions over ${Object.keys(hb).join(', ')}`);
  ok(!hb['ft-raised'] && !hb['ft-behind'], 'old records (no raised / behind field) get neither of the two going-forward habits');
  for (const x of Object.values(s.ids)) for (const H of Object.values(x.habits || {})) ok(H.m <= H.n && H.loss >= 0 && H.last > 0, 'a habit tally holds n, m, loss, last') ;
}
{ // runs once
  const a1 = localStorage.getItem(CP.KEY), b1 = localStorage.getItem(CP.STATE_KEY), c1 = localStorage.getItem(CLUB.KEY);
  CLUB.reset(); CP.reset(); CP.data();
  ok(localStorage.getItem(CP.KEY) === a1 && localStorage.getItem(CP.STATE_KEY) === b1 && localStorage.getItem(CLUB.KEY) === c1, 'the migration runs once: a second load changes nothing');
}
{ // judged from here: the old closes hold, nothing old reopens or newly closes
  const before = FX.expected.closed.slice().sort();
  CP.evaluate();
  const after = CP.closed().filter(id => !NEW.includes(id)).sort();
  ok(JSON.stringify(after) === JSON.stringify(before), `after the first judging the old closed leaks are the same: ${after.join(', ')}`);
  for (const id of before) ok(JSON.stringify(JSON.parse(localStorage.getItem(CP.STATE_KEY)).ids[id]) === JSON.stringify(oldState.ids[id]), `${id}: closed state byte-identical after judging`);
}
// ---------- L6: stage and exams ----------
{
  const E = FX.expected, fams = ST.families();
  ok(JSON.stringify(ST.FAMILIES) === JSON.stringify(E.FAMILIES) && ST.FAMILIES.length === 7, `stage.js FAMILIES unchanged (${ST.FAMILIES.length} families)`);
  ok(JSON.stringify(fams.map(f => ({ fam: f.fam, ids: f.ids, closed: f.closed, positive: f.positive, skill: f.skill }))) === JSON.stringify(E.families), 'families(): closed, skill line and positive flags unchanged on the fixture');
  const st = ST.getStage();
  ok(st.stage === E.stage && st.inp.closed === E.inp.closed && st.inp.skillFams === E.inp.skillFams, `stage ${st.stage}, leaks fixed ${st.inp.closed}, skill families ${st.inp.skillFams}: unchanged`);
  ok(strip() === E.fixedLine && / of 7</.test(strip()), `the climb strip reads the same: ${strip().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}`);
  // a closed NEW id is a closed leak on Progress but does not join the stage count
  const stt = JSON.parse(localStorage.getItem(CP.STATE_KEY)); const keep = JSON.stringify(stt);
  stt.ids[BIG] = { state: 'closed', before: { pct: 40, n: 20, k: 8 }, now: { pct: 95, n: 20, k: 19 }, at: now, total: 60, shown: true, path: 'gain', reopens: [] };
  localStorage.setItem(CP.STATE_KEY, JSON.stringify(stt)); CP.reset();
  ok(CP.closed().includes(BIG) && ST.families().filter(f => f.closed).length === E.inp.closed && strip() === E.fixedLine, 'a closed new id does not change "fixed N of 7" (exits stay on the old seven, SPEC v12-drills stage decision)');
  localStorage.setItem(CP.STATE_KEY, keep); CP.reset();
  let diff = 'x'; try { diff = execFileSync('git', ['diff', '--stat', 'origin/main', '--', 'js/exams.js'], { cwd: new URL('../../../', import.meta.url).pathname, encoding: 'utf8' }); } catch (e) { diff = 'git failed: ' + e.message; }
  ok(diff.trim() === '', 'js/exams.js is untouched against origin/main');
}
// ---------- L5: Back up / Restore carries the new fields ----------
{
  const before = { a: localStorage.getItem(CP.KEY), b: localStorage.getItem(CP.STATE_KEY), c: localStorage.getItem(CLUB.KEY) };
  // a new decision with the two going-forward fields, through enrich, stored on a hand
  const d = { street: 'turn', chosen: 'c', facing: true, board: [44, 21, 2, 31], pot: 20, need: 0.2, mode: 'clubwpt' };
  CP.decorate(d, { brState: 'ready', to: null, hero: [20, 16], players: 3, bettor: 1, live: [1, 2], raised: true, behind: 1,
    br: { pick: 'fold', posterior: { 1: { reg: 1 }, 2: { reg: 1 } }, options: [{ key: 'fold', bb: 0, lo: -0.1, hi: 0.1 }, { key: 'call', bb: -5, lo: -5.4, hi: -4.6 }, { key: 'raise:12', bb: -8, lo: -8.4, hi: -7.6 }] } });
  ok(d.raised === true && d.behind === 1 && d.postLeak === 'club-post-light-call' && L.habitOf(d) === 'ft-raised', `enrich writes raised / behind; the decision reads as habit ${L.habitOf(d)}`);
  CP.recordDecision(d, now); CLUB.load().hands.push({ no: 9001, t: now, mode: 'clubwpt', bb: 10, net: -50, decisions: [d] }); CLUB.persist();
  const live = { a: localStorage.getItem(CP.KEY), b: localStorage.getItem(CP.STATE_KEY), c: localStorage.getItem(CLUB.KEY) };
  ok(/"ft-raised":\{"n":1,"m":1/.test(live.a) && /"raised":true,"behind":1/.test(live.c), 'the store holds the habit tally and the hand holds the two fields');
  const file = JSON.parse(JSON.stringify(BK.makeBackup(localStorage))), v = BK.validateBackup(file);
  localStorage.clear(); CLUB.reset(); CP.reset();
  BK.applyBackup(localStorage, v.backup || v.obj || file); CLUB.reset(); CP.reset(); CP.data();
  ok(localStorage.getItem(CP.KEY) === live.a && localStorage.getItem(CP.STATE_KEY) === live.b && localStorage.getItem(CLUB.KEY) === live.c, 'Back up / Restore round-trips the rules-3 stores byte for byte (habits, new ids, raised / behind)');
  ok(JSON.stringify(CP.habitsOf('club-post-light-call').find(h => h.habit === 'ft-raised')) === JSON.stringify({ habit: 'ft-raised', n: 1, m: 1, loss: 5, last: now, spot: L.HABIT_WORDS['ft-raised'].spot }), 'the restored store reads the habit back');
  // restoring an OLD (rules 2) backup migrates it the same way
  localStorage.clear(); CLUB.reset(); CP.reset();
  BK.applyBackup(localStorage, { app: BK.APP, backupVersion: BK.VERSION, createdAt: new Date(now).toISOString(), stores: FX.stores }); CLUB.reset(); CP.reset(); CP.data();
  ok(localStorage.getItem(CP.KEY) === before.a && localStorage.getItem(CLUB.KEY) === before.c, 'restoring a rules-2 backup migrates to the same rules-3 record');
}
// ---------- the new ids' machinery through the real recorder ----------
{
  const R = '23456789TJQKA'; const cd = (x) => R.indexOf(x[0]) * 4 + 'shdc'.indexOf(x[1]); const cds = (x) => x.split(' ').map(cd);
  const REG = { reg: 0.8, casual: 0.2 };
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  const mk = (kind, chosenOf) => {
    const facing = kind !== 'big', keys = facing ? ['fold', 'call', 'raise:12'] : ['check', 'bet:7'];
    const v = rnd(), pick = kind === 'big' ? (v < 0.6 ? 'bet:7' : 'check') : kind === 'river' ? (v < 0.55 ? 'fold' : 'call') : (v < 0.6 ? 'fold' : 'call');
    const opts = keys.map(k => ({ k, bb: k === pick ? 0 : -(4 + 4 * rnd()) })).map(o => ({ ...o, lo: o.bb - 0.4, hi: o.bb + 0.4 }));
    const base = kind === 'big' ? { street: 'river', hero: cds('7h 7c'), board: cds('Ks 7d 2c 9h 4s') } : kind === 'river' ? { street: 'river', hero: cds('Kh Qc'), board: cds('Ks 7d 2c 9h 4s') } : { street: 'flop', hero: cds('Jh Th'), board: cds('Kh 7h 2c') };
    const r = { ...base, facing, need: facing ? 0.28 : null, pot: 20, players: 2, mode: 'clubwpt', answerKind: 'table', br: { pick, opts, pot: 20, bettor: facing ? 1 : null, live: [1], posterior: { 1: REG } } };
    const chosen = chosenOf(pick, keys), pk = opts.find(o => o.k === pick), ch = opts.find(o => o.k === chosen);
    Object.assign(r.br, { chosen, chosenBB: ch.bb, bestBB: pk.bb, lossBB: +(pk.bb - ch.bb).toFixed(2), pickLo: pk.lo, chosenHi: ch.hi, close: false });
    r.hclass = L.handClassOf(r.hero, r.board); r.postLeak = L.bookOf(r); return r;
  };
  const fresh = () => { localStorage.clear(); CLUB.reset(); CP.reset(); LEDGER.reset(); CP.setPoolCheck({ hash: 'h', inBand: true }, 'h'); CP.setHandCount(() => 500); };
  for (const [kind, id, wrong] of [['big', BIG, 'check'], ['river', RIV, 'call']]) {
    fresh();
    for (let i = 0; i < 30; i++) CP.recordDecision(mk(kind, () => wrong), ++now);                       // the new type's classic fault
    for (let i = 0; i < 12; i++) CP.recordDecision(mk('ft', (p) => (i < 6 ? 'call' : p)), ++now);       // a smaller drill-backed leak
    const top = CP.topLeak(), dt = CP.drillTop(), rows = CP.progressRows(), c = CP.chances(id);
    ok(top && top.id === id && top.words === L.LEAK_ACT_WORDS[id][wrong], `${id} ranks as the top leak with its own sentence: "${top && top.words}"`);
    ok(dt && dt.id === id && L.LEAK_IDS.includes(dt.id), `v12-drills: the drill target is the new leak itself (${dt && dt.id}), no longer a fall-through`);
    ok(rows.some(r => r.id === id && r.words === top.words && r.spot === L.SPOT_WORDS[id] && r.chances.before.n === 20 && r.price) && c.before.n === 20 && c.now.n === 10 && c.gate && c.gate.base, `${id} has a Progress row, before -> now and the one-button gate`);
    ok(HM.goalName(id, top.words) && !/^You /.test(HM.goalName(id, top.words)), `home goal name: "${HM.goalName(id, top.words)}"`);
    // he learns: right from here on -> it closes (gain path, beating one button), with the closed words; then he slips -> it reopens
    let closedAt = 0; for (let i = 0; i < 120 && !closedAt; i++) { CP.recordDecision(mk(kind, (p) => p), ++now); if (CP.closed().includes(id)) closedAt = i + 1; }
    const pc = CP.pendingClosed().find(m => m.id === id);
    ok(closedAt > 0 && pc && pc.words === L.CLOSED_WORDS[id], `${id} closes after ${closedAt} right answers, closed words: "${pc && pc.words}"`);
    ok(!CP.rankedLeaks().some(l => l.id === id) && ST.families().every(f => !f.closed), 'closed: off the ranked list, and the stage count has no new family');
    let reopened = 0; for (let i = 0; i < 40 && !reopened; i++) { CP.recordDecision(mk(kind, () => wrong), ++now); if (!CP.closed().includes(id)) reopened = i + 1; }
    ok(reopened > 0 && CP.pendingReopened().some(m => m.id === id), `${id} reopens after ${reopened} slips`);
  }
  // B2: a withheld / assisted / estimate / auto decision never counts on a new id
  fresh();
  for (const patch of [{ assisted: true }, { estimate: true }, { answerKind: 'estimate' }, { mode: 'sixmax' }]) CP.recordDecision({ ...mk('big', () => 'check'), ...patch }, ++now);
  ok(!CP.data().ids[BIG], 'B2: assisted, estimate, withheld (answerKind estimate) and non-ClubWPT decisions never count on a new id');
}
console.log(fails ? `migrate-test: FAIL (${fails} of ${n})` : `migrate-test: all ${n} checks passed (L5 record safety, L6 stage and exams, the two new ids rank, close and reopen)`);
process.exit(fails ? 1 : 0);

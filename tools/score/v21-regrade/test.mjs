// Gauge v21-regrade G1-G4, G6 on a copy of the real record (counts only are printed).   node tools/score/v21-regrade/test.mjs [seed]
// Truth: rows.json from the v19 audit (5 seeds). PC_PROFILE / PC_AUDIT point elsewhere if needed.
import fs from 'fs'; import os from 'os'; import { fork } from 'child_process';
const PROFILE = process.env.PC_PROFILE || os.homedir() + '/.local/share/poker-sync/profiles/lettuceaswell/current.json';
const AUDIT = process.env.PC_AUDIT || os.homedir() + '/.local/share/poker-coach-audit/2026-12-22/rows.json';
const st = JSON.parse(fs.readFileSync(PROFILE)).stores, mem = new Map(Object.entries(st));
globalThis.localStorage = { getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k), key: i => [...mem.keys()][i], get length() { return mem.size; } };
const BR = await import('../../../js/postflop/poolbr.js'), CLUB = await import('../../../js/club-store.js'), RG = await import('../../../js/regrade.js'), { rebuild } = await import('../../../js/rebuild-spot.js');
const hands = () => [...new Set([...CLUB.load().hands, ...(CLUB.load().pinned || [])])];
const jobsOf = () => { const jobs = []; for (const h of hands()) { const s = rebuild(h).spots; for (const x of s) if (x.ok && x.d.answerKind === 'table') jobs.push({ h, d: x.d, spot: x.spot }); } return jobs; };
if (process.argv[2] === 'worker') { const J = jobsOf(), seed = +process.argv[3] || 0, ask = (o, i) => BR.brAnswer(J[i].spot, seed ? { ...o, seed: seed + i + (o.seed || 0) } : o); process.on('message', ({ i }) => { const looks = []; let x; while ((x = RG.decideLook(J[i], looks)).ask) looks.push(ask(x.ask, i)); process.send({ i, r: x.use, deep: looks.length > 1 }); }); }
else {
  const CP = await import('../../../js/club-post.js') , L = await import('../../../js/ledger.js'), CPL = await import('../../../js/club-post-leaks.js');
  CP.setPoolCheck(JSON.parse(fs.readFileSync('data/pool-check.json')), BR.PERSONA_HASH);
  let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
  const snap = () => JSON.parse(JSON.stringify(CP.data())), a = snap(); CP.rebook(); const b = snap(), diff = [];
  const cmp = (p, x, y) => { for (const k of new Set([...Object.keys(x || {}), ...Object.keys(y || {})])) { const u = x?.[k], v = y?.[k]; if (u && typeof u === 'object' || v && typeof v === 'object') cmp(p + '.' + k, u || {}, v || {}); else if (typeof u === 'number' || typeof v === 'number') { if (k !== 'last' && Math.abs((u || 0) - (v || 0)) > 0.05) diff.push(`${p}.${k} ${u} -> ${v}`); } else if (u !== v) diff.push(`${p}.${k} ${u} -> ${v}`); } };
  cmp('', a.ids, b.ids); ok(!diff.length, 'G1 rebooking with no change moves nothing' + (diff.length ? '\n   ' + diff.slice(0, 20).join('\n   ') : ''));
  const gm = () => Object.values(CP.data().ids).reduce((x, L) => x + L.m, 0) - hands().flatMap(h => h.decisions).filter(d => d.cp && CPL.isMistake(d)).length, gm0 = gm();
  const sum = (s, k) => Object.values(s.ids).reduce((x, L) => x + (L[k] || 0), 0), top0 = CP.rankedLeaks().map(l => [l.id.slice(10), l.n, l.m, l.loss, l.bb]);
  const n0 = hands().flatMap(h => h.decisions).filter(d => d.cp).length;
  // price everything in parallel, then apply in the order the phone would
  const jobs = jobsOf(); let deepN = 0;
  const ans = new Map(), t0 = Date.now(); let k = 0;
  await Promise.all(Array.from({ length: 14 }, () => new Promise(res => { const w = fork(process.argv[1], ['worker', process.argv[2] || '0']); const go = () => { if (k >= jobs.length) { w.kill(); return res(); } w.send({ i: k }); k++; }; w.on('message', m => { ans.set(jobs[m.i].d, m.r); if (m.deep) deepN++; go(); }); go(); })));
  const tally = {}; let j; while ((j = RG.next())) { const o = RG.apply(j, ans.get(j.d)); tally[o] = (tally[o] || 0) + 1; }
  const c = snap(), ds = hands().flatMap(h => h.decisions.map(d => ({ h, d }))), cp = ds.filter(x => x.d.cp), gone = n0 - cp.length;
  console.log('priced', jobs.length, 'in', Math.round((Date.now() - t0) / 1000) + 's', tally, 'needed the deep look', deepN, 'left the record', gone, 'could not rebuild', ds.filter(x => x.d.rg === 2).length);
  ok(sum(b, 'n') - gone === sum(c, 'n') , `G2 chances ${sum(b, 'n')} = ${sum(c, 'n')} + ${gone} withheld`);
  const m = cp.filter(x => CPL.isMistake(x.d)); ok(sum(c, 'm') === m.length + gm0, `G2 mistakes in the store ${sum(c, 'm')} = marks on the hands ${m.length} + ${gm0} from hands long gone`);
  const lt = L.clubPost ? L.clubPost({ window: 'all' }) : null; if (lt) console.log('   ledger', JSON.stringify(lt).slice(0, 200));
  const rows = JSON.parse(fs.readFileSync(AUDIT)).filter(r => !r.err && r.own && r.app === 'mistake'), find = (r) => ds.find(x => x.h.no === r.no && x.h.t === r.t && x.d.street === r.st && x.d.line === r.line);
  const left = (v) => rows.filter(r => r.v === v).map(r => ({ r, x: find(r) })).filter(q => q.x), red = (q) => q.x.d.cp && CPL.isMistake(q.x.d);
  const NP = left('NOT PROVEN'), HO = left('HOLDS'), DE = left('DEPENDS'); let npRed = NP.filter(red).length, lost = HO.filter(q => !red(q));
  { const T = AUDIT.replace('rows.json', 'truth24.json'); if (fs.existsSync(T)) { const by = new Map(JSON.parse(fs.readFileSync(T)).map(o => [[o.no, o.t, o.st, o.line].join(), o.v])); console.log(`   (5-draw truth: not proven ${npRed} of ${NP.length} still marked, solid lost ${lost.length} of ${HO.length})`); const all = [...NP, ...HO], v = (q) => by.get([q.r.no, q.r.t, q.r.st, q.r.line].join()); NP.length = HO.length = 0; for (const q of all) (v(q) === 'HOLDS' ? HO : NP).push(q); npRed = NP.filter(red).length; lost = HO.filter(q => !red(q)); } }
  ok(npRed <= 4, `G3 not proven: ${npRed} of ${NP.length} still marked (bar 4)`); ok(lost.length <= 2, `G3 solid mistakes lost: ${lost.length} of ${HO.length} (bar 2) ${lost.map(q => q.x.d.answerKind + ':' + (q.x.d.gate || q.x.d.br?.tier)).join(', ')}`); console.log('   depends:', DE.filter(red).length, 'of', DE.length, 'still marked');
  const off = cp.filter(({ d }) => d.rg === 1).filter(({ d }) => { const mk = CPL.isMistake(d); const q = /(\d+(?:\.\d+)?) BB/.exec(d.rs?.verdict || ''); return mk !== (d.gcls === 'r') || mk !== (d.br.tier === 'mistake') || (mk && q && !(d.rs.verdict.includes(Math.abs(d.br.lossBB).toFixed(1)))); });
  ok(!off.length, `G4 word, tier and sentence agree${off.length ? ': ' + off.length + ' off, e.g. ' + JSON.stringify([off[0].d.grade, off[0].d.gcls, off[0].d.br, off[0].d.rs?.verdict]).slice(0, 700) : ''}`);
  const news = RG.news(); ok(/wrong/.test(news) && RG.news() === '', 'G6 told once: ' + news);
  console.log('leaks before', JSON.stringify(top0)); console.log('leaks after ', JSON.stringify(CP.rankedLeaks().map(l => [l.id.slice(10), l.n, l.m, l.loss, l.bb])));
  process.exit(bad ? 1 : 0);
}

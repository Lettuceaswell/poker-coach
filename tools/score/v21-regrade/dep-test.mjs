// "Depends on the table" on his own mistakes (regrade.js nextDep/applyDep), on a copy of the real record; only counts are printed.
//   node tools/score/v21-regrade/dep-test.mjs [seed]
// Truth: the v19 audit (rows.json, 3 deep seeds per table). D1 every mark the audit calls soft at a tight or loose table is found (bar: miss at most 1).
// D2 of the marks that hold at both, at most 2 are taken off. D3 the books balance (chances kept, mistakes = marks). D4 word, tier and grade agree. D5 checked once.
import fs from 'fs'; import os from 'os'; import { fork } from 'child_process';
const PROFILE = process.env.PC_PROFILE || os.homedir() + '/.local/share/poker-sync/profiles/lettuceaswell/current.json';
const AUDIT = process.env.PC_AUDIT || os.homedir() + '/.local/share/poker-coach-audit/2026-12-22/rows.json';
const mem = new Map(Object.entries(JSON.parse(fs.readFileSync(PROFILE)).stores));
globalThis.localStorage = { getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k), key: i => [...mem.keys()][i], get length() { return mem.size; } };
const BR = await import('../../../js/postflop/poolbr.js'), CLUB = await import('../../../js/club-store.js'), RG = await import('../../../js/regrade.js'), { rebuild } = await import('../../../js/rebuild-spot.js');
const CP = await import('../../../js/club-post.js'), CPL = await import('../../../js/club-post-leaks.js'), G = await import('../../../js/grade.js');
const hands = () => [...new Set([...CLUB.load().hands, ...(CLUB.load().pinned || [])])];
const jobs = () => hands().flatMap(h => { const s = rebuild(h).spots; return s.filter(x => x.ok && x.d.answerKind === 'table' && x.d.br && CPL.isMistake(x.d)).map(x => ({ h, d: x.d, spot: x.spot })); });
if (process.argv[2] === 'worker') { const J = jobs(), seed = +process.argv[3] || 0; process.on('message', (i) => { const alt = {}; for (const p of ['tight', 'loose']) alt[p] = BR.brAnswer(J[i].spot, seed ? { ...RG.DEP_ASK(p), seed: seed + i } : RG.DEP_ASK(p)); process.send({ i, alt }); }); }
else {
  CP.setPoolCheck(JSON.parse(fs.readFileSync('data/pool-check.json')), BR.PERSONA_HASH);
  let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
  const all = () => hands().flatMap(h => h.decisions.map(d => ({ h, d }))), sum = (k) => Object.values(CP.data().ids).reduce((x, L) => x + (L[k] || 0), 0);
  const marks = () => all().filter(x => x.d.cp && CPL.isMistake(x.d)).length;
  // old marks waiting for the v21 pass would hide from nextDep: call them settled here (this test is about the second step)
  for (const { d } of all()) if (!d.rg) d.rg = 2;
  const J = jobs(), ans = new Map(), n0 = sum('n'), gone = sum('m') - marks(); let k = 0; const t0 = Date.now();
  await Promise.all(Array.from({ length: +process.env.PROCS || 12 }, () => new Promise(res => { const w = fork(process.argv[1], ['worker', process.argv[2] || '0']), go = () => k < J.length ? w.send(k++) : (w.kill(), res()); w.on('message', m => { ans.set(J[m.i].d, m.alt); go(); }); go(); })));
  const was = new Set(J.map(j => j.d)); let j, n = 0; while ((j = RG.nextDep())) { n++; RG.applyDep(j, ans.get(j.d)); if (n > 500) break; }
  const rows = JSON.parse(fs.readFileSync(AUDIT)).filter(r => !r.err && r.own), of = (r) => all().find(x => x.h.no === r.no && x.h.t === r.t && x.d.street === r.st && x.d.line === r.line);
  const T = rows.map(r => ({ r, x: of(r) })).filter(q => q.x && was.has(q.x.d) && q.r.v !== 'NOT PROVEN'), soft = (r) => ['tight', 'loose'].some(p => r.alt[p] <= BR.flipBar(r.pot));
  const S = T.filter(q => soft(q.r)), H = T.filter(q => !soft(q.r)), found = S.filter(q => q.x.d.br.dep).length, lost = H.filter(q => q.x.d.br.dep).length;
  console.log(`checked ${n} mistakes in ${Math.round((Date.now() - t0) / 1000)}s, now "${G.DEP_WORD}": ${all().filter(x => x.d.br?.dep).length}`);
  ok(S.length - found <= 1, `D1 soft marks found: ${found} of ${S.length}`); ok(lost <= 2, `D2 solid marks taken off: ${lost} of ${H.length} (bar 2)`);
  ok(sum('n') === n0 && sum('m') === marks() + gone, `D3 books: chances ${n0} -> ${sum('n')}, mistakes ${sum('m')} = ${marks()} + ${gone}`);
  const dep = all().filter(x => x.d.br?.dep).map(x => x.d); ok(dep.every(d => { const g = G.recordGrade(d).table; return !CPL.isMistake(d) && g.label === G.DEP_WORD && g.cls === 'y' && d.gcls === 'y' && d.br.tier === 'close' && g.note; }), 'D4 word, tier and grade agree');
  ok(RG.nextDep() === null, 'D5 each is checked once'); process.exit(bad ? 1 : 0);
}

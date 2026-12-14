#!/usr/bin/env node
// ROADMAP B.1 (AUDIT #1): Home says how many recent decisions didn't count (coach's pick on screen), and one tap turns the coach
// to "After I act". node tools/count-note-test.js
const { startServer, launch } = await import('./score/v2/lib.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const srv = await startServer('.'), br = await launch();
const open = async (settings) => {
  const pg = await br.newPage({ viewport: { width: 430, height: 932 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('poker-coach-v1', JSON.stringify(s)); sessionStorage.setItem('seeded', '1'); } }, settings);
  await pg.goto(srv.origin + '/index.html'); await pg.waitForSelector('#modeCash', { timeout: 20000 });
  return { pg, errs };
};
{ // an old phone: saved coach 'always'
  const { pg, errs } = await open({ settings: { coach: 'always' } });
  const vis = await pg.isVisible('#countNote'), txt = await pg.textContent('#countNoteTxt'), btn = await pg.isVisible('#countNoteBtn');
  ok(vis && btn && /won.t count/.test(txt), `coach always: Home shows the notice with the button ("${txt}")`);
  await pg.click('#countNoteBtn');
  const after = await pg.evaluate(() => JSON.parse(localStorage.getItem('poker-coach-v1')).settings.coach);
  ok(after === 'after' && !(await pg.isVisible('#countNote')), `one tap: coach saved as "${after}", notice gone`);
  const box = await pg.locator('#countNoteBtn').boundingBox().catch(() => null);
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await pg.close();
}
{ // fresh install: no notice
  const { pg, errs } = await open({});
  ok(!(await pg.isVisible('#countNote')), 'fresh install (coach after, no hands): no notice');
  // the model on recorded hands
  const m = await pg.evaluate(() => {
    const M = window.__poker.countNoteModel, mk = (n, a, au = 0) => [{ decisions: [...Array(n)].map((_, i) => ({ assisted: i < a || i >= n - au, auto: i >= n - au })) }];
    return { many: M(mk(40, 12), 'after'), few: M(mk(40, 3), 'after'), autos: M(mk(40, 0, 20), 'after'), tiny: M(mk(6, 6), 'after') };
  });
  ok(m.many && m.many.helped === 12 && m.many.of === 40 && !m.many.btn, `coach after, 12 of 40 helped: "${m.many && m.many.txt}" (no button)`);
  ok(m.few === null && m.autos === null && m.tiny === null, 'no notice: 3 of 40 helped, auto-folds only, or under 10 decisions');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await pg.close();
}
await br.close(); srv.close?.();
console.log(bad ? `count-note-test FAILED ${bad}` : 'count-note-test OK'); process.exit(bad ? 1 : 0);

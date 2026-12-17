#!/usr/bin/env node
// Playtest 2026-12-16 #5: the home "N decisions didn't count" banner is retired (it repeated a choice he made on purpose).
// Home never shows it; turning the coach on still says "not counted" once, at that moment. node tools/count-note-test.js
const { startServer, launch } = await import('./score/v2/lib.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const srv = await startServer('.'), br = await launch();
for (const coach of ['always', 'after']) {
  const pg = await br.newPage({ viewport: { width: 430, height: 932 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript((s) => localStorage.setItem('poker-coach-v1', JSON.stringify(s)), { settings: { coach } });
  await pg.goto(srv.origin + '/index.html'); await pg.waitForSelector('#modeCash', { timeout: 20000 });
  const txt = await pg.evaluate(() => document.getElementById('menu').innerText);
  ok(!(await pg.$('#countNote')) && !/didn.t count|won.t count/.test(txt), `coach ${coach}: no standing count banner on Home`);
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await pg.close();
}
await br.close(); srv.close?.();
console.log(bad ? `count-note-test FAILED ${bad}` : 'count-note-test OK'); process.exit(bad ? 1 : 0);

// v121 sound on the iPhone (Levi 2026-12-17: "never heard any sound, even unmuted").
// Emulates the iPhone's rules in Chromium: audio only starts from a user tap (autoplay policy) and there is no
// navigator.vibrate. Checks: nothing runs before a tap; one tap unlocks the context; a sound fired later from a
// timer (as the count-up does) plays; a context the OS suspends is unlocked again by the next tap; the haptic
// stand-in clicks the hidden switch without reaching the app's click handlers; Sound Off plays nothing.
//   node tools/sfx-test.mjs
import { chromium, startServer, sleep } from './score/v2/lib.js';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const srv = await startServer('.');
const br = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--autoplay-policy=document-user-activation-required'] });
const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await ctx.addInitScript(() => { try { delete Navigator.prototype.vibrate; } catch { /* */ } });
const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.goto(srv.origin + '/index.html'); await pg.waitForSelector('#modeCash');
const S = () => pg.evaluate(async () => { const m = await import('./js/sfx.js'); return m; }).catch(() => null);
await S();
const state = () => pg.evaluate(async () => { const m = await import('./js/sfx.js'); return m.__state ? m.__state() : null; });
ok(await state() === null, 'no audio context before any tap');
ok(await pg.evaluate(() => typeof navigator.vibrate) === 'undefined', 'no navigator.vibrate (iPhone)');
await pg.tap('h1, header, body', { position: { x: 200, y: 300 } }).catch(() => pg.mouse.click(200, 300));
await sleep(200);
ok(await state() === 'running', `one tap unlocks the audio (${await state()})`);
const r = await pg.evaluate(async () => { const m = await import('./js/sfx.js'); return new Promise(res => setTimeout(() => res(m.play('right')), 400)); });
ok(r === true && await state() === 'running', 'a sound fired from a timer after the tap plays');
await pg.evaluate(async () => { const m = await import('./js/sfx.js'); await m.__suspend(); });
ok(await state() === 'suspended', 'the OS suspends it (app sent to the background)');
await pg.mouse.click(200, 300); await sleep(200);
ok(await state() === 'running', 'the next tap unlocks it again');
const h = await pg.evaluate(async () => { let seen = 0; const f = (e) => { if (e.target.closest && e.target.closest('label') && !e.target.closest('#app')) seen++; };
  document.addEventListener('click', f, true); /* capture sees it; bubble must not */ let bub = 0; const g = () => bub++; document.addEventListener('click', g);
  const m = await import('./js/sfx.js'); m.play('right'); await new Promise(r => setTimeout(r, 50));
  document.removeEventListener('click', f, true); document.removeEventListener('click', g);
  const i = document.querySelector('input[switch]'); return { seen, bub, has: !!i }; });
ok(h.has && h.seen >= 1, 'the haptic stand-in toggles a hidden switch (iPhone haptic tick)');
ok(h.bub === 0, 'its click never reaches the app\'s own click handlers');
const off = await pg.evaluate(async () => { const m = await import('./js/sfx.js'); m.setOn(false); const p = m.play('pass'); m.setOn(true); return p; });
ok(off === false, 'Sound Off plays nothing');
ok(errs.length === 0, 'no page errors ' + (errs[0] || ''));
await br.close(); srv.close && srv.close();
console.log(fails ? `sfx-test FAILED ${fails}` : 'sfx-test OK'); process.exit(fails ? 1 : 0);

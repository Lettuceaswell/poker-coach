// Playtest 2026-12-16 #1: his last manual result stays on screen until his next manual action.
// Phone 430x932 (#status) and desktop 1366x768 (#deskR), coach "after". node tools/keep-result-test.mjs [--shots dir]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
import { startPlay, waitHero, handOver } from './score/v7/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const shots = arg('--shots', '/tmp/keep-result'); fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', m); };
const srv = await startServer(path.join(here, '..')), browser = await launch();
async function mk(vp, mobile, settings, seed) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  await ctx.addInitScript(seedScript(seed));
  await ctx.addInitScript(`try{localStorage.setItem('poker-coach-v1',JSON.stringify({settings:${JSON.stringify(settings)}}));}catch(e){}`);
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash'); await sleep(300); return p;
}
const phoneChip = (p) => p.evaluate(() => { const s = document.getElementById('status'), g = s && s.querySelector('.grade'); return g ? s.innerText.replace(/\s+/g, ' ') : null; });
const deskChip = (p) => p.evaluate(() => { const g = document.querySelector('#deskR .dk-graded .grade'); return g ? g.closest('.dk-graded').innerText.replace(/\s+/g, ' ') : null; });
const handNo = (p) => p.evaluate(() => window.__poker.game().handNo);
const next = (p) => p.click('#actions button[data-a="next"]').catch(() => {});
// play passively (check/call) until a spot where folding costs chips, then fold there; returns once a graded result is on screen
async function foldOnce(p, read) {
  for (let i = 0; i < 40; i++) {
    const b = await waitHero(p, 10000);
    if (!b) { if (await handOver(p)) await next(p); continue; }
    const facing = b.includes('call'); // a fold that costs something (swipe-to-fold has no button: the app's own hook acts)
    if (facing) { const h = await handNo(p); await p.evaluate(() => window.__poker.act('fold')); await sleep(40); const c = await read(p); if (c) return { h, c }; }
    else await p.click('#actions button[data-a="check"], #actions button[data-a="call"]').catch(() => {});
  }
  return null;
}
const base = { speed: 'fast', coach: 'after', look: 'classic', orbitReview: false, seats: 6, autoFold: false };

for (const [name, vp, mobile, read] of [['phone', { width: 430, height: 932 }, true, phoneChip], ['desktop', { width: 1366, height: 768 }, false, deskChip]]) {
  const p = await mk(vp, mobile, base, 20261216);
  await startPlay(p);
  const f = await foldOnce(p, read);
  ok(!!f, `${name}: a graded manual fold: ${f && f.c}`);
  if (!f) { await p.context().close(); continue; }
  await sleep(1200);
  const h2 = await handNo(p), after = await read(p);
  ok(h2 > f.h && !!after, `${name}: still shown after the instant next deal (hand ${f.h} -> ${h2}): ${after}`);
  if (name === 'phone') ok(!!after && /Last hand/.test(after), 'phone: named "Last hand" once a new hand is dealt');
  await p.screenshot({ path: path.join(shots, `${name}-after-fold.png`) });
  const b = await waitHero(p, 10000);
  if (b) {
    const t = await read(p);
    ok(!!t, `${name}: still shown when his next turn starts: ${t}`);
    await p.screenshot({ path: path.join(shots, `${name}-next-turn.png`) });
  } else console.log('skip', name, 'no next turn reached');
  ok(!p.errs.length, `${name}: no page errors ${p.errs.slice(0, 2).join(' | ')}`);
  await p.context().close();
}

{ // a hand that ends at showdown keeps his last grade beside the winner line (phone)
  const p = await mk({ width: 430, height: 932 }, true, base, 20261218);
  await startPlay(p);
  let seen = null;
  for (let i = 0; i < 80 && !seen; i++) {
    const b = await waitHero(p, 10000);
    if (!b) { if (await handOver(p)) { seen = await p.evaluate(() => { const s = document.getElementById('status'); return /win|split/.test(s.innerText) && s.querySelector('[data-kept-grade] .grade') ? s.innerText.replace(/\s+/g, ' ') : null; }); if (!seen) await next(p); } continue; }
    await p.click('#actions button[data-a="check"], #actions button[data-a="call"]').catch(() => {});
  }
  ok(!!seen, `phone showdown: winner line and his last grade together: ${seen}`);
  await p.screenshot({ path: path.join(shots, 'phone-hand-over.png') });
  ok(!p.errs.length, `showdown: no page errors ${p.errs.slice(0, 2).join(' | ')}`);
  await p.context().close();
}

{ // auto-folds never replace his manual result (auto-fold on, coach after)
  const p = await mk({ width: 430, height: 932 }, true, { ...base, autoFold: true }, 20261217);
  await startPlay(p);
  const f = await foldOnce(p, phoneChip);
  const key = f && (f.c.match(/(UTG1?|MP|LJ|HJ|CO|BTN|SB|BB) · \S+/) || [])[0];
  ok(!!key, `auto: a manual graded fold (${key})`);
  const start = await handNo(p), t0 = Date.now(); let kept = true, hands = 0, bad = '';
  while (Date.now() - t0 < 40000 && hands < 4) {
    if (await waitHero(p, 300)) break; // his own turn: stop before acting
    if (await handOver(p)) await next(p);
    hands = (await handNo(p)) - start;
    const s = await p.evaluate(() => document.getElementById('status').innerText.replace(/\s+/g, ' '));
    if (key && !s.includes(key)) { kept = false; bad = s; break; }
  }
  ok(kept, `auto: his fold's result stayed through ${hands} hands he did not act in${bad ? ' (lost: ' + bad + ')' : ''}`);
  await p.screenshot({ path: path.join(shots, 'auto-kept.png') });
  ok(!p.errs.length, `auto: no page errors ${p.errs.slice(0, 2).join(' | ')}`);
  await p.context().close();
}
await browser.close(); srv.close?.();
console.log(fails ? `${fails} FAIL` : 'all ok'); process.exit(fails ? 1 : 0);

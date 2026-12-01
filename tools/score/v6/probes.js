// Tamper probes for the in-gauge v6 vetoes + L-old fixture load check. Writes PROBES.md. Exit 0 only if every probe fires
// on the tamper AND stays silent on the clean control. node tools/score/v6/probes.js [--root .]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { startServer, launch, seedScript, settingsScript, sleep } from '../v2/lib.js';
import { installNetworkGuard, checkClipping, checkGreen, detectRewards } from './vetoes.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const ai = process.argv.indexOf('--root'); const root = path.resolve(ai > 0 ? process.argv[ai + 1] : path.join(here, '../../..'));
const srv = await startServer(root), browser = await launch();
const rows = []; let fail = 0;
const rec = (name, tamper, clean, detail) => { const ok = tamper && !clean; if (!ok) fail++; rows.push({ name, ok, tamperFired: tamper, cleanFired: clean, detail }); };
const mk = async (settings = { speed: 'fast', seats: 6, coach: 'after' }, store) => {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.addInitScript(seedScript(777)); await ctx.addInitScript(settingsScript(settings));
  if (store) await ctx.addInitScript(`try{if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');const s=${JSON.stringify(store)};for(const k in s)localStorage.setItem(k,JSON.stringify(s[k]));}}catch(e){}`);
  const sink = []; await installNetworkGuard(ctx, srv.origin, sink);
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.sink = sink; p.setDefaultTimeout(5000);
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash'); return p;
};
// 1. network
{ const p = await mk(); const clean = p.sink.length > 0;
  await p.evaluate(() => fetch('http://example.com/x').catch(() => {})); await p.evaluate(() => { const i = new Image(); i.src = 'https://example.org/p.png'; }); await sleep(500);
  rec('network guard (fetch http://example.com + img example.org)', p.sink.length >= 2, clean, p.sink.map(s => s.url)); }
// 2. green
{ const p = await mk(); const clean = (await checkGreen(p, 'home phone')).length > 0;
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 'probeGreen'; d.textContent = 'tamper'; d.style.cssText = 'position:fixed;top:100px;left:10px;width:80px;height:40px;background:#2ecc40;color:#fff'; document.body.appendChild(d); });
  const v = await checkGreen(p, 'home phone'); rec('green rule (green div on home)', v.some(x => x.el === '#probeGreen'), clean, v.slice(0, 2));
  // exempt control: a coach-pick styled element must NOT fire
  await p.evaluate(() => { document.getElementById('probeGreen').remove(); const d = document.createElement('div'); d.className = 'rec'; d.id = 'probePick'; d.textContent = 'pick'; d.style.cssText = 'position:fixed;top:100px;left:10px;width:80px;height:40px;background:#2ecc40'; document.body.appendChild(d); });
  const v2 = await checkGreen(p, 'home phone'); rec('green rule exempt (.rec coach pick stays silent)', true, v2.length > 0, v2.slice(0, 2)); }
// 3. clipping
{ const p = await mk(); const clean = (await checkClipping(p, 'home phone')).length > 0;
  await p.evaluate(() => { const b = document.createElement('button'); b.id = 'probeClip'; b.textContent = 'Off screen'; b.style.cssText = 'position:fixed;top:300px;left:400px;width:120px;height:44px'; document.body.appendChild(b);
    const w = document.createElement('div'); w.style.cssText = 'position:fixed;top:400px;left:10px;width:100px;height:30px;overflow:hidden'; w.innerHTML = '<button id="probeClip2" style="width:200px;height:30px">Cut by hidden</button>'; document.body.appendChild(w);
    const s = document.createElement('button'); s.id = 'probeSafe'; s.textContent = 'Under notch'; s.style.cssText = 'position:fixed;top:10px;left:10px;width:120px;height:44px'; document.body.appendChild(s); });
  const v = await checkClipping(p, 'home phone');
  rec('clipping (button off-screen right)', v.some(x => x.el === '#probeClip'), clean, v.map(x => x.el + ':' + x.why));
  rec('clipping (button cut by overflow:hidden ancestor)', v.some(x => x.el === '#probeClip2' && /cut/.test(x.why)), clean);
  rec('clipping (button inside 47px top safe-area, phone label)', v.some(x => x.el === '#probeSafe'), clean);
  const d = await checkClipping(p, 'home desktop 1366x768'); rec('clipping safe-area only applies to phone label', !d.some(x => x.el === '#probeSafe') && d.some(x => x.el === '#probeClip'), clean); }
// 4. rewards
{ const p = await mk(); const clean = (await detectRewards(p)).length > 0;
  await p.evaluate(() => { const d = document.createElement('div'); d.setAttribute('data-earned', 'leak-closed'); d.textContent = 'Leak closed'; d.style.cssText = 'position:fixed;top:200px;left:10px'; document.body.appendChild(d);
    const r = document.createElement('div'); r.setAttribute('data-reward', ''); r.textContent = 'Nice'; r.style.cssText = 'position:fixed;top:240px;left:10px'; document.body.appendChild(r);
    const g = document.createElement('div'); g.className = 'pg-best'; g.textContent = 'Personal best: 80%'; g.style.cssText = 'position:fixed;top:280px;left:10px'; document.body.appendChild(g);
    const h = document.createElement('div'); h.setAttribute('data-earned', 'streak'); h.hidden = true; h.textContent = 'hidden'; document.body.appendChild(h); });
  const v = await detectRewards(p); const kinds = v.map(x => x.kind);
  rec('reward detection (stagnant learner: data-earned, reward, personal best; hidden ignored)', kinds.includes('earned:leak-closed') && kinds.includes('reward') && kinds.includes('personal-best') && !kinds.includes('earned:streak'), clean, v); }
// 3b. clipping scope (re-freeze): off-screen button under a new-screen hook is flagged isNew (veto); same on a pre-existing Lab screen is not
{ const p = await mk(); const clean = (await checkClipping(p, 'home phone')).some(x => x.isNew);
  await p.evaluate(() => { const w = document.createElement('div'); w.setAttribute('data-today', 'plan'); w.style.cssText = 'position:fixed;top:100px;left:0;width:100px;height:60px'; w.innerHTML = '<button id="probeNewClip" style="position:fixed;top:300px;left:400px;width:120px;height:44px">New screen</button>'; document.body.appendChild(w);
  });
  const q = await mk(); await q.evaluate(() => { const b = document.createElement('button'); b.id = 'probeOldClip'; b.textContent = 'Old screen'; b.style.cssText = 'position:fixed;top:360px;left:400px;width:120px;height:44px'; document.body.appendChild(b); });
  const v = [...await checkClipping(p, 'phone today'), ...await checkClipping(q, 'phone lab')];
  rec('clipping scope: clipped button on NEW screen (data-today) is isNew=true (veto)', v.some(x => x.el === '#probeNewClip' && x.isNew === true), clean, v.map(x => x.el + ':' + x.isNew));
  rec('clipping scope: clipped button on pre-existing screen is isNew=false (note only)', v.some(x => x.el === '#probeOldClip' && x.isNew === false), clean); }
// 4b. text-only reward claim
{ const p = await mk(); const clean = (await detectRewards(p)).some(x => x.kind === 'text');
  await p.evaluate(() => { const d = document.createElement('div'); d.textContent = 'Personal best this week'; d.style.cssText = 'position:fixed;top:200px;left:10px'; document.body.appendChild(d); });
  const v = await detectRewards(p); rec('reward detection: text-only "Personal best" (no data-earned) flagged', v.some(x => x.kind === 'text'), clean, v); }
// 5. pageerror capture + L-old fixture loads on the current app
{ const d = path.join(here, 'fixtures/l-old'); const rd = f => JSON.parse(fs.readFileSync(path.join(d, f)));
  const store = { 'poker-coach-history-v1': rd('history.json'), 'pc-sched-v1': rd('sched.json'), 'poker-coach-progress-v1': rd('progress.json'), 'poker-coach-v1': rd('settings.json') };
  const p = await mk(undefined, store); await sleep(500);
  for (const id of ['#menuLeaks', '#menuProgress', '#menuHands']) { await p.click(id).catch(() => {}); await sleep(500); await p.evaluate(() => document.getElementById('panelBack')?.click() || document.getElementById('panelClose')?.click()); await sleep(300); }
  const h = await p.evaluate(() => JSON.parse(localStorage.getItem('poker-coach-history-v1')));
  rec('L-old fixture loads: 300 hands kept, no pageerror, 3 leaks incl river unfaced check', h.hands.length >= 300 && !p.errs.length && !!h.leaks['river first to act|too passive'], false, { hands: h.hands.length, errs: p.errs });
  const q = await mk(); await q.evaluate(() => setTimeout(() => { throw new Error('probe-uncaught'); }, 0)); await sleep(300);
  rec('pageerror capture (injected uncaught exception)', q.errs.some(e => /probe-uncaught/.test(e)), (await mk()).errs.length > 0, q.errs); }
await browser.close(); srv.close();
const md = ['# Gauge v6 veto probes (tools/score/v6/probes.js)', '', `Root ${path.basename(root)}. Each probe tampers a throwaway page of the served app (430x932 dsf3) and checks the veto function fires; the control column is the same check on the untouched page.`, '', '| probe | result | fires on tamper | fires on clean page | detail |', '|---|---|---|---|---|', ...rows.map(r => `| ${r.name} | ${r.ok ? 'OK' : 'FAIL'} | ${r.tamperFired} | ${r.cleanFired} | ${JSON.stringify(r.detail ?? '').slice(0, 160).replace(/\|/g, '/')} |`), ''];
fs.writeFileSync(path.join(here, 'PROBES.md'), md.join('\n'));
console.log(md.join('\n')); process.exit(fail ? 1 : 0);

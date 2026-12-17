// Run 8 small fixes (VAL-SMALL-001/002/003). Usage: node tools/run8-small-test.js [--root .] [--shots /tmp/r8-small/after] [--part a|b|c|all] [--hands 36]
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import fs from 'fs'; import path from 'path';
import { fileURLToPath } from 'url';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
import { selectTable, startPlay, waitHero, handOver } from './score/v7/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const root = path.resolve(arg('--root', path.join(here, '..'))), PART = arg('--part', 'all'), HANDS = +arg('--hands', 36);
const shots = arg('--shots', '/tmp/r8-small/after'); fs.mkdirSync(shots, { recursive: true });
let fails = 0; const bad = (m) => { fails++; console.log('FAIL', m); }; const ok = (c, m) => { if (!c) bad(m); else console.log('ok  ', m); };
const srv = await startServer(root), browser = await launch(); homeAll(browser);
const VP = { width: 430, height: 932 };
async function mk(settings, seed, init) {
  const ctx = await browser.newContext({ viewport: VP, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.addInitScript(seedScript(seed));
  await ctx.addInitScript(`try{localStorage.setItem('poker-coach-v1',JSON.stringify({settings:${JSON.stringify(settings)}}));${init || ''}}catch(e){}`);
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(srv.origin + '/'); await p.waitForSelector('#modeCash'); await sleep(300); return p;
}

// ---------- (a) one coach line when there is no table answer
if (PART === 'a' || PART === 'all') {
  const p = await mk({ speed: 'fast', coach: 'always', look: 'classic', orbitReview: false }, 20261203);
  ok((await selectTable(p, 'clubwpt', 8)).ok, 'ClubWPT 8-max selected'); await startPlay(p);
  let found = 0;
  for (let i = 0; i < 160 && found < 3; i++) { // A-SHIP2: first-in spots (the commonest fallback) now have a table answer, so a fallback (limped pots, out-of-line cold calls) takes longer to reach
    if (!(await waitHero(p, 12000))) { if (await handOver(p)) { await p.click('#actions button[data-a="next"]').catch(() => {}); continue; } break; }
    const r = await p.evaluate(() => { const T = document.querySelector('#status [data-answer="table"]'), B = document.querySelector('#status [data-answer="balanced"]'); const txt = (document.getElementById('status') || {}).innerText || '';
      return { has: !!T, fb: !!(T && T.hasAttribute('data-fallback')), txt, t: T ? T.innerText : '', b: B ? B.innerText : '', bvis: !!(B && B.offsetHeight) }; });
    if (r.has && r.fb) {
      found++;
      const none = (r.txt.match(/none yet|no table answer/gi) || []).length, showing = (r.txt.match(/showing Balanced/gi) || []).length;
      ok(none === 1, `fallback line says "none yet" once (count ${none}): ${JSON.stringify(r.txt.replace(/\s+/g, ' ').slice(0, 120))}`);
      ok(showing <= 1 && /vs this table/i.test(r.t) && /Balanced/.test(r.b) && r.bvis, 'data-answer table + balanced both present, labelled, visible');
      if (found === 1) await p.screenshot({ path: path.join(shots, 'a-fallback.png') });
    }
    await p.click('#actions button[data-a="call"], #actions button[data-a="check"]').catch(() => {}); await sleep(200);
  }
  ok(found >= 1, `reached ${found} no-table-answer spots`);
  await p.context().close();
}

// ---------- (b) gold on neutral Progress / Leaks stats
const GOLD = `(() => {
  const gold = (c) => { const m = c && c.match(/rgba?\\(([\\d.]+)[, ]+([\\d.]+)[, ]+([\\d.]+)(?:[, /]+([\\d.]+))?/); if (!m) return false; if (m[4] !== undefined && +m[4] < 0.5) return false;
    const [r, g, b] = [m[1], m[2], m[3]].map(x => x / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return false;
    const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return h >= 36 && h <= 56 && s > 0.5 && l > 0.3 && l < 0.8; };
  const out = [];
  for (const el of document.querySelectorAll('#panelBody *')) {
    if (el.closest('.btn')) continue; // action buttons are the Look's accent, not a stat
    if (!el.offsetWidth && !el.offsetHeight) continue; const cs = getComputedStyle(el), how = [];
    if (el.childNodes.length && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && gold(cs.color)) how.push('text');
    if (gold(cs.backgroundColor)) how.push('bg'); if (['Top', 'Left', 'Right', 'Bottom'].some(s => parseFloat(cs['border' + s + 'Width']) > 0 && gold(cs['border' + s + 'Color']))) how.push('border');
    if (el instanceof SVGElement && (gold(cs.stroke) || gold(cs.fill))) how.push('svg');
    if (how.length) out.push({ tag: el.tagName.toLowerCase(), cls: String(el.getAttribute('class') || ''), how: how.join('+'), earned: !!el.closest('[data-earned],.leak-closed,.reward,.cp-result'), txt: (el.innerText || '').trim().slice(0, 40), col: cs.color });
  }
  return out; })()`;
if (PART === 'b' || PART === 'all') {
  const sessions = Array.from({ length: 6 }, (_, i) => ({ t: 1.7e12 + i * 864e5, dec: 40, ok: 20 + i * 3, bb: 8 - i, dn: 20, dg: 10 + i * 2, cn: 10, ch: 6 + (i > 3 ? 2 : 0) }));
  const hist = { hands: [], leaks: { 'BTN first in|too loose': { key: 'BTN first in|too loose', label: 'x', n: 9, cost: 4, ev: 7.5, last: 1 }, 'SB vs open|too tight': { key: 'SB vs open|too tight', label: 'y', n: 6, cost: 3, ev: 4.1, last: 1 }, 'flop facing a bet|too passive': { key: 'flop facing a bet|too passive', label: 'z', n: 5, cost: 2, ev: 2.2, last: 1 } } };
  const init = `if(!localStorage.getItem('poker-coach-progress-v1'))localStorage.setItem('poker-coach-progress-v1',JSON.stringify({sessions:${JSON.stringify(sessions)}}));if(!localStorage.getItem('poker-coach-history-v1'))localStorage.setItem('poker-coach-history-v1',JSON.stringify(${JSON.stringify(hist)}));`;
  for (const look of (arg('--looks', 'classic,lounge,arcade,paper,tv')).split(',')) for (const [btn, nm] of [['#menuProgress', 'progress'], ['#menuLeaks', 'leaks']]) {
    const p = await mk({ look, speed: 'fast', seats: 6, coach: 'after' }, 7, init);
    await p.evaluate((b) => document.querySelector(b).click(), btn); await sleep(500);
    const list = await p.evaluate(GOLD), neutral = list.filter(x => !x.earned);
    await p.screenshot({ path: path.join(shots, `b-${look}-${nm}.png`) });
    console.log(`  ${look}/${nm}: ${list.length} gold elements: ${list.map(x => `${x.tag}.${x.cls.split(' ')[0]}[${x.how}]${x.earned ? '*' : ''} ${x.col} "${x.txt}"`).join(' | ') || 'none'}`);
    ok(neutral.length === 0, `${look}/${nm}: no gold on neutral stats (${neutral.length})`);
    ok(await p.evaluate(() => !!document.querySelector('#panelBody .pg, #panelBody .why-lose')), `${look}/${nm}: screen rendered`);
    await p.context().close();
  }
}

// ---------- (c) no leftover chip over the winner's cards at hand end
if (PART === 'c' || PART === 'all') {
  let overl = 0, ended = 0, shotDone = false;
  for (const [seats, table] of [[6, 'default'], [8, 'clubwpt']]) for (const look of arg('--clooks', 'classic,lounge').split(',')) {
    const p = await mk({ speed: 'fast', coach: 'after', look, orbitReview: false, seats }, 101 + seats, '');
    if (table === 'clubwpt') await selectTable(p, 'clubwpt', seats);
    await startPlay(p);
    const per = Math.ceil(HANDS / (2 * arg('--clooks', 'classic,lounge').split(',').length));
    for (let h = 0; h < per; h++) {
      const t0 = Date.now();
      while (Date.now() - t0 < 30000 && !(await handOver(p))) {
        if (await p.evaluate(() => document.getElementById('panel')?.classList.contains('on'))) { await p.click('#panelClose').catch(() => {}); }
        if (await waitHero(p, 1500)) await p.click(`#actions button[data-a="${Math.random() < .45 ? 'fold' : 'call'}"], #actions button[data-a="check"]`, { timeout: 1500 }).catch(() => {});
      }
      const SAMPLE = () => p.evaluate(() => {
        const rect = (e) => e.getBoundingClientRect(), vis = (e) => { const r = rect(e); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none'; };
        const winners = [...document.querySelectorAll('.seat.winner, .hero-box.winner')];
        const chips = [...document.querySelectorAll('.bet-chip, #heroBet, .fly-chip, .chip')].filter(vis).filter(e => e.textContent.trim());
        const res = []; for (const ch of chips) if (ch.classList.contains('unplaced')) res.push({ chip: ch.className + ' "' + ch.textContent.trim() + '"', where: 'unplaced (no spot found, falls back to its CSS position)' });
        for (const w of winners) { const cards = [...w.querySelectorAll('.card, .opp-backs')].filter(vis); for (const c of cards) for (const ch of chips) {
          const a = rect(c), b = rect(ch); const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (ox > 1 && oy > 1) res.push({ chip: ch.className + ' "' + ch.textContent.trim() + '"', where: (ch.parentElement || {}).className }); } }
        return { winners: winners.length, chips: chips.length, res }; });
      await sleep(150); const r0 = await SAMPLE(); await sleep(850); const r = await SAMPLE(); r.early = r0.res.filter(x => !/fly-chip/.test(x.chip)); r.res = r.res.concat(r.early);
      if (r.winners) ended++;
      if (r.res.length) { overl++; console.log('  overlap', seats, look, JSON.stringify(r.res)); if (!shotDone) { await p.screenshot({ path: path.join(shots, 'c-overlap.png') }); shotDone = true; } }
      if (h === 0) await p.screenshot({ path: path.join(shots, `c-${seats}-${look}.png`) });
      await p.evaluate(() => document.querySelector('#actions button[data-a="next"]')?.click()).catch(() => {}); await sleep(400);
    }
    await p.context().close();
  }
  ok(ended >= 30, `${ended} hands reached a winner (>= 30)`);
  ok(overl === 0, `${overl} hands with a chip overlapping the winner's cards`);
}
await browser.close(); srv.server?.close?.();
console.log(fails ? `FAILED ${fails}` : 'OK'); process.exit(fails ? 1 : 0);

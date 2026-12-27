// 2026-12-22 THE FOUR DOORS: Home has one row to everything else ("More"), and More has four doors: My leak, My hands, Look it up, Settings.
//   node tools/doors-test.mjs [--shots dir]
// Phone (390x844, iPhone home-screen insets) and desktop (1440x900): opens every door and every destination by real taps, 0 page errors, no screen
// that slides sideways; at most 12 things to tap on Home + More; the rival's line names the same leak as the leak page; Home shows the new rating
// the moment a session closes; the end screen has one gold button; no owed-work words anywhere a player looks; "Quick" counts to 4; a sync that
// can't reach the account says so in plain words.
import fs from 'fs'; import path from 'path';
import { startServer, launch, sleep, seedScript } from './score/v2/lib.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const shots = arg('--shots', null); if (shots) fs.mkdirSync(shots, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const base = JSON.parse(fs.readFileSync(path.join(root, 'tools/score/v13-face/returning-store.json'), 'utf8'));
{ const k = 'poker-coach-v1', d = JSON.parse(base[k] || '{}'); d.settings = { ...(d.settings || {}), table: 'clubwpt', seats: 8, coach: 'after', speed: 'fast', orbitReview: false, calibration: false, autoFold: false, sound: false }; base[k] = JSON.stringify(d); }
const DEBT = /\b(still due|due today|due tomorrow|backlog|catch up|behind on|\d+ due|overdue|owed)\b/i, SERVER = /BigOma|Tailscale|Linux/i;
const srv = await startServer(root), br = await launch();
async function open(vp, store = base) {
  const phone = vp === 'phone';
  const ctx = await br.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(seedScript(20261222));
  await ctx.addInitScript((st) => { if (sessionStorage.getItem('dt')) return; localStorage.clear(); for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); sessionStorage.setItem('dt', '1'); }, store);
  if (phone) await ctx.route('**/css/*.css', async (r) => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replaceAll('env(safe-area-inset-top)', '47px').replaceAll('env(safe-area-inset-bottom)', '34px') }); });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.tag = vp;
  await p.goto(srv.origin + '/'); await p.waitForFunction(() => window.__poker && window.__poker.go);
  if (phone) await p.evaluate(() => document.documentElement.classList.add('ios-pwa'));
  await sleep(1300); return p;
}
const shot = async (p, n) => { if (shots) await p.screenshot({ path: `${shots}/${p.tag}-${n}.png` }); };
const title = (p) => p.evaluate(() => (document.getElementById('panel').classList.contains('on') ? document.getElementById('panelTitle').textContent.trim() : ''));
const body = (p) => p.evaluate(() => document.getElementById('panelBody').innerText);
const shut = async (p) => { for (let i = 0; i < 3 && await title(p); i++) { await p.click('#panelClose'); await sleep(420); } };
// what a player can press on what is on screen now
const pressable = (p, root) => p.evaluate((root) => [...document.querySelectorAll(`${root} button, ${root} a, ${root} [role="button"]`)].filter(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && !e.closest('[hidden]'); }).map(e => e.id || e.className), root);
async function look(p, name, want) {
  for (let i = 0; i < 30 && !want.test(await title(p)); i++) await sleep(200); // some screens load their data first
  const t = await title(p), txt = await body(p), side = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || document.getElementById('panelBody').scrollWidth > document.getElementById('panelBody').clientWidth + 1);
  ok(want.test(t) && txt.trim().length > 20, `${p.tag}: ${name} opens "${t}"`);
  ok(!side && !DEBT.test(txt) && !SERVER.test(txt), `${p.tag}: ${name} fits the width, no owed-work words, no server names${(DEBT.exec(txt) || SERVER.exec(txt) || [''])[0]}`);
  await shot(p, name);
}
// door -> its rows -> the rows inside Expert tools. Every id is pressed where a player would press it
const DOORS = { menuLeaks: { t: /What to fix first/, rows: { menuProgress: /Am I winning/, modeWarm: /Warm/i } }, menuHands: { t: /My hands/, rows: { menuReview: /Review|choices/i } },
  menuLook: { t: /Look it up/, rows: { menuLibrary: /Library|Charts/i, modeConcepts: /Concepts|Ideas/i, menuExpert: /Expert tools/ } } };
const EXPERT = { menuAnalysis: /Analysis/, menuLab: /Lab/, modeLadder: /Ladder/, modeQuiz: /Quiz/, menuReport: /Report/, menuExport: /Export/ };

for (const vp of ['phone', 'desktop']) {
  const p = await open(vp), phone = vp === 'phone';
  // desktop: the console's nav has the same doors; phone: More
  const door = async (id) => { if (phone) { await p.click('#menuAllBtn'); await sleep(450); await p.click('#' + id); } else await p.click(`#console nav [data-route="${{ menuLeaks: 'leaks', menuHands: 'hands', menuLook: 'look', menuSettings: 'settings' }[id]}"], #console [data-route="${{ menuLeaks: 'leaks', menuHands: 'hands', menuLook: 'look', menuSettings: 'settings' }[id]}"]`); await sleep(800); };
  if (phone) {
    const h = await pressable(p, '#menu'); await shot(p, 'home');
    const txt = await p.evaluate(() => document.getElementById('menu').innerText);
    ok(!DEBT.test(txt) && !/\d+ of \d+/.test(txt), 'phone: Home shows no owed work and no "N of M"');
    ok(!(await p.$('#menuAll')) && !(await p.$('#clubHome')), 'the old home is out of the page');
    ok(await p.evaluate(() => { const b = document.getElementById('menuAllBtn').getBoundingClientRect(); return b.bottom <= innerHeight - 34; }), 'phone: Home fits above the home bar without a scroll');
    await p.click('#menuAllBtn'); await sleep(450); const m = await pressable(p, '#moreSheet'); await shot(p, 'more');
    ok(await p.evaluate(() => [...document.querySelectorAll('.more-tile')].every(e => { const b = e.getBoundingClientRect(); return b.width > 130 && b.height > 100 && b.bottom <= innerHeight - 34; })), 'phone: four chunky tiles, all above the home bar');
    ok(h.length + m.length <= 12, `phone: ${h.length + m.length} things to tap on Home + More (${h.length} + ${m.length}), 12 at most`);
    await p.click('#sheetBg', { position: { x: 20, y: 60 } }); await sleep(400);
    // the rival names the top leak, and the page it opens is about that leak
    const s = await p.evaluate(async () => { const e = document.querySelector('[data-rival-says]'), CP = await import('./js/club-post.js'), t = CP.topLeak(); return e && { kind: e.dataset.says, leak: e.dataset.saysLeak, text: e.innerText.trim(), top: t && t.id, words: t && t.words, next: document.querySelector('.rj-next')?.dataset.stone, who: e.dataset.rivalSays }; });
    ok(s && s.kind === 'leak' && s.leak === s.top && s.text.length <= 70, `the rival says the top leak: "${s && s.text}" (${s && s.leak})`);
    ok(s && s.who === s.next, `it is the next rival on the road who says it (${s && s.who})`);
    await p.click('[data-rival-says]'); await sleep(800);
    const pg = await p.evaluate(async () => { const CP = await import('./js/club-post.js'), t = CP.topLeak(); const b = document.querySelector('#panelBody [data-leak]:not([data-leak=""]), #panelBody [data-club-top-leak]'); return { title: document.getElementById('panelTitle').textContent, id: b && (b.dataset.clubTopLeak || b.dataset.leak), says: document.getElementById('panelBody').innerText.replace(/\s+/g, ' ').includes(t.words.replace(/\s+/g, ' ').slice(0, 30)) }; });
    ok(/What to fix first/.test(pg.title) && (pg.id ? pg.id === s.leak : pg.says) , `a tap opens the page about that same leak (${pg.id || 'same words'})`);
    await shut(p);
  }
  for (const [id, d] of Object.entries(DOORS)) {
    await door(id); await look(p, id, d.t); await shut(p);
    for (const [row, want] of Object.entries(d.rows)) {
      await door(id); await p.click('#panelBody #' + row); await sleep(900); await look(p, row, want);
      if (row === 'menuExpert') { await shut(p); for (const [x, w] of Object.entries(EXPERT)) { await door(id); await p.click('#panelBody #menuExpert'); await sleep(600); await p.click('#panelBody #' + x); await sleep(1000); await look(p, x, w); await shut(p); } }
      await shut(p);
    }
  }
  await door('menuSettings'); ok(await p.isVisible('#settingsSheet #menuData'), `${vp}: Settings opens, with Your data inside`); await shot(p, 'settings');
  ok(!p.errs.length, `${vp}: no page errors${p.errs.length ? ': ' + p.errs.join(' | ') : ''}`);
  await p.context().close();
}
// a whole session on the phone: the end screen, then Home
async function play(p, max = 60) {
  let n = 0; const heads = [];
  for (let k = 0; k < max * 3; k++) {
    if (await p.$('.club-done')) break;
    const did = await p.evaluate(() => { const vis = (b) => b.getBoundingClientRect().width > 0; const l = [...document.querySelectorAll('.drill-acts:not([data-done]) button:not([disabled])')].filter(vis)[0]; if (l) { const h = (document.querySelector('.rung-head p') || {}).innerText || document.querySelector('.fs-prog').getAttribute('aria-label'); l.click(); return h; } const x = [...document.querySelectorAll('[data-club-next]')].filter(vis)[0]; if (x) { x.click(); return true; } return false; });
    if (typeof did === 'string') { n++; heads.push(did); } await sleep(did ? 220 : 400);
  }
  await sleep(1500); return { n, heads };
}
{ const p = await open('phone'), r0 = await p.evaluate(() => +document.querySelector('[data-road-hero]').dataset.rating);
  await p.click('#roadStep'); await sleep(1000); const s = await play(p); await shot(p, 'end');
  const e = await p.evaluate(() => { const b = document.getElementById('panelBody'), i = (q) => { const x = b.querySelector(q); return x ? Math.round(x.getBoundingClientRect().top) : null; }; return { txt: b.innerText, gold: [...b.querySelectorAll('.btn.primary, .rj-go')].map(x => x.innerText.trim()), order: ['[data-road-moment], .done-score', '[data-fixed-card]', '.done-leak', '[data-missed-fold]', '[data-today-play]'].map(i).filter(x => x != null), folded: !b.querySelector('[data-missed-fold]')?.open, moments: b.querySelectorAll('[data-road-moment]').length }; });
  ok(s.n >= 8 && e.moments === 1, `a session of ${s.n} answers ends on one rating moment`);
  ok(e.gold.length === 1 && e.gold[0] === 'Play at the table', `one gold button: ${e.gold.join(', ')}`);
  ok(e.order.every((y, i) => !i || y > e.order[i - 1]) && e.folded, 'in order: the moment, Fixed it, the leak in one line, the misses (folded), the button');
  ok(!DEBT.test(e.txt), 'the end screen owes him nothing');
  await p.click('#panelClose'); await sleep(1600); await shot(p, 'home-after');
  const h = await p.evaluate(async () => { const RT = await import('./js/rating.js'); return { shown: +document.querySelector('[data-road-hero]').dataset.rating, num: +document.querySelector('[data-road-num]').textContent, now: Math.round(RT.get('table').r) }; });
  ok(h.now !== r0 && h.shown === h.now && h.num === h.now, `Home shows the new rating at once (${r0} → ${h.now}, on screen ${h.num})`);
  ok(!p.errs.length, 'no page errors in a session ' + (p.errs[0] || '')); await p.context().close(); }
{ const p = await open('phone'); await p.click('#menuAllBtn'); await sleep(450); await p.click('#menuLeaks'); await sleep(800); await p.click('[data-club-quick]'); await sleep(1000);
  const s = await play(p, 8); ok(s.n === 4 && s.heads.every((t, i) => t.startsWith(`Quick 2 minutes · ${i + 1} of 4`)), `Quick stops after 4 and says so (${s.heads.map(t => t.split(' · ')[1]).join(', ')})`); await shot(p, 'quick-end'); await p.context().close(); }
// at the arena's mark with this week's test open: it says what is next, and the tap starts it
{ const st = { ...base }, o = JSON.parse(st['pc-rating-v1']); o.ratings ? o.ratings.table.r = 1460 : o.table.r = 1460; st['pc-rating-v1'] = JSON.stringify(o);
  const p = await open('phone', st), t = await p.textContent('.rj-arena'); ok(/weekly test/i.test(t) && !/0 to go/.test(t), `past the mark the arena says what is left: "${t.replace(/\s+/g, ' ').trim()}"`); await shot(p, 'home-gate');
  if (await p.$('[data-arena-test]')) { await p.click('[data-arena-test]'); await p.waitForFunction(() => /Weekly test/.test(document.getElementById('panelTitle').textContent), null, { timeout: 10000 }).catch(() => {}); /* its spots load first: 1.8 to 2.9 s on a busy PC */ ok(/Weekly test/.test(await title(p)), 'a tap on it starts the weekly test'); } else ok(/Monday/.test(t), 'taken this week: the next one opens Monday');
  await p.context().close(); }
// the sync box when the account can't be reached
{ const src = fs.readFileSync(path.join(root, 'js/sync.js'), 'utf8').split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  ok(/Can't reach your account right now\. Your play is saved on this/.test(src.replace(/\\'/g, "'")), 'offline sync: "Can\'t reach your account right now. Your play is saved on this phone..."');
  ok(!(src.match(/(['"`])(?:(?!\1).)*\b(BigOma|Tailscale)\b(?:(?!\1).)*\1/g) || []).length, 'no server names in the words sync shows'); }
await br.close(); srv.close?.();
console.log(fails ? `${fails} FAIL` : 'all ok'); process.exit(fails ? 1 : 0);

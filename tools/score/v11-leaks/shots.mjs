// Gauge v11-leaks (lane types): phone screenshots (390x844) of the screens that list leaks, on a planted profile.
//   node tools/score/v11-leaks/shots.mjs      -> tools/score/v11-leaks/shots/types/*.png (+ profile-*.json, the planted records)
// Profiles are written by the real hand recorder (history.js beginHand / logDecision / endHand -> club-post.js), 320 ClubWPT hands:
//   draws   he calls flop and turn bets with only a draw (the top leak names the habit), checks some very strong hands
//   bighand he checks his very strong hands (a new id is the top leak; the drills fall through to a drill-backed leak)
//   river   he calls river bets with one pair (the other new id on top)
// Starts its own static server on a free port (never 8765 / 8790) and stops it.
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..'), OUT = path.join(here, 'shots/types');
fs.mkdirSync(OUT, { recursive: true });
class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
Object.defineProperty(globalThis, 'localStorage', { value: new Mem(), configurable: true, writable: true }); globalThis.addEventListener = () => {};
const H = await import('../../../js/history.js'), CP = await import('../../../js/club-post.js'), L = await import('../../../js/club-post-leaks.js'), CLUB = await import('../../../js/club-store.js'), LEDGER = await import('../../../js/ledger.js');
const R = '23456789TJQKA'; const cd = (s) => R.indexOf(s[0]) * 4 + 'shdc'.indexOf(s[1]); const cds = (s) => s.split(' ').map(cd);
const REG = { reg: 0.8, casual: 0.2, fish: 0, bigfish: 0, maniac: 0 };
let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const SP = { // kind -> [hero, board, facing, hand label]
  draw: ['Jh Th', 'Kh 7h 2c', true, 'JTs'], nothing: ['Ah Qc', 'Ks 7d 2c', true, 'AQo'], weak: ['7h 6c', 'Ks 7d 2c 9h', true, '76o'], top: ['Kh Qc', 'Ks 7d 2c 9h', true, 'KQo'],
  thin: ['Kh Ac', 'Ks 7d 2c', false, 'AKo'], big: ['7h 7c', 'Ks 7d 2c 9h 4s', false, '77'], river: ['Kh Qc', 'Ks 7d 2c 9h 4s', true, 'KQo'],
};
function decision(kind, wrongP, wrong) {
  const [h, b, facing, label] = SP[kind], board = cds(b), keys = facing ? ['fold', 'call', 'raise:12'] : ['check', 'bet:7'];
  const v = rnd(), pick = kind === 'big' ? (v < 0.75 ? 'bet:7' : 'check') : !facing ? (v < 0.5 ? 'check' : 'bet:7') : kind === 'river' ? (v < 0.6 ? 'fold' : 'call') : (v < 0.6 ? 'fold' : v < 0.9 ? 'call' : 'raise:12');
  const chosen = rnd() < wrongP && wrong !== pick ? wrong : pick;
  const opts = keys.map(k => { const bb = k === pick ? 0 : -(3 + 5 * rnd()); return { k, l: k === 'fold' ? 'Fold' : k === 'call' ? 'Call 6' : k === 'check' ? 'Check' : k.startsWith('bet') ? 'Bet 7' : 'Raise to 12', bb: +bb.toFixed(2), lo: +(bb - 0.4).toFixed(2), hi: +(bb + 0.4).toFixed(2) }; });
  const pk = opts.find(o => o.k === pick), ch = opts.find(o => o.k === chosen), bad = chosen !== pick;
  const r = { street: ['flop', 'turn', 'river'][board.length - 3], pos: 'BTN', hand: label, facing, need: facing ? 0.28 : null, pot: 20, players: 2, hero: cds(h), board, mode: 'clubwpt', chosen: chosen === 'fold' ? 'f' : /^(bet|raise)/.test(chosen) ? 'r' : 'c',
    answerKind: 'table', quality: 'table', grade: bad ? 'Mistake' : 'Best', gcls: bad ? 'r' : 'g', pick: pk.l, mix: [{ t: 'c', label: pk.l, freq: 1 }],
    br: { pick, chosen, opts, pot: 20, pickLabel: pk.l, chosenLabel: ch.l, tier: bad ? 'mistake' : 'best', bettor: facing ? 1 : null, live: [1], posterior: { 1: REG }, chosenBB: ch.bb, bestBB: pk.bb, lossBB: +(pk.bb - ch.bb).toFixed(2), pickLo: pk.lo, chosenHi: ch.hi, close: false } };
  r.hclass = L.handClassOf(r.hero, r.board); r.postLeak = L.bookOf(r);
  return r;
}
const PROFILES = {
  draws: [['draw', 0.8, 'call', 5], ['nothing', 0.15, 'call', 4], ['weak', 0.2, 'call', 3], ['top', 0.1, 'call', 3], ['thin', 0.2, 'check', 4], ['big', 0.3, 'check', 2], ['river', 0.2, 'call', 2]],
  bighand: [['draw', 0.1, 'call', 4], ['nothing', 0.9, 'call', 5], ['weak', 0.1, 'call', 3], ['thin', 0.1, 'check', 4], ['big', 0.85, 'check', 5], ['river', 0.15, 'call', 2]],
  river: [['draw', 0.1, 'call', 4], ['nothing', 0.1, 'call', 4], ['weak', 0.1, 'call', 3], ['thin', 0.1, 'check', 4], ['big', 0.1, 'check', 2], ['river', 0.9, 'call', 5]],
};
function build(name) {
  localStorage.clear(); CLUB.reset(); CP.reset(); LEDGER.reset(); H.resetHistory && H.resetHistory();
  localStorage.setItem('poker-coach-v1', JSON.stringify({ settings: { table: 'clubwpt', seats: 8 } }));
  CP.setPoolCheck({ hash: 'h', inBand: true }, 'h');
  const mix = PROFILES[name], tot = mix.reduce((a, m) => a + m[3], 0); seed = 11;
  const real = Date.now; let now = real() - 320 * 9 * 60e3; Date.now = () => now;
  for (let i = 0; i < 320; i++) {
    let u = rnd() * tot, m = mix[mix.length - 1]; for (const x of mix) { u -= x[3]; if (u < 0) { m = x; break; } }
    const rec = decision(m[0], m[1], m[2]);
    const g = (stack) => ({ players: [{ isHero: true, cards: rec.hero, stack, totalIn: 0, folded: false }, { name: 'Villain', cards: [2, 3], stack: 100, totalIn: 0 }], positions: () => ['BTN', 'BB'], bb: 1, board: rec.board, totalPot: 20, result: null });
    H.beginHand(g(100), 'clubwpt'); H.logDecision(rec); H.endHand(g(100 + Math.round((rnd() - 0.55) * 30))); now += 9 * 60e3;
  }
  Date.now = real; CP.evaluate();
  const top = CP.topLeak(), dt = CP.drillTop();
  console.log(`profile ${name}: top leak ${top && top.id}${top && top.habit ? ' / ' + top.habit : ''} "${top && top.words}" · drills aim at ${dt && dt.id} · rows ${CP.progressRows().map(r => r.id.replace('club-post-', '')).join(', ')}`);
  const dump = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); dump[k] = localStorage.getItem(k); }
  const f = path.join(OUT, `profile-${name}.json`); fs.writeFileSync(f, JSON.stringify(dump)); return f;
}
const files = Object.fromEntries(Object.keys(PROFILES).map(n => [n, build(n)]));
// ---- the app ----
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(s); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
process.env.KIT_ORIGIN = `http://127.0.0.1:${srv.address().port}`;
const { openApp, sleep } = await import('../../../tester-swarm/kit/kit.mjs');
const errs = [];
for (const [name, f] of Object.entries(files)) {
  const app = await openApp({ profile: f, shotDir: OUT });
  const shot = async (tag, full = false) => { await sleep(400); await app.page.screenshot({ path: path.join(OUT, `${name}-${tag}.png`), fullPage: full }); };
  await sleep(1200); await shot('home');
  console.log(`  ${name} home card: ${(await app.page.evaluate(() => { const g = document.querySelector('#clubHome .cl-goal'); const h = document.getElementById('leakHead'); return (g ? g.innerText : '(no goal)') + ' | leak card: ' + (h ? h.textContent : ''); })).replace(/\s+/g, ' ')}`);
  await app.page.evaluate(() => { const b = document.getElementById('menuLeaks'); b && b.scrollIntoView({ block: 'center' }); }); await shot('home-leak-card');
  await app.page.click('#menuLeaks').catch(async () => { await app.page.evaluate(() => document.getElementById('menuLeaks').click()); });
  await sleep(900); await shot('leaks');
  console.log(`  ${name} leaks panel: ${(await app.page.evaluate(() => { const s = document.querySelector('.wl-sent'), a = document.querySelector('[data-drill-name]'); return (s ? s.innerText : '(none)') + ' | ' + (a ? a.innerText : 'no drill line'); })).replace(/\s+/g, ' ')}`);
  await app.page.evaluate(() => window.__poker && window.__poker.openProgress ? window.__poker.openProgress() : null).catch(() => {});
  const opened = await app.page.evaluate(() => !!document.querySelector('[data-club-progress]'));
  if (!opened) { await app.page.evaluate(() => { const x = document.querySelector('#panel .x, #panelClose, [data-close]'); x && x.click(); }); await sleep(300); await app.page.evaluate(() => { const b = document.getElementById('menuProgress') || document.querySelector('[data-go="progress"]'); b && b.click(); }); await sleep(900); }
  await app.page.evaluate(() => { const r = document.querySelector('[data-club-progress]'); r && r.scrollIntoView({ block: 'start' }); }); await shot('progress');
  console.log(`  ${name} Progress rows: ${(await app.page.evaluate(() => [...document.querySelectorAll('[data-club-post-row]')].map(r => r.dataset.clubPostRow.replace('club-post-', '') + ': ' + r.querySelector('span').childNodes[0].textContent).join(' || ')))}`);
  if (app.errors.length) errs.push(...app.errors.map(e => name + ': ' + e));
  await app.close();
}
srv.close();
console.log(errs.length ? 'page errors:\n  ' + errs.join('\n  ') : 'no page errors');
console.log('shots in ' + path.relative(root, OUT));

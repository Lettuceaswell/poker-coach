// VAL-LIMP-001 browser trace: the app's strategy load fetches the limp extension (same origin) and a limper spot maps exact.
import { createRequire } from 'module';
import { spawn } from 'child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const PORT = +(process.argv[2] || 8791);
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1500));
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [], reqs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
p.on('response', r => { if (/preflop-6/.test(r.url())) reqs.push(`${r.status()} ${new URL(r.url()).pathname} ${new URL(r.url()).origin === `http://127.0.0.1:${PORT}` ? 'same-origin' : 'CROSS'}`); });
let ok = true; const check = (c, m) => { if (!c) { ok = false; console.log('FAIL:', m); } };
await p.goto(`http://127.0.0.1:${PORT}/`);
await p.evaluate(() => { localStorage.clear(); });
await p.reload();
await p.evaluate(() => { window.__poker.settings.speed = 'fast'; });
await p.click('#modeCash');
await p.waitForSelector('#actions button[data-a="raise"], #actions button[data-a="call"], #actions button[data-a="check"]', { timeout: 30000 });
await p.waitForFunction(() => window.__limpExtLoaded === true, null, { timeout: 30000 });
console.log('requests:', reqs);
check(reqs.some(r => /preflop-6-limp\.bin\.gz/.test(r) && /^200 /.test(r) && /same-origin/.test(r)), 'extension fetched same-origin 200');
const res = await p.evaluate(async () => {
  const coach = await import('/js/coach.js'), eng = await import('/js/engine.js'), bots = await import('/js/bots.js');
  const ext = new Uint8Array(await new Response((await fetch('data/preflop-6-limp.bin.gz')).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const S = coach.decodeStrategy(6, ext); // the same bytes the app swapped into its strategy
  let s = 7;
  const rng = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const g = new eng.Game({ sb: 5, bb: 10, rng }); const taken = new Set();
  g.addPlayer({ name: 'hero', isHero: true, persona: 'regular', stack: 1000 });
  for (let i = 1; i < 6; i++) g.addPlayer({ ...bots.makeBot(taken, rng), stack: 1000 });
  const out = { loaded: coach.limpExtLoaded(), spots: [] };
  for (let h = 0; h < 400 && out.spots.length < 5; h++) {
    for (const p of g.players) p.stack = 1000;
    g.startHand();
    while (!g.handOver) {
      if (g.toAct === 0 && g.street === 'preflop' && g.history.some(x => x.type === 'call' && x.amount <= g.bb && x.street === 'preflop')) {
        const m = coach.mapSpot(g);
        const row = m.node ? coach.strategyAt(S, m.node, coach.handClass(g.players[0].cards)) : null;
        out.spots.push({ q: m.quality, why: m.why, node: m.node && m.node.id, acts: m.node && m.node.acts.map(a => a.t), row: row && row.map(v => +v.toFixed(3)), hist: g.history.filter(x => x.street === 'preflop').map(x => x.seat + x.type[0] + x.amount).join(' ') });
      }
      const d = bots.decide(g, g.toAct, rng); g.act(d.type, d.to);
    }
  }
  return out;
});
console.log(JSON.stringify(res, null, 1));
check(res.loaded, 'limpExtLoaded true in page');
check(res.spots.length >= 3, 'found limper spots');
const within = res.spots.filter(sp => (sp.hist.match(/c10/g) || []).length <= 2); // tree takes up to 2 open limpers (+ the SB completing)
check(within.length >= 2, 'at least 2 spots within the tree limp cap');
for (const sp of within) { check(sp.q === 'exact' && sp.node >= 19138 && sp.row && Math.abs(sp.row.reduce((a, c) => a + c, 0) - 1) < 0.02, 'limper spot exact in extension: ' + JSON.stringify(sp)); }
console.log('page errors:', errs.length ? errs : 'none');
await b.close(); srv.kill();
console.log(ok ? 'limp-browser-test ok' : 'limp-browser-test FAIL');
process.exit(ok ? 0 : 1);

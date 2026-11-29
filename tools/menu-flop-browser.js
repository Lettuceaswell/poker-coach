// Real-app check (VAL-MENU-001): play seeded hands in headless Chromium until the hero faces a heads-up
// flop decision, wait for the live solve, and print the coach detail payload (menu actions + hero strategy).
// node tools/menu-flop-browser.js [--seed 42]   (port 8791)
import { createRequire } from 'module'; import { spawn } from 'child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const si = process.argv.indexOf('--seed'); const seed = si >= 0 ? +process.argv[si + 1] : 42;
const srv = spawn('python3', ['-m', 'http.server', '8791', '--bind', '127.0.0.1'], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1500));
let code = 1;
try {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  const ctx = await b.newContext({ viewport: { width: 393, height: 852 } });
  await ctx.addInitScript(s => { let x = s >>> 0; Math.random = () => { x = (x + 0x6D2B79F5) >>> 0; let t = x; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, seed);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8791/');
  await p.evaluate(() => { window.__poker.settings.speed = 'fast'; window.__poker.settings.seats = 3; });
  await p.click('#modeCash');
  let out = null;
  for (let k = 0; k < 800 && !out; k++) {
    if (await p.evaluate(() => document.getElementById('panel').classList.contains('on'))) { await p.click('#panelClose'); await p.waitForTimeout(300); continue; }
    const a = await p.evaluate(() => document.querySelector('#actions button[data-a]')?.dataset.a || null);
    if (!a) { await p.waitForTimeout(120); continue; }
    if (a === 'replay' || a === 'next') { await p.click('#actions [data-a="next"]'); continue; }
    const ok = await p.evaluate(() => { const g = window.__poker.game(); return g.street === 'flop' && g.players.filter(x => !x.folded).length === 2; });
    if (ok) {
      await p.waitForTimeout(6000);
      out = await p.evaluate(async () => {
        const pf = await import('/js/postflop-coach.js'); const { comboIndex } = await import('/js/postflop/solver.js'); const g = window.__poker.game();
        const hero = g.players.findIndex(x => x.isHero || x.hero);
        const d = await pf.detail(g, hero >= 0 ? hero : g.toAct);
        if (!d) return { error: 'detail null', hero };
        const h = g.players[hero >= 0 ? hero : g.toAct], n = d.actions.length, ci = comboIndex(h.cards[0], h.cards[1]);
        const row = Array.from({ length: n }, (_, a) => d.probs[ci * n + a]);
        return { street: g.street, board: g.board, pot: g.pot / g.bb, actions: d.actions, heroCombo: ci, heroStrategy: row, sum: row.reduce((s, v) => s + v, 0) };
      });
      if (out.error) { out = null; }
      break;
    }
    const btn = await p.$(`#actions [data-a="${a}"]`); if (btn) await btn.click({ timeout: 3000 }).catch(() => {});
    await p.waitForTimeout(80);
  }
  console.log(JSON.stringify({ seed, out, errs }, null, 1));
  const ty = out ? out.actions.map(a => a.type) : [];
  const bets = out ? out.actions.filter(a => a.type === 'bet').map(a => a.amount / out.pot) : [];
  console.log('bet/pot fractions', bets);
  code = out && ty.includes('allin') && bets.length === 2 && Math.abs(out.sum - 1) < 0.01 && out.heroStrategy.every(v => v >= 0) ? 0 : 1;
  await b.close();
} finally { srv.kill(); }
process.exit(code);

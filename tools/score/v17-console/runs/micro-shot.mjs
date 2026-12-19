import fs from 'fs'; import path from 'path';
import { startServer, launch, sleep } from '../../v2/lib.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../../..');
const st = JSON.parse(fs.readFileSync(path.join(root, 'tools/score/v13-face/returning-store.json'), 'utf8'));
{ const d = JSON.parse(st['poker-coach-v1']); d.settings = { ...d.settings, table: 'clubwpt', seats: 8, coach: 'after', stake: 'micro' }; st['poker-coach-v1'] = JSON.stringify(d); }
const srv = await startServer(root), b = await launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'America/Chicago' });
await ctx.addInitScript((s) => { if (sessionStorage.getItem('m')) return; localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('m', '1'); }, st);
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.clock.install({ time: new Date('2026-12-18T15:00:00-06:00') }); await p.goto(srv.origin + '/'); await sleep(2500);
await p.screenshot({ path: '/tmp/micro/console-1440.png' });
console.log(JSON.stringify({ errs, pl: await p.locator('[data-tile] >> text=/\\$/').first().textContent().catch(() => 'no $ text') }));
await b.close(); srv.close?.(); process.exit(0);

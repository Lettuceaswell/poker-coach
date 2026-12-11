// HEAL W2-WIRE Phase B: phone shots (390x844, dsf 1) of the stage-1 home (fresh-club profile, stage forced to 1), a veteran home,
// a ClubWPT drill reveal (Quick 2 minutes, first item answered) and its numbers. KIT_ORIGIN must point at a server on this worktree.
// usage: KIT_ORIGIN=http://127.0.0.1:<port> node heal/W2-WIRE/shots.mjs heal/W2-WIRE/shots
import { openApp, sleep } from '../../tester-swarm/kit/kit.mjs';
import fs from 'fs';
const out = process.argv[2] || 'heal/W2-WIRE/shots';
const log = [];
{ // stage-1 home, no leak yet
  const app = await openApp({ profile: 'fresh-club', shotDir: `${out}/b-stage1` });
  await sleep(600);
  await app.page.evaluate(() => window.__poker.stage.set(1));
  await sleep(700);
  await app.shot('home');
  await app.shot('home-full', true);
  const t = await app.page.evaluate(() => ({ menu: document.getElementById('menu').innerText, noLeak: (document.getElementById('menu').innerText.match(/No leaks? yet/g) || []).length,
    quick: (() => { const b = document.querySelector('[data-club-quick]'); if (!b) return null; const c = getComputedStyle(b); return { text: b.textContent, color: c.color, disabled: b.disabled }; })(),
    leakTile: !document.getElementById('menuLeaks').hidden }));
  log.push({ shot: 'stage1', ...t, errors: app.errors });
  // the drill reveal from the home's Quick 2 minutes
  await app.page.click('[data-club-quick]');
  await app.page.waitForSelector('.drill-acts button[data-i]', { timeout: 15000 });
  await sleep(500);
  await app.shot('drill-item');
  await app.page.evaluate(() => document.querySelector('.drill-acts button[data-i]').click());
  await sleep(900);
  await app.page.evaluate(() => { const v = document.querySelector('.drill-out .rv-verdict') || document.querySelector('.drill-out'); if (v) v.scrollIntoView({ block: 'start' }); });
  await sleep(400);
  await app.shot('drill-reveal');
  const rv = await app.page.evaluate(() => { const o = document.querySelector('.drill-out'); return o ? o.innerText.slice(0, 1500) : null; });
  log.push({ shot: 'reveal', text: rv, errors: app.errors });
  await app.close();
}
{ // veteran home
  const app = await openApp({ profile: 'veteran', shotDir: `${out}/b-veteran` });
  await sleep(1200);
  await app.shot('home');
  await app.shot('home-full', true);
  log.push({ shot: 'veteran', menu: await app.page.evaluate(() => document.getElementById('menu').innerText), errors: app.errors });
  await app.close();
}
fs.writeFileSync(`${out}/b-shots.json`, JSON.stringify(log, null, 1));
for (const l of log) console.log(l.shot, 'errors:', l.errors.length, l.noLeak != null ? `noLeak x${l.noLeak} quick=${JSON.stringify(l.quick)} leakTile=${l.leakTile}` : '');

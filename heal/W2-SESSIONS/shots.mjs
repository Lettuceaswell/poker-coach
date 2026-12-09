// phone shots for W2-SESSIONS: node heal/W2-SESSIONS/shots.mjs  (KIT_ORIGIN=http://127.0.0.1:8871)
import { openApp, sleep } from '../../tester-swarm/kit/kit.mjs';
const dir = 'heal/W2-SESSIONS/shots';
const app = await openApp({ profile: '/home/lettuceaswell/Projects/poker-coach/tester-swarm/kit/profiles/veteran.json', shotDir: dir });
const p = app.page;
await sleep(1200);
await app.shot('home');
await p.click('#clubHomeStart');
await p.waitForSelector('[data-club-part=item]');
const spots = await p.evaluate(async () => (await (await fetch('/data/postflop-club-drills.json')).json()).spots);
const info = () => p.evaluate(() => { const e = document.querySelector('[data-club-part=item]'); return e ? { id: +e.dataset.spotId, rev: e.dataset.review, un: e.dataset.unscored, txt: e.querySelector('.rung-head p').textContent } : null; });
const answer = async (wrong) => {
  const it = await info(), sp = spots.find(s => s.id === it.id);
  if (!sp) { await p.click('.drill-acts button[data-i="0"]'); return it; }
  const idx = wrong ? sp.opts.map((o, i) => [o.bb, i]).sort((a, b) => a[0] - b[0])[0][1] : sp.opts.findIndex(o => o.key === sp.pick);
  await p.click(`.drill-acts button[data-i="${idx}"]`);
  return it;
};
let n = 0, shotItem = false, shotFixed = false, missedOnce = false;
for (let guard = 0; guard < 40; guard++) {
  const it = await info(); if (!it) break;
  if (!shotItem) { await app.shot('item'); shotItem = true; }
  const wrong = n === 0 && !missedOnce; if (wrong) missedOnce = true;
  await answer(wrong);
  await p.waitForSelector('.drill-next');
  if (wrong) await app.shot('reveal-miss');
  if (await p.$('[data-fixed]') && !shotFixed) { await app.shot('fixed-it'); shotFixed = true; }
  n++;
  if (n === 5) { await p.click('[data-club-exit]'); await p.waitForSelector('[data-club-part=done]'); await app.shot('stopped-summary'); break; }
  await p.click('.drill-next'); await sleep(150);
  if (!(await p.$('[data-club-part=item]'))) break;
}
await app.page.reload(); await sleep(1500); await app.shot('home-after-reload');
await p.click('#clubHomeStart'); await p.waitForSelector('[data-club-part=item]');
await app.shot('resumed-item');
for (let guard = 0; guard < 40; guard++) {
  const it = await info(); if (!it) break;
  await answer(false); await p.waitForSelector('.drill-next');
  if (await p.$('[data-fixed]') && !shotFixed) { await app.shot('fixed-it'); shotFixed = true; }
  await p.click('.drill-next'); await sleep(150);
  if (!(await p.$('[data-club-part=item]'))) break;
}
await p.waitForSelector('[data-club-part=done]'); await app.shot('end-card', true);
console.log(await p.evaluate(() => document.querySelector('[data-club-part=done]').innerText));
console.log('errors', app.errors);
await app.close();

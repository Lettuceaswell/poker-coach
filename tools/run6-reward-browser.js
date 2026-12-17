// VAL-PT-007 browser check: every reward/earned element carries data-earned, and a stagnant history shows none.
//   node tools/run6-reward-browser.js        (ephemeral-port server, /usr/bin/chromium)
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import { startServer, launch, newPage } from './score/v2/lib.js';
const srv = await startServer(new URL('..', import.meta.url).pathname), browser = await launch(); homeAll(browser);
let fail = 0; const chk = (ok, m) => { console.log((ok ? 'PASS ' : 'FAIL ') + m); if (!ok) fail++; };
const sess = (rows) => `localStorage.setItem('poker-coach-progress-v1', JSON.stringify({ sessions: ${JSON.stringify(rows)} }));`;
const S = (t, ok, dec, dn, dg) => ({ t, dec, ok, bb: 0, dn, dg, cn: 0, ch: 0 });
// stagnant: 30% every session (24 decisions, 24 drills); improving: 30% x6 sessions then 85%
const stag = [1, 2, 3, 4, 5, 6, 7].map(i => S(i, 7 + (i % 3), 24, 24, 7 + (i % 3)));
const impr = [1, 2, 3, 4, 5, 6].map(i => S(i, 7 + (i % 2), 24, 24, 7 + (i % 2))).concat([S(7, 21, 24, 24, 21)]);
for (const [name, rows, expect] of [['stagnant', stag, 0], ['improving', impr, 1]]) {
  const p = await newPage(browser, srv.origin, { init: `if (!sessionStorage.__seeded) { sessionStorage.__seeded = 1; ${sess(rows)} }`, noGoto: false });
  await p.evaluate(() => document.querySelector('#menuProgress')?.click()); await p.waitForTimeout(400);
  const r = await p.evaluate(() => { const b = [...document.querySelectorAll('.pg-best')]; return { n: b.length, attr: b.filter(e => e.dataset.earned === 'personal-best').length, text: b.map(e => e.textContent).slice(0, 2) }; });
  chk(expect ? r.n > 0 && r.attr === r.n : r.n === 0, `${name} history: ${r.n} personal-best element(s), ${r.attr} with data-earned="personal-best" ${JSON.stringify(r.text)}`);
}
const p = await newPage(browser, srv.origin);
const rw = await p.evaluate(async () => {
  const R = await import('/js/reward.js');
  const ok = { correct: true, topFreq: 0.5, prior: { acc: 0.3, n: 20 }, now: { acc: 0.35, n: 20 }, label: 'x', review: true };
  const none = R.rewardFor({ ...ok, split: { recent: { k: 6, n: 20 }, earlier: { k: 12, n: 40 } } });           // stagnant 30% vs 30%
  const up = R.rewardFor({ ...ok, split: { recent: { k: 18, n: 20 }, earlier: { k: 8, n: 40 } } });            // 90% vs 20%
  const wrong = R.rewardFor({ ...ok, correct: false, split: { recent: { k: 18, n: 20 }, earlier: { k: 8, n: 40 } } });
  document.body.insertAdjacentHTML('beforeend', `<div id="rt">${R.rewardHTML(up)}</div>`);
  const el = document.querySelector('#rt .reward');
  return { none: none === null, wrong: wrong === null, up: !!up, attr: el && el.dataset.earned, line: el && el.querySelector('[data-earned="accuracy-up"]')?.textContent, tier: el && el.dataset.tier };
});
chk(rw.none && rw.wrong, 'no reward for a non-improving learner or a wrong answer (rewardFor returns null)');
chk(rw.up && rw.attr === 'reward-tier' && /moved from 20 to 90 percent/.test(rw.line || ''), `improving: reward element has data-earned="${rw.attr}", accuracy line has data-earned="accuracy-up": "${rw.line}"`);
await browser.close(); srv.close();
console.log(fail ? `FAIL ${fail}` : 'ALL PASS'); process.exit(fail ? 1 : 0);

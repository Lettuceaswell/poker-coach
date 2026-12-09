// HEAL W2-CLIMB judgement shots (390x844): home at stages 0-3, after a close, the first-run cards, a glossary sheet, the leak panel.
// KIT_ORIGIN=http://127.0.0.1:<port> node heal/W2-CLIMB/tools/judge-shots.mjs   -> heal/W2-CLIMB/shots/after/
import fs from 'fs'; import path from 'path';
import { openApp, sleep } from '../../../tester-swarm/kit/kit.mjs';
const here = path.dirname(new URL(import.meta.url).pathname), out = path.join(here, '../shots/after'), KP = path.join(here, '../../../tester-swarm/kit/profiles'), SP = path.join(here, '../profiles');
fs.mkdirSync(out, { recursive: true });
const snap = async (app, name, full = false) => { await sleep(350); await app.page.screenshot({ path: path.join(out, name + '.png'), fullPage: full }); };
const txt = async (app, name) => fs.writeFileSync(path.join(out, name + '.txt'), await app.page.evaluate(() => document.getElementById('menu').innerText));
const scrollTo = (app, sel) => app.page.evaluate((s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'start' }); }, sel);
const runs = [
  ['stage0-fresh-6max', 'fresh'], ['stage0-fresh-club', 'fresh-club'], ['stage1-veteran', path.join(KP, 'veteran.json')],
  ['stage2-synth', path.join(SP, 'synth-stage2.json')], ['stage2-veteran-forced', path.join(KP, 'veteran.json'), 2],
  ['stage3-synth', path.join(SP, 'synth-stage3.json')], ['after-close', path.join(SP, 'synth-close.json')], ['stage1-veteran-closed', path.join(KP, 'veteran-closed.json')],
];
for (const [name, prof, force] of runs) {
  const app = await openApp({ profile: prof }); await sleep(900);
  if (force != null) { await app.page.evaluate((v) => window.__poker.stage.set(v), force); await sleep(300); }
  await snap(app, name); await txt(app, name);
  await scrollTo(app, '#modeCash'); await snap(app, name + '-b');
  if (name === 'stage0-fresh-club') {
    for (let i = 1; i < 3; i++) { await app.page.evaluate(() => document.getElementById('menu').scrollTo(0, 0)); await app.page.click('#clubHome [data-fr-next]'); await sleep(250); await snap(app, `first-run-${i + 1}`); }
  }
  if (name === 'stage1-veteran') {
    await app.page.evaluate(() => document.getElementById('menu').scrollTo(0, 0));
    await app.page.click('#clubHome .cl-skill .gl-term'); await snap(app, 'glossary-one-button'); await app.page.click('#glSheet [data-gl-close]');
    await app.page.evaluate(() => { const t = [...document.querySelectorAll('#menuLeaks .gl-term')].find(e => e.dataset.term === 'price'); t && t.click(); }); await snap(app, 'glossary-price');
    await app.page.click('#glSheet [data-gl-close]');
    await app.page.click('#menuLeaks'); await snap(app, 'leaks-panel');
  }
  if (name === 'stage3-synth') { await app.page.evaluate(async () => { const G = await import('./js/glossary.js'); const s = document.createElement('div'); s.innerHTML = G.defineTerms('<p>a maniac</p>'); document.querySelector('#clubHome').appendChild(s); s.querySelector('.gl-term').click(); }); await snap(app, 'glossary-maniac-stage3'); }
  console.log(name, 'errors', app.errors.length); await app.close();
}

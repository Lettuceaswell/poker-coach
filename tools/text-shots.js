// text-shots.js: READING.md's gate. Opens the Why sheet on rigged ClubWPT 8-max spots at phone size (390x844), once answered right and
// once wrong (the best option of another kind), in each Look, judges the spot card with tools/text-rules.js (C1-C9) and screenshots it.
// usage: node tools/text-shots.js [--looks classic,lounge,arcade,paper,tv] [--out shots/text] [--seed 20261210] [--only value-set]
// Exit 1 on any break, missing shot or page error. Writes <out>/<look>-<spot>.png and <out>/cards.json.
import path from 'path'; import fs from 'fs'; import { fileURLToPath } from 'url';
import { makeEnv, openPage, selectTable, startPlay, sleep, closePanel } from './score/v8/ui-lib.js';
import { SIZES } from './score/v7/lib.js';
import { CHECK_CARD } from './text-rules.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(root, arg('--out', 'shots/text')), MAX_MS = +arg('--max-ms', 900000), SEED = +arg('--seed', 20261210);
fs.mkdirSync(OUT, { recursive: true });
// cards as text: rank + suit (s h d c)
const BASE = [
  { name: 'value-set', hero: ['7h', '7d'], flop: ['7s', 'Kc', '2d'], want: { toCall: 0 }, expect: /^bet/ }, // a set, checked to him: bets for value
  { name: 'mw-nopair', hero: ['Qh', '8c'], flop: ['Kd', '6s', '7s'], want: { toCall: 1, minLive: 3 } }, // queen high, 3+ players, facing a bet
];
// each spot twice: right (the pick) and wrong (the best option of another kind)
const SPOTS = BASE.flatMap(s => [{ ...s, name: s.name + '-right', act: 'pick' }, { ...s, name: s.name + '-wrong', act: 'wrong' }])
  .concat([{ name: 'set-facing-worst', hero: ['7h', '7d'], flop: ['7s', 'Kc', '2d'], want: { toCall: 1 }, act: 'worst' }]); // folding a set: a big mistake
const LOOKS = arg('--looks', 'classic,paper').split(',');
const ONLY = arg('--only', '') ? arg('--only', '').split(',') : null;
const todo = SPOTS.filter(s => !ONLY || ONLY.some(o => s.name.includes(o)));
const card = (t) => '23456789TJQKA'.indexOf(t[0]) * 4 + 'shdc'.indexOf(t[1]);
const env = await makeEnv(root);
const out = []; let breaks = 0, missing = 0, errs = 0;
const size = SIZES.find(s => s.name === '390x844');
for (const look of LOOKS) {
const p = await openPage(env, { size, seed: SEED, settings: { look, coach: 'after', speed: 'normal', orbitReview: false, calibration: false } });
await selectTable(p, 'clubwpt', 8); await startPlay(p);
const HERO = () => [...document.querySelectorAll('#actions button[data-a]')].filter(x => x.getBoundingClientRect().width > 1).map(x => x.dataset.a);
const t0 = Date.now(); let cur = 0, rigged = false, hands = 0;
while (cur < todo.length && Date.now() - t0 < MAX_MS) {
  const S = todo[cur];
  const st = await p.evaluate(async (HS) => {
    const HERO = new Function('return (' + HS + ')()'); const t = performance.now();
    while (performance.now() - t < 40000) {
      const a = HERO();
      if (a.includes('next')) return { over: true };
      if (a.some(x => /^(fold|check|call)$/.test(x))) {
        const g = window.__poker.game(), cs = window.__poker.coach(), live = g.players.filter(x => !x.folded && !x.out).length, toCall = g.legal().toCall;
        if (g.street === 'preflop') return { street: 'preflop', live, toCall, bb: g.bb };
        if (cs && (cs.brState === 'ready' || cs.brState === 'estimate')) return { street: g.street, live, toCall, bb: g.bb, brState: cs.brState, hand: cs.hand || '', br: cs.br ? { options: cs.br.options.map(o => ({ key: o.key, bb: o.bb })), pick: cs.br.pick } : null };
      }
      await new Promise(r => setTimeout(r, 40));
    }
    return { over: true, timeout: true };
  }, HERO.toString());
  if (st.over) { rigged = false; hands++; await closePanel(p); await p.click('#actions button[data-a="next"]', { timeout: 1500 }).catch(() => {}); await sleep(150); continue; }
  if (st.street === 'preflop') {
    // rig only cheap pots (no raise above 3 BB to call), so he sees the flop with several players
    if (!rigged && st.toCall <= st.bb * 3) {
      await p.evaluate(({ hero, flop }) => {
        const g = window.__poker.game(), hi = g.players.findIndex(x => x.isHero), want = [...hero, ...flop], W = new Set(want);
        const old = g.players[hi].cards.slice();
        let rest = g.deck.filter(c => !W.has(c)).concat(old.filter(c => !W.has(c)));
        g.players.forEach((pl, i) => { if (i !== hi) pl.cards = pl.cards.map(c => (W.has(c) ? rest.shift() : c)); });
        g.players[hi].cards = hero.slice();
        const burn = rest.pop();
        g.deck = rest.concat([flop[2], flop[1], flop[0], burn]); // dealt from the end: burn, then the flop
        window.__poker.render && window.__poker.render();
      }, { hero: S.hero.map(card), flop: S.flop.map(card) });
      rigged = true;
    }
    await p.evaluate((a) => window.__poker.act(a), st.toCall > 0 ? (rigged ? 'call' : 'fold') : 'check');
    await sleep(100); continue;
  }
  // postflop
  const match = rigged && st.street === 'flop' && st.brState === 'ready' && st.br && (S.want.toCall ? st.toCall > 0 : st.toCall === 0) && st.live >= (S.want.minLive || 2)
    && (!S.expect || S.expect.test(st.br.pick));
  if (!match) { await p.evaluate((a) => window.__poker.act(a), st.toCall > 0 ? 'fold' : 'check'); await sleep(100); continue; }
  const fam0 = (k) => { const f = k.split(':')[0]; return f === 'bet' || f === 'raise' ? 'r' : f === 'call' || f === 'check' ? 'c' : f; };
  const others = st.br.options.filter(o => fam0(o.key) !== fam0(st.br.pick)).sort((a, b) => b.bb - a.bb);
  const worst = st.br.options.slice().sort((a, b) => a.bb - b.bb)[0];
  const pk = S.act === 'wrong' && others.length ? others[0].key : S.act === 'worst' && worst ? worst.key : st.br.pick, m = /([\d.]+)/.exec(pk), fam = pk.split(':')[0];
  const act = fam === 'bet' || fam === 'raise' ? 'raise' : fam, to = act === 'raise' ? (/allin/.test(pk) ? null : Math.round(+m[1] * st.bb)) : null;
  const opened = await p.evaluate(async ({ act, to }) => {
    window.__poker.act(act, to == null ? undefined : to); const t = performance.now();
    while (performance.now() - t < 2500) { const s = document.getElementById('status'); if (s && s.classList.contains('why-tap') && s.querySelector('.grade')) return true; await new Promise(r => setTimeout(r, 30)); }
    return false;
  }, { act, to });
  if (!opened) { await closePanel(p); continue; }
    const inPanel = await p.evaluate(async () => { const g = document.querySelector('#status.why-tap .grade'); if (!g) return false; g.click(); await new Promise(r => setTimeout(r, 350)); return document.getElementById('panel').classList.contains('on'); });
  if (!inPanel) { await closePanel(p); continue; }
  await p.screenshot({ path: path.join(OUT, `${look}-${S.name}.png`) });
  if (process.argv.includes('--answers')) { // also shoot the answer list (every option in BB, the EV bars): all folds opened, scrolled to it
    const has = await p.evaluate(() => { document.querySelectorAll('#panelBody details').forEach(d => { d.open = true; }); const e = document.querySelector('#panelBody .optrows'); if (e) e.scrollIntoView({ block: 'center' }); return !!e; });
    if (has) { await sleep(150); await p.screenshot({ path: path.join(OUT, `${look}-${S.name}-answers.png`) }); }
    await p.evaluate(() => { document.querySelectorAll('#panelBody details').forEach(d => { d.open = false; }); document.getElementById('panelBody').scrollTop = 0; });
  }
  const chk = await p.evaluate(CHECK_CARD, { wrong: S.act !== 'pick' });
  const txt = 0 && await p.evaluate(() => { const b = document.getElementById('panelBody'); const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : '');
    return { title: (document.getElementById('panelTitle') || {}).textContent || '', state: t(b.querySelector('[data-why-state]')), verdict: t(b.querySelector('[data-verdict]')), reason: t(b.querySelector('[data-reason]')), next: t(b.querySelector('[data-next]')) }; });
  await closePanel(p);
  out.push({ look, file: `${look}-${S.name}.png`, pick: st.br.pick, played: pk, breaks: chk.breaks, facts: chk.facts });
  breaks += chk.breaks.length;
  console.log(look, S.name, chk.breaks.length ? 'BREAKS ' + JSON.stringify(chk.breaks) : 'ok', JSON.stringify(chk.facts));
  cur++; rigged = false;
}
console.log(`${look}: shots ${todo.length - (todo.length - cur)}/${todo.length}; missing ${todo.slice(cur).map(s => s.name).join(', ') || 'none'}; page errors ${p.errs.length} ${p.errs.slice(0, 3).join(' | ')}`);
missing += todo.length - cur; errs += p.errs.length;
await p.__ctx?.close?.().catch(() => {});
}
fs.writeFileSync(path.join(OUT, 'cards.json'), JSON.stringify(out, null, 1));
console.log(`text-shots: ${out.length} cards, ${breaks} breaks, ${missing} missing, ${errs} page errors`);
await env.close();
process.exit(breaks || missing || errs ? 1 : 0);

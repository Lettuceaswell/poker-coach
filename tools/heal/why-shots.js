// HEAL W2-DECIDER teach-back shots: plays the ClubWPT 8-max table on a 390x844 phone (deviceScaleFactor 1), acts, taps the grade chip
// and photographs the Why sheet it opens (and the chip itself). Covers fold/call/bet/raise, preflop/postflop, heads-up/multiway and
// Best/Mistake. Writes heal/W2-DECIDER/shots/*.png and shots/index.json (the sheet's head text per shot) for NOTES.md.
// usage: node tools/heal/why-shots.js [--max-ms 480000] [--out heal/W2-DECIDER/shots]
import path from 'path'; import fs from 'fs'; import { fileURLToPath } from 'url';
import { makeEnv, openPage, selectTable, startPlay, sleep, closePanel } from '../score/v8/ui-lib.js';
import { SIZES } from '../score/v7/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(root, arg('--out', 'heal/W2-DECIDER/shots')), MAX_MS = +arg('--max-ms', 480000);
fs.mkdirSync(OUT, { recursive: true });
const ONLY = arg('--only', '') ? arg('--only', '').split(',') : null, K0 = +arg('--start', 0);
const want = new Set(ONLY || ['pre-fold-best', 'pre-raise', 'pre-call', 'pre-mistake', 'post-fold-hu', 'post-call', 'post-bet', 'post-raise', 'post-mistake', 'post-mw', 'post-best-hu', 'post-check', 'post-nopair']);
const SEED = +arg('--seed', 20261209);
const got = {}, index = [];
const env = await makeEnv(root);
const size = SIZES.find(s => s.name === '390x844');
const p = await openPage(env, { size, seed: SEED, settings: { coach: 'after', speed: 'normal', orbitReview: false, calibration: false } });
await selectTable(p, 'clubwpt', 8); await startPlay(p);
const t0 = Date.now(); let k = K0;
const HERO = () => [...document.querySelectorAll('#actions button[data-a]')].filter(x => x.getBoundingClientRect().width > 1).map(x => x.dataset.a);
while (Date.now() - t0 < MAX_MS && Object.keys(got).length < want.size) {
  // wait for his turn (or the hand end)
  const st = await p.evaluate(async (HS) => {
    const HERO = new Function('return (' + HS + ')()');
    const t = performance.now();
    while (performance.now() - t < 25000) {
      const a = HERO();
      if (a.includes('next')) return { over: true };
      if (a.some(x => /^(fold|check|call)$/.test(x))) {
        const g = window.__poker.game(), cs = window.__poker.coach();
        if (g.street === 'preflop') return { street: 'preflop', mix: cs && (cs.tbl || cs.mix), live: g.players.filter(x => !x.folded && !x.out).length, toCall: g.legal().toCall };
        if (cs && cs.brState === 'ready' && cs.br) return { street: g.street, hand: cs.hand || '', br: { options: cs.br.options.map(o => ({ key: o.key, bb: o.bb })), pick: cs.br.pick }, live: g.players.filter(x => !x.folded && !x.out).length, toCall: g.legal().toCall, bb: g.bb };
        if (cs && cs.brState === 'estimate') return { street: g.street, est: true, live: g.players.filter(x => !x.folded && !x.out).length, toCall: g.legal().toCall };
      }
      await new Promise(r => setTimeout(r, 40));
    }
    return { over: true, timeout: true };
  }, HERO.toString());
  if (st.over) { await closePanel(p); await p.click('#actions button[data-a="next"]', { timeout: 1500 }).catch(() => {}); await sleep(150); continue; }
  // choose: the pick (Best) or the worst row (Mistake); preflop: the top action, or fold when it is not the top action
  let act, to = null, label;
  const mw = st.live >= 3;
  if (st.street === 'preflop') {
    const top = (st.mix || []).reduce((a, m) => (!a || m.freq > a.freq ? m : a), null);
    const tt = top ? top.t : 'f';
    const tryMistake = !got['pre-mistake'] && tt !== 'f' && Math.random() < 0.5;
    const t = tryMistake ? 'f' : tt;
    label = tryMistake ? 'pre-mistake' : t === 'f' ? 'pre-fold-best' : t === 'r' ? 'pre-raise' : 'pre-call';
    if (got[label] && !(label === 'pre-fold-best' && false)) { act = t === 'f' ? (st.toCall > 0 ? 'fold' : 'check') : t === 'c' ? (st.toCall > 0 ? 'call' : 'check') : 'raise'; label = null; }
    else act = t === 'f' ? (st.toCall > 0 ? 'fold' : 'check') : t === 'c' ? (st.toCall > 0 ? 'call' : 'check') : 'raise';
    if (act === 'raise') to = await p.evaluate(() => { const g = window.__poker.game(), L = g.legal(); return Math.min(L.maxTo, Math.max(L.minTo, Math.round(Math.max(L.currentBet * 3, g.bb * 2.5)))); });
    if (st.toCall === 0 && act === 'check' && label === 'pre-fold-best') label = null; // a free check is not a fold
  } else if (st.br) {
    const opts = st.br.options, pk = opts.find(o => o.key === st.br.pick), worst = opts.reduce((a, o) => (o.bb < a.bb ? o : a));
    const fam = (key) => key.split(':')[0];
    const mistakeOk = pk.bb - worst.bb > 1.5 && !got['post-mistake'];
    const useMistake = mistakeOk && Math.random() < 0.35;
    let o = useMistake ? worst : pk;
    if (ONLY || (!useMistake && Math.random() < 0.6)) { // act a still-missing kind when it is on the menu (his choice, graded Best or Mistake by the pick)
      const need = (ONLY || ['post-call', 'post-raise', 'post-bet']).filter(x => !got[x]).map(x => x.replace('post-', '').replace(/-(hu|mw)$/, ''));
      const hit = opts.filter(x => need.includes(fam(x.key))).sort((a, b) => b.bb - a.bb)[0];
      if (hit) o = hit; }
    const f = fam(o.key);
    label = useMistake ? 'post-mistake' : mw && !got['post-mw'] ? 'post-mw' : f === 'fold' ? (mw ? 'post-fold-mw' : 'post-fold-hu') : f === 'call' ? 'post-call' : f === 'check' ? 'post-check' : f === 'bet' ? 'post-bet' : 'post-raise';
    if (!useMistake && !mw && !got['post-best-hu'] && got[label]) label = 'post-best-hu';
    if (ONLY || (!useMistake && ['call', 'raise', 'bet'].includes(f) && !got['post-' + f] && o !== pk)) label = f === 'fold' ? (mw ? 'post-fold-mw' : 'post-fold-hu') : 'post-' + f;
    if (ONLY && want.has('post-mw') && mw && !got['post-mw']) label = 'post-mw';
    if (want.has('post-nopair') && !got['post-nopair'] && /\bhigh\b/.test(st.hand) && !/pair of|pocket|two pair|three|set|trips/.test(st.hand)) label = 'post-nopair'; // a no-pair spot: the rule must name the high card
    if (got[label] || !want.has(label)) label = null;
    act = f === 'bet' || f === 'raise' ? 'raise' : f;
    if (act === 'raise') { const m = /([\d.]+)/.exec(o.key); to = m ? Math.round(+m[1] * st.bb) : null; if (/allin/.test(o.key)) to = await p.evaluate(() => window.__poker.game().legal().maxTo); }
  } else { act = st.toCall > 0 ? 'fold' : 'check'; label = null; }
  if (label && !want.has(label)) label = null;
  // act, then tap the grade chip while the Why is still offered (after he acted, not on his turn)
  const opened = await p.evaluate(async ({ act, to }) => {
    window.__poker.act(act, to == null ? undefined : to);
    const t = performance.now();
    while (performance.now() - t < 2500) {
      const s = document.getElementById('status');
      const g = s && s.classList.contains('why-tap') && s.querySelector('.grade');
      if (g) return true;
      await new Promise(r => setTimeout(r, 30));
    }
    return false;
  }, { act, to });
  if (!opened || !label) { await closePanel(p); continue; }
  k++;
  const file = `${String(k).padStart(2, '0')}-${label}`;
  await p.screenshot({ path: path.join(OUT, file + '-chip.png') }); // the table with his grade chip (and its Next-time line), before the Why opens
  const inPanel = await p.evaluate(async () => { const g = document.querySelector('#status.why-tap .grade'); if (!g) return false; g.click(); await new Promise(r => setTimeout(r, 350)); return document.getElementById('panel').classList.contains('on'); });
  const isWhy = inPanel && await p.evaluate(() => /·/.test((document.getElementById('panelTitle') || {}).textContent || '') && !!document.querySelector('#panelBody [data-why-state]'));
  if (!isWhy) { k--; await closePanel(p); continue; } // another sheet (the Read-the-table quiz) took the screen
  await p.screenshot({ path: path.join(OUT, file + '.png') });
  const txt = await p.evaluate(() => { const b = document.getElementById('panelBody'); const head = b.querySelector('[data-why-head]'); const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : '');
    return { title: (document.getElementById('panelTitle') || {}).textContent || '', state: t(b.querySelector('[data-why-state]')), verdict: t(b.querySelector('[data-verdict]')), reason: t(b.querySelector('[data-reason]')), next: t(b.querySelector('[data-next]')), withheld: t(b.querySelector('[data-withheld-head]')), more: !!b.querySelector('details[data-more]'), moreOpen: !!b.querySelector('details[data-more][open]') }; });
  await closePanel(p);
  const chip = await p.evaluate(() => (document.getElementById('status') || {}).innerText || '');
  got[label] = true; index.push({ file: file + '.png', label, street: st.street, live: st.live, act, ...txt, chip: chip.replace(/\s+/g, ' ').trim() });
  console.log(file, JSON.stringify(txt).slice(0, 400));
}
const prev = ONLY && fs.existsSync(path.join(OUT, 'index.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8')) : [];
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(prev.concat(index), null, 1));
console.log(`shots ${index.length}: ${Object.keys(got).join(', ')}; missing ${[...want].filter(x => !got[x]).join(', ') || 'none'}; page errors ${p.errs.length} ${p.errs.slice(0, 3).join(' | ')}`);
await env.close();

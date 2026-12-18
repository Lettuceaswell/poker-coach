// reading-atlas.js: drives the real app at phone size (390x844, deviceScaleFactor 1) to every screen that shows coaching,
// explanation or analysis text and screenshots each one, so the reading work has a complete inventory.
// Flow: fresh install at the ClubWPT 8-max table (placement test), ~44 played hands with a mix of good and deliberately bad
// actions (status chip, Why right/wrong, coach before acting, seat profile/range, live Analysis tabs, Read the table with
// readOrbits=1), then every ClubWPT menu screen (leaks, hands, replay, orbit review, Analysis, Review, Report, Lab, Library,
// Progress, Ladder rung/drills/checkpoint, preflop lesson, Drills, Today, Warm up, check-up), then the 6-max table (Drills
// preflop + postflop, Ladder, Quiz, Concepts, Today). Long panels also get scrolled shots (#panelBody, viewport steps, max 4).
// usage: node tools/reading-atlas.js [--dump-store file.json] [--out shots/atlas] [--look classic|lounge|arcade|paper|tv] [--only slug,slug] [--hands 44] [--seed 20261215]
// Writes <out>/<NN>-<slug>.png (+ -2/-3/-4 scrolled) and <out>/atlas.json. Exit 0 even when screens are unreachable (listed).
import { homeAll } from './lib/home-all.mjs'; // ROADMAP F.2: reach the Everything view's buttons from Home
import path from 'path'; import fs from 'fs'; import { fileURLToPath } from 'url';
import { makeEnv, openPage, selectTable, sleep, closePanel, toMenu } from './score/v8/ui-lib.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
// --folds-shut (READING-GAUGE A2, Levi's go 2026-12-15): the Why sheet is shot as he sees it, folds closed (scroll shots then show what a tap would open, not everything at once)
const FOLDS_SHUT = process.argv.includes('--folds-shut');
const OUT = path.resolve(root, arg('--out', 'shots/atlas')), LOOK = arg('--look', 'classic'), HANDS = +arg('--hands', 44), SEED = +arg('--seed', 20261215);
const ONLY = arg('--only', '') ? new Set(arg('--only', '').split(',').map(s => s.trim()).filter(Boolean)) : null;
fs.mkdirSync(OUT, { recursive: true });
if (!ONLY) for (const f of fs.readdirSync(OUT)) if (/^\d+-.*\.png$/.test(f)) fs.unlinkSync(path.join(OUT, f)); // a full run replaces the last atlas
const T0 = Date.now();
const atlas = [];               // {id, slug, title, how, files[], textChars, ok, error?}
const seen = new Set();         // slugs captured
const want = (slug) => !ONLY || ONLY.has(slug);
const log = (...a) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0)}s]`, ...a);

const env = await makeEnv(root); homeAll(env.browser);
const size = { name: '390x844', width: 390, height: 844, dsf: 1, mobile: true, phone: true };
const p = await openPage(env, { size, seed: SEED, settings: { look: LOOK, coach: 'after', speed: 'fast', orbitReview: false, calibration: false, readTable: true, readOrbits: 1 } });
p.setDefaultTimeout(5000);

// ---------- page helpers ----------
const panelOn = () => p.evaluate(() => document.getElementById('panel')?.classList.contains('on'));
const panelTitle = () => p.evaluate(() => document.getElementById('panelTitle')?.textContent || '');
const topSel = '#panelBody > .pview:not([hidden])';
const has = (sel) => p.evaluate((s) => { const e = [...document.querySelectorAll(s)].find(x => { const r = x.getBoundingClientRect(); return r.width > 1 && r.height > 1; }); return !!e; }, sel);
const exists = (sel) => p.evaluate((s) => !!document.querySelector(s), sel);
async function waitFor(fn, ms = 5000, step = 80) { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(step); } return false; }
const waitSel = (sel, ms = 5000) => waitFor(() => has(sel), ms);
// click: real click when visible, else a DOM click (hidden menu tiles); returns how
async function press(sel) {
  if (await has(sel)) { const ok = await p.click(sel, { timeout: 2500 }).then(() => true, () => false); if (ok) return 'tap'; }
  const ok = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel);
  return ok ? 'dom-click (not visible)' : null;
}
const domClick = (sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel);
async function goMenu() { await closePanel(p); if (!(await has('#modeCash'))) await toMenu(p); await closePanel(p); await sleep(250); return has('#modeCash'); }
async function settle(ms = 350) { await sleep(ms); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); }

// ---------- the shooter ----------
// shoot the current screen; panel open -> scroll #panelBody in viewport steps (max 4 shots); home -> scroll #menu
async function shoot(slug, how, { title = null, force = false, settleMs = 350 } = {}) {
  if (seen.has(slug) && !force) return true;
  seen.add(slug);
  if (!want(slug)) return true;
  const id = atlas.length + 1, nn = String(id).padStart(2, '0');
  const rec = { id, slug, title: '', how, files: [], textChars: 0, ok: false };
  atlas.push(rec);
  try {
    await settle(settleMs);
    const info = await p.evaluate((topSel) => {
      const panel = document.getElementById('panel')?.classList.contains('on'), menu = document.getElementById('menu')?.classList.contains('on');
      const vis = (e) => !!e && e.getBoundingClientRect().width > 1;
      let el = null, scroller = null, title = '';
      if (panel) { el = document.querySelector(topSel) || document.getElementById('panelBody'); scroller = '#panelBody'; title = document.getElementById('panelTitle')?.textContent || ''; }
      else if (menu) { el = document.getElementById('menu'); scroller = '#menu'; title = 'Home'; }
      else { el = document.getElementById('status'); title = 'Table'; }
      let text = vis(el) ? (el.innerText || '') : '';
      if (!panel && !menu) { const t = document.getElementById('table') || document.body; text = [document.getElementById('status')?.innerText || ''].join('\n'); }
      const sc = scroller && document.querySelector(scroller);
      return { title, chars: text.replace(/\s+/g, ' ').trim().length, scroller, sh: sc ? sc.scrollHeight : 0, ch: sc ? sc.clientHeight : 0 };
    }, topSel);
    rec.title = title || info.title; rec.textChars = info.chars;
    const f0 = `${nn}-${slug}.png`; await p.screenshot({ path: path.join(OUT, f0) }); rec.files.push(f0);
    if (info.scroller && info.sh > info.ch + 40) {
      const step = Math.max(200, Math.floor(info.ch * 0.85));
      for (let k = 1; k < 4; k++) {
        const top = await p.evaluate(([s, y]) => { const e = document.querySelector(s); const before = e.scrollTop; e.scrollTop = y; return [before, e.scrollTop]; }, [info.scroller, step * k]);
        if (top[1] <= top[0] + 10) break;
        await sleep(200);
        const f = `${nn}-${slug}-${k + 1}.png`; await p.screenshot({ path: path.join(OUT, f) }); rec.files.push(f);
      }
      await p.evaluate((s) => { document.querySelector(s).scrollTop = 0; }, info.scroller);
    }
    rec.ok = true;
    log('shot', `${nn}-${slug}`, `"${rec.title}"`, rec.textChars, 'chars', rec.files.length > 1 ? `(${rec.files.length} shots)` : '');
  } catch (e) { rec.error = String(e.message || e).split('\n')[0]; log('shot FAILED', slug, rec.error); }
  return rec.ok;
}
function miss(slug, why, how = '') {
  if (seen.has(slug) || !want(slug)) return;
  seen.add(slug);
  atlas.push({ id: atlas.length + 1, slug, title: '', how, files: [], textChars: 0, ok: false, error: why });
  log('UNREACHED', slug, '-', why);
}
async function step(name, fn) { try { await fn(); } catch (e) { log('step error', name, String(e.message || e).split('\n')[0]); } }

// ---------- generic item runner (drills, quiz, ladder, lessons, today, warm-up, placement, check-up, concepts) ----------
// shoots the first item, the first right reveal and the first wrong reveal (by the reveal's grade chip), then (needEnd) answers
// on to the end screen. kindOf(): sub-kind of the current item ('' or e.g. 'pre'/'post') so each kind gets its own item/reveals.
const ANSWER = `${topSel} button[data-i]:not([disabled]):not(.cc-dunno)`;
const NEXT = `${topSel} .drill-next-bar button, ${topSel} [data-club-next], ${topSel} .drill-next`;
async function runItems(prefix, how, { max = 12, needEnd = false, kinds = [''], kindOf = null, endSlug = prefix + '-end', pass = [], onItem = null } = {}) {
  const got = {}; let n = 0, k = 0;
  const done = () => kinds.every(kd => got[kd + 'item'] && got[kd + 'right'] && got[kd + 'wrong']);
  while (n < max) {
    // wait for an answerable item, a pass-through button or an end screen
    let state = null;
    await waitFor(async () => {
      if (await has(ANSWER)) { state = 'item'; return true; }
      for (const s of pass) if (await has(`${topSel} ${s}`)) { state = 'pass:' + s; return true; }
      if (!(await panelOn())) { state = 'closed'; return true; }
      return false;
    }, 6000);
    if (!state) { state = 'end'; }
    if (state.startsWith('pass:')) { await domClick(`${topSel} ${state.slice(5)}`); await sleep(300); continue; }
    if (state !== 'item') break;
    const kd = kindOf ? await kindOf() : '';
    const tag = kd ? `-${kd}` : '';
    if (!got[kd + 'item']) { got[kd + 'item'] = true; await shoot(`${prefix}${tag}-item`, how); }
    if (onItem) await onItem(n);
    const nb = await p.evaluate((s) => document.querySelectorAll(s).length, ANSWER);
    // cycle answers so both outcomes show up; a needed outcome that has not come yet moves the index on
    const idx = (n * 5 + (n >> 1) + (k++ >> 2)) % nb;
    await p.evaluate(([s, i]) => document.querySelectorAll(s)[i].click(), [ANSWER, idx]);
    const g = await waitFor(() => exists(`${topSel} .grade`), 3000, 60) ? await p.evaluate((t) => {
      const gs = [...document.querySelectorAll(t + ' .grade')]; const e = gs[gs.length - 1]; const c = new Set(e.className.split(/\s+/)); const tx = (e.textContent || '').trim();
      if (['g-mistake', 'r', 'qno'].some(x => c.has(x))) return 'wrong'; // token match: "g-mistake" must not read as "g"
      if (['g', 'qok', 'g-best', 'g-good'].some(x => c.has(x)) || /^(Right|Correct|Best|Good|Fine)/i.test(tx)) return 'right';
      if (['y', 'g-close'].some(x => c.has(x)) || /^Close/i.test(tx)) return 'close';
      return 'wrong';
    }, topSel) : 'unknown';
    const out = g === 'close' ? 'wrong' : g;
    if ((out === 'right' || out === 'wrong') && !got[kd + out]) { got[kd + out] = true; await shoot(`${prefix}${tag}-reveal-${out}${g === 'close' ? '' : ''}`, how + ` · answered ${g}`); }
    n++;
    if (!needEnd && done()) return got;
    if (!(await has(NEXT))) { await sleep(400); if (!(await has(NEXT))) break; }
    await p.evaluate((s) => { const b = [...document.querySelectorAll(s)].pop(); b && b.click(); }, NEXT);
    await sleep(250);
  }
  if (needEnd && await panelOn() && !(await has(ANSWER))) await shoot(endSlug, how + ` · after ${n} answers`);
  else if (needEnd) miss(endSlug, `no end screen after ${n} answers (cap ${max})`, how);
  for (const kd of kinds) { const tag = kd ? `-${kd}` : ''; for (const o of ['item', 'reveal-right', 'reveal-wrong']) if (!got[kd + o.replace('reveal-', '')]) miss(`${prefix}${tag}-${o}`, `not reached in ${n} answers`, how); }
  return got;
}

// ================= phase 1: ClubWPT fresh install: home + placement test =================
log('look', LOOK, 'out', OUT);
const sel = await selectTable(p, 'clubwpt', 8);
log('table', JSON.stringify(sel));
await goMenu();
await step('home-fresh', async () => { await shoot('home-club-fresh', 'fresh install, ClubWPT 8-max home'); });
await step('placement', async () => {
  if (!(await exists('#clubHome [data-placement]'))) return miss('placement-item', 'no placement button on ClubWPT home');
  await press('#clubHome [data-placement]');
  await waitSel(ANSWER, 8000);
  await runItems('placement', 'Home > Take the placement test', { max: 16, needEnd: true, endSlug: 'placement-result' });
  await goMenu();
});

// ================= phase 2: play ClubWPT hands =================
const card = (t) => '23456789TJQKA'.indexOf(t[0]) * 4 + 'shdc'.indexOf(t[1]);
const STATE = async (maxMs) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const t = performance.now(); let tPost = null;
  while (performance.now() - t < maxMs) {
    if (document.getElementById('panel').classList.contains('on')) return { panel: true, title: document.getElementById('panelTitle').textContent };
    if (document.getElementById('menu').classList.contains('on')) return { menu: true };
    const a = [...document.querySelectorAll('#actions button[data-a]')].filter(vis).map(b => b.dataset.a);
    if (a.includes('next')) return { over: true };
    if (a.some(x => /^(fold|check|call)$/.test(x))) {
      const P = window.__poker, g = P.game(), cs = P.coach(), L = g.legal();
      const base = { street: g.street, toCall: L.toCall, bb: g.bb, live: g.players.filter(x => !x.folded && !x.out).length, canRaise: !!L.canRaise, minTo: L.minTo, maxTo: L.maxTo, cur: L.currentBet, hand: g.handNo, csReady: !!(cs && !cs.loading && !cs.off && cs.mix) };
      if (g.street === 'preflop') return base;
      if (tPost == null) tPost = performance.now();
      if (cs && (cs.brState === 'ready' || cs.brState === 'estimate') && cs.br) return { ...base, brState: cs.brState, br: { options: cs.br.options.map(o => ({ key: o.key, bb: o.bb })), pick: cs.br.pick } };
      if (performance.now() - tPost > 7000) return { ...base, brState: 'none' };
    }
    await new Promise(r => setTimeout(r, 40));
  }
  return { timeout: true };
};
const actKey = async (st, key) => {
  const m = /([\d.]+)/.exec(key), fam = key.split(':')[0];
  const act = fam === 'bet' || fam === 'raise' ? 'raise' : fam, to = act === 'raise' ? (/allin/.test(key) || !m ? null : Math.round(+m[1] * st.bb)) : null;
  await p.evaluate(({ act, to }) => window.__poker.act(act, to == null ? undefined : to), { act, to });
};
// the grade chip of THIS decision: the status must change from what it showed before he acted (else a stale chip is read)
const statusNow = () => p.evaluate(() => document.getElementById('status')?.innerHTML || '');
const chipNow = (prev) => p.evaluate(async (prev) => { const t = performance.now(); while (performance.now() - t < 2500) { const s = document.getElementById('status'); const g = s && s.classList.contains('why-tap') && s.innerHTML !== prev && s.querySelector('.grade'); if (g) return g.className.replace('grade', '').trim() || 'n'; await new Promise(r => setTimeout(r, 30)); } return null; }, prev);
// a table status shot that is only kept when the chip is still on screen (the fast table moves on)
async function shootStatus(slug, how) {
  await shoot(slug, how, { settleMs: 30 });
  const r = atlas[atlas.length - 1];
  if (r && r.slug === slug && r.ok && !(await exists('#status .grade'))) { for (const f of r.files) fs.rmSync(path.join(OUT, f), { force: true }); atlas.pop(); seen.delete(slug); log('status moved on; retry', slug); }
}
const coachToggle = () => domClick('#heroBox');
let hands = 0, decisions = 0, pre = 0, post = 0, rigged = false, lastHand = null;
const playT0 = Date.now(), PLAY_MS = 16 * 60000;
log('playing', HANDS, 'ClubWPT hands');
await p.click('#modeCash').catch(() => domClick('#modeCash'));
while (hands < HANDS && Date.now() - playT0 < PLAY_MS) {
  const st = await p.evaluate(STATE, 40000);
  if (st.timeout) { log('state timeout; poking'); await closePanel(p); await domClick('#actions button[data-a="next"]'); hands++; continue; }
  if (st.menu) { await p.click('#modeCash').catch(() => domClick('#modeCash')); await sleep(300); continue; }
  if (st.panel) {
    if (/Read the table/.test(st.title)) {
      if (!seen.has('read-table-question')) {
        await step('read-table', async () => {
          await shoot('read-table-question', 'between hands at ClubWPT (settings.readOrbits=1, every orbit)');
          await domClick(`${topSel} [data-read-seat]`);
          await p.evaluate((t) => { const c = document.querySelector(t + ' [data-read-conf]'); if (c) { c.value = 70; c.dispatchEvent(new Event('input', { bubbles: true })); } }, topSel);
          await sleep(150); await domClick(`${topSel} [data-read-submit]`);
          if (await waitSel(`${topSel} [data-read-reveal], ${topSel} [data-read-done]`, 3000)) await shoot('read-table-reveal', 'Read the table > pick a seat + confidence > submit');
          else miss('read-table-reveal', 'no reveal after submit');
          await domClick(`${topSel} [data-read-done]`);
        });
      } else await domClick(`${topSel} [data-read-skip]`);
      await sleep(200); if (await panelOn()) await closePanel(p);
      continue;
    }
    if (/Leak closed/.test(st.title)) await shoot('leak-closed', 'end of a hand, a leak just closed');
    await closePanel(p); continue;
  }
  if (st.over) { rigged = false; await domClick('#actions button[data-a="next"]'); await sleep(120); continue; }
  decisions++;
  if (st.hand !== lastHand) { lastHand = st.hand; hands++; rigged = false; if (hands % 5 === 0) log('hands', hands, 'decisions', decisions); }
  if (st.street === 'preflop') {
    pre++;
    // coach before acting (preflop): coach line + Why?/coach panel
    if (!seen.has('coach-panel-preflop') && st.csReady && hands >= 1) await step('coach-pre', async () => {
      await coachToggle(); await sleep(500);
      if (await has('#status .why-btn')) {
        await shoot('table-coach-line-preflop', 'table, his turn preflop, coach switched on (tap his cards)');
        await domClick('#status .why-btn'); if (await waitFor(panelOn, 3000)) await shoot('coach-panel-preflop', 'table, preflop, coach on > Why?'); await closePanel(p);
      }
      await coachToggle(); await sleep(200);
    });
    // seat profile + their likely hands
    if (!seen.has('seat-profile') && hands >= 3) await step('seat', async () => {
      const i = await p.evaluate(() => { const g = window.__poker.game(); const i = g.players.findIndex(x => !x.isHero && !x.folded && !x.out); return i; });
      if (i < 0) return;
      await p.evaluate((i) => { const e = document.getElementById('seat-' + i) || document.querySelectorAll('#seats .seat')[i]; e && e.click(); }, i);
      if (!(await waitFor(panelOn, 2000))) return;
      await shoot('seat-profile', 'table, his turn, tap an opponent seat');
      if (await domClick(`${topSel} [data-peek]`)) { await sleep(400); await shoot('seat-range', 'seat profile > Their likely hands (coach)'); }
      await closePanel(p);
    });
    // rig a few cheap pots so he sees flops with strong and weak hands
    if (!rigged && hands % 3 === 1 && st.toCall <= st.bb * 3) {
      const R = [[['7h', '7d'], ['7s', 'Kc', '2d']], [['Qh', '8c'], ['Kd', '6s', '7s']], [['Ah', 'Kd'], ['Ac', '9s', '4h']], [['5c', '4c'], ['Kh', 'Qd', '9s']]][(hands / 3 | 0) % 4];
      await p.evaluate(({ hero, flop }) => {
        const g = window.__poker.game(), hi = g.players.findIndex(x => x.isHero), W = new Set([...hero, ...flop]);
        let rest = g.deck.filter(c => !W.has(c)).concat(g.players[hi].cards.filter(c => !W.has(c)));
        g.players.forEach((pl, i) => { if (i !== hi) pl.cards = pl.cards.map(c => (W.has(c) ? rest.shift() : c)); });
        g.players[hi].cards = hero.slice(); const burn = rest.pop(); g.deck = rest.concat([flop[2], flop[1], flop[0], burn]);
        window.__poker.render && window.__poker.render();
      }, { hero: R[0].map(card), flop: R[1].map(card) });
      rigged = true;
    }
    // policy: mostly see flops; some folds of anything and some raises (mistakes on purpose)
    const r = (pre * 37 % 100) / 100;
    const prevS = await statusNow();
    if (rigged) await p.evaluate((a) => window.__poker.act(a), st.toCall > 0 ? 'call' : 'check');
    else if (r < 0.18 && st.toCall > 0) await p.evaluate(() => window.__poker.act('fold'));
    else if (r > 0.85 && st.canRaise) await p.evaluate(({ to }) => window.__poker.act('raise', to), { to: Math.min(st.maxTo, Math.max(st.minTo, Math.round(st.cur * 3))) });
    else await p.evaluate((a) => window.__poker.act(a), st.toCall > 0 ? (st.toCall <= st.bb * 4 || r < 0.5 ? 'call' : 'fold') : 'check');
    await sleep(80);
    if (!seen.has('table-status-preflop')) { if (await chipNow(prevS)) await shootStatus('table-status-preflop', 'table, after acting preflop: status line + grade chip'); }
    continue;
  }
  // postflop
  post++;
  if (!seen.has('coach-panel-postflop') && st.brState === 'ready') await step('coach-post', async () => {
    await coachToggle(); await sleep(600);
    if (await has('#status .why-btn')) {
      await shoot('table-coach-line-postflop', 'table, his turn postflop, coach switched on (tap his cards)');
      await domClick('#status .why-btn');
      if (await waitFor(panelOn, 3000)) { await waitFor(async () => !(await exists(`${topSel} .solver-wait`)), 9000); await shoot('coach-panel-postflop', 'table, postflop, coach on > Why?'); }
      await closePanel(p);
    }
    await coachToggle(); await sleep(200);
  });
  else if (!seen.has('analysis-range') && st.brState === 'ready' && seen.has('coach-panel-postflop')) await step('analysis-live', async () => {
    await domClick('#analysisBtn'); if (!(await waitFor(panelOn, 3000))) return;
    for (const t of ['range', 'opps', 'board', 'odds']) {
      await domClick(`${topSel} [data-tab="${t}"]`);
      await waitFor(async () => !(await exists(`${topSel} .an-wait`)), 8000);
      await shoot(`analysis-${t}`, `table, his turn postflop > Analysis (bottom bar) > ${t} tab`);
    }
    await closePanel(p);
  });
  let key = null;
  if (st.br && st.br.options.length) {
    const fam0 = (k) => { const f = k.split(':')[0]; return f === 'bet' || f === 'raise' ? 'r' : f === 'call' || f === 'check' ? 'c' : f; };
    const sorted = st.br.options.slice().sort((a, b) => a.bb - b.bb), worst = sorted[0].key;
    const other = st.br.options.filter(o => fam0(o.key) !== fam0(st.br.pick)).sort((a, b) => b.bb - a.bb)[0];
    const needR = !seen.has('why-right'), needW = !seen.has('why-wrong');
    const mode = needW && (!needR || post % 2 === 0) ? 'worst' : needR ? 'pick' : ['pick', 'worst', 'other', 'pick', 'pick'][post % 5];
    key = mode === 'pick' ? st.br.pick : mode === 'worst' ? worst : (other ? other.key : st.br.pick);
    if (key === 'fold' && st.toCall === 0) key = 'check';
  }
  const prevS = await statusNow();
  if (key) await actKey(st, key);
  else await p.evaluate((a) => window.__poker.act(a), st.toCall > 0 ? (post % 3 ? 'call' : 'fold') : 'check');
  await sleep(60);
  if (!seen.has('why-right') || !seen.has('why-wrong') || !seen.has('table-status-postflop')) {
    const cls = await chipNow(prevS);
    if (cls) {
      const tk = cls.split(/\s+/), out = tk.includes('g') ? 'right' : tk.includes('r') ? 'wrong' : null;
      if (!seen.has('table-status-postflop')) await shootStatus('table-status-postflop', 'table, after acting postflop: status line + grade chip');
      if (out && !seen.has('why-' + out)) {
        await domClick('#status.why-tap .grade');
        if (await waitFor(panelOn, 2000)) { if (!FOLDS_SHUT) await p.evaluate(() => document.querySelectorAll('#panelBody details').forEach(d => { d.open = true; })); await shoot('why-' + out, `table, after acting postflop (${out === 'right' ? 'the pick' : 'the worst option'}) > tap the grade chip`); }
        await closePanel(p);
      }
    }
  }
}
log('played', hands, 'hands,', decisions, 'decisions');
for (const s of ['table-coach-line-preflop', 'coach-panel-preflop', 'table-coach-line-postflop', 'coach-panel-postflop', 'seat-profile', 'seat-range', 'table-status-preflop', 'table-status-postflop', 'why-right', 'why-wrong', 'read-table-question', 'read-table-reveal', 'analysis-range', 'analysis-opps', 'analysis-board', 'analysis-odds'])
  miss(s, `not reached in ${hands} hands`, 'ClubWPT table');
miss('leak-closed', `no leak closed in ${hands} hands (needs 2x20 live chances, 80% bar and a 15-point gain; a fresh run cannot get there)`, 'end of a hand');

// ================= phase 3: ClubWPT menu screens =================
await goMenu();
await step('home', () => shoot('home-club', `ClubWPT home after ${hands} hands`));
await step('leaks', async () => { const how = await press('#menuLeaks'); if (await waitFor(panelOn, 3000)) await shoot('leaks', `Home > leak card (${how})`); else miss('leaks', 'leak panel did not open'); await closePanel(p); });
await step('hands', async () => {
  await press('#menuHands'); if (!(await waitFor(panelOn, 3000))) return miss('hands-list', 'Hands did not open');
  await shoot('hands-list', 'Home > More > Hands');
  const hsel = await p.evaluate((t) => { const rows = [...document.querySelectorAll(t + ' [data-hand]')]; const m = rows.find(r => r.querySelector('[data-tag="mistake"]')) || rows[0]; if (!m) return null; m.setAttribute('data-atlas-pick', '1'); return true; }, topSel);
  if (hsel) {
    await domClick(`${topSel} [data-atlas-pick]`); await sleep(500);
    await shoot('hand-replay', 'Hands > a hand with a mistake');
    const opened = await p.evaluate((t) => { const hs = [...document.querySelectorAll(t + ' .rstep-head')]; const h = hs.find(x => x.querySelector('.grade.r')) || hs[hs.length - 1]; if (!h) return false; h.click(); h.scrollIntoView({ block: 'start' }); return true; }, topSel);
    if (opened) await shoot('hand-replay-step', 'Hands > hand > tap a graded step (opens its reason)');
    await press('#panelBack'); await sleep(300);
  } else miss('hand-replay', 'no hand rows');
  if (await exists(`${topSel} [data-orbit]:not([disabled])`)) { await domClick(`${topSel} [data-orbit]:not([disabled])`); await sleep(600); await shoot('orbit-review', 'Hands > Orbit N header (review)'); }
  else miss('orbit-review', 'no closed orbit in the hand list');
  await closePanel(p);
});
await step('analysis', async () => {
  await press('#menuAnalysis'); if (!(await waitFor(panelOn, 3000))) return miss('analysis-history', 'Analysis did not open');
  for (const t of ['history', 'leaks', 'stats', 'tools']) {
    await domClick(`${topSel} [data-tab="${t}"]`); await waitFor(async () => !(await exists(`${topSel} .an-wait`)), 8000);
    await shoot(`analysis-${t}`, `Home > More > Analysis > ${t} tab`);
    if (t === 'history' && await exists(`${topSel} [data-hand]`)) {
      await domClick(`${topSel} [data-hand]`); await sleep(500);
      await shoot('analysis-history-hand', 'Analysis > History > tap a hand (replay)');
      await press('#panelBack'); await sleep(300);
    }
  }
  for (const t of ['range', 'opps', 'board', 'odds']) if (!seen.has('analysis-' + t)) { await domClick(`${topSel} [data-tab="${t}"]`); await waitFor(async () => !(await exists(`${topSel} .an-wait`)), 5000); await shoot(`analysis-${t}`, `Home > Analysis > ${t} tab (no live hand: greyed)`); }
  await closePanel(p);
});
for (const [id, slug, how] of [['#menuReview', 'review', 'Home > More > Review'], ['#menuReport', 'report', 'Home > More > Report'], ['#menuLibrary', 'library', 'Home > More > Library']])
  await step(slug, async () => { await press(id); if (await waitFor(panelOn, 6000)) { await sleep(600); await shoot(slug, how); } else miss(slug, 'panel did not open'); await closePanel(p); });
await step('lab', async () => {
  await press('#menuLab'); if (!(await waitFor(panelOn, 3000))) return miss('lab', 'Lab did not open');
  await shoot('lab', 'Home > More > Lab');
  await domClick('#labSolve');
  if (await waitFor(() => p.evaluate(() => (document.getElementById('labOut')?.innerText || '').length > 40), 20000)) { await p.evaluate(() => document.getElementById('labOut').scrollIntoView({ block: 'start' })); await shoot('lab-solved', 'Lab > Solve (custom river solve)'); }
  else miss('lab-solved', 'Lab solve gave no output in 20 s');
  await closePanel(p);
});
await step('progress', async () => { await press('#menuProgress'); if (await waitFor(panelOn, 4000)) { await sleep(500); await shoot('progress', 'Home > More > Progress'); } else miss('progress', 'no panel'); await closePanel(p); });

// ClubWPT ladder: list, a postflop rung (idea/rule/example), drills, end, checkpoint
await step('ladder-club', async () => {
  await goMenu(); await press('#modeLadder');
  if (!(await waitSel(`${topSel} [data-rung-id]`, 6000))) return miss('ladder-club-list', 'ladder list did not open');
  await shoot('ladder-club-list', 'Home > Ladder tile (ClubWPT)');
  const rid = await p.evaluate((t) => { const b = [...document.querySelectorAll(t + ' [data-post-rungs] [data-rung-id]')].find(x => !x.disabled && x.dataset.locked !== '1' && !/stop/i.test(x.dataset.rungId)); return b ? b.dataset.rungId : null; }, topSel);
  if (!rid) return miss('ladder-club-rung', 'no open postflop rung');
  await domClick(`${topSel} [data-rung-id="${rid}"]`); await sleep(500);
  await shoot('ladder-club-rung', `Ladder > rung ${rid} (idea, rule, worked example)`);
  if (!(await domClick(`${topSel} [data-club-start]`))) return miss('ladder-club-drill-item', 'no Start the drills button');
  await runItems('ladder-club-drill', `Ladder > ${rid} > Start the drills`, { max: 12, needEnd: true, endSlug: 'ladder-club-drills-done' });
  if (await domClick(`${topSel} [data-club-back]`)) await sleep(400);
  if (await exists(`${topSel} [data-club-cp]:not([disabled])`)) {
    await domClick(`${topSel} [data-club-cp]`);
    await runItems('ladder-club-checkpoint', `Ladder > ${rid} > Take the checkpoint`, { max: 12, needEnd: true, endSlug: 'ladder-club-checkpoint-result' });
  } else miss('ladder-club-checkpoint-item', 'checkpoint button still locked after a drill set');
  // a preflop lesson rung (club-lessons-ui: idea, rule, worked example, drills)
  await goMenu(); await press('#modeLadder'); await waitSel(`${topSel} [data-rung-id]`, 6000);
  const lid = await p.evaluate((t) => { const b = [...document.querySelectorAll(t + ' [data-rung-id]')].find(x => !x.closest('[data-post-rungs]') && !x.disabled); return b ? b.dataset.rungId : null; }, topSel);
  if (!lid) return miss('lesson-idea', 'no preflop lesson rung');
  await domClick(`${topSel} [data-rung-id="${lid}"]`); await sleep(500);
  await shoot('lesson-idea', `Ladder > Before the flop > ${lid} (idea, rule, worked example)`);
  if (await domClick(`${topSel} [data-club-start]`)) await runItems('lesson', `Ladder > ${lid} > Start the drills`, { max: 14, needEnd: true, endSlug: 'lesson-done' });
  await goMenu();
});
await step('club-drills', async () => {
  await goMenu(); await press('#modeDrills');
  if (!(await waitSel(ANSWER, 8000))) return miss('club-drills-item', 'ClubWPT Drills gave no item');
  await runItems('club-drills', 'Home > Drills (ClubWPT postflop drills)', { max: 14, needEnd: false });
  // stop: the session end screen (leave via Stop)
  if (await domClick(`${topSel} [data-club-exit]`)) { await sleep(600); if (await panelOn()) await shoot('club-drills-stopped', 'Drills > Stop (session summary)'); }
  await goMenu();
});
await step('today-club', async () => {
  await goMenu(); const how = await press('#modeToday');
  if (!(await waitFor(panelOn, 6000))) return miss('today-club-card', 'Today did not open');
  await shoot('today-club-card', `Home > Today (ClubWPT, ${how})`);
  if (await domClick(`${topSel} [data-today-start]`)) await runItems('today-club', 'Today > Start the warm-up', { max: 40, needEnd: true, endSlug: 'today-club-done' });
  await goMenu();
});
await step('club-warmup', async () => {
  await goMenu(); const how = await press('#modeClubWarmup');
  if (!(await waitSel(ANSWER, 8000))) return miss('club-warmup-item', 'ClubWPT warm-up gave no item');
  await runItems('club-warmup', `Home > ClubWPT warm-up tile (${how})`, { max: 6 });
  await goMenu();
});
await step('warm', async () => {
  await goMenu(); await press('#modeWarm');
  if (!(await waitSel(`${topSel} [data-wu-start]`, 4000))) return miss('warmup-sheet', 'Warm up sheet did not open');
  await shoot('warmup-sheet', 'Home > Warm up');
  await domClick(`${topSel} [data-wu-min]`); await sleep(200); await domClick(`${topSel} [data-wu-start]`);
  await runItems('warmup', 'Warm up > Start (ClubWPT, shortest)', { max: 20, needEnd: true, endSlug: 'warmup-end' });
  await goMenu();
});
await step('checkup', async () => {
  await goMenu();
  if (!(await exists('#clubHome [data-checkup-go]'))) return miss('checkup-item', 'no weekly check-up tile on home (rating still provisional or week done)');
  await press('#clubHome [data-checkup-go]');
  await waitSel(ANSWER, 8000);
  await runItems('checkup', 'Home > Weekly check-up', { max: 24, needEnd: true, endSlug: 'checkup-result' });
  await goMenu();
});
await step('progress-after', async () => { await goMenu(); await press('#menuProgress'); if (await waitFor(panelOn, 4000)) { await sleep(500); await shoot('progress-after-drills', 'Home > Progress, after placement, drills and check-up'); } await closePanel(p); });

// ================= phase 4: 6-max (normal cash game) =================
await goMenu();
const s6 = await selectTable(p, '6max'); log('table', JSON.stringify(s6));
await goMenu();
await step('home-6max', () => shoot('home-6max', 'Settings > Game: normal 6-max > home'));
await step('ladder-6max', async () => {
  await goMenu(); await press('#modeLadder');
  if (!(await waitSel(`${topSel} [data-rung-id]`, 6000))) return miss('ladder-6max-list', '6-max ladder did not open');
  await shoot('ladder-6max-list', 'Home > Ladder (6-max)');
  await p.evaluate((t) => { const b = [...document.querySelectorAll(t + ' [data-rung-id]')].find(x => !x.disabled); b && b.click(); }, topSel);
  await sleep(800);
  await shoot('ladder-6max-idea', 'Ladder > first open rung (the idea)');
  if (await domClick(`${topSel} [data-rung-next="example"]`)) { await sleep(600); await shoot('ladder-6max-example', 'Ladder > rung > worked example'); }
  else miss('ladder-6max-example', 'no example button');
  if (await domClick(`${topSel} [data-rung-next="drill"]`)) { await sleep(600); await runItems('ladder-6max-drill', 'Ladder > rung > drills', { max: 10 }); }
  else miss('ladder-6max-drill-item', 'no drills button');
  await goMenu();
});
await step('quiz', async () => {
  await goMenu(); await press('#modeQuiz');
  if (!(await waitSel(ANSWER, 6000))) return miss('quiz-item', 'Quiz gave no item');
  await runItems('quiz', 'Home > Quiz', { max: 10 });
  await goMenu();
});
await step('concepts', async () => {
  await goMenu(); await press('#modeConcepts');
  if (!(await waitFor(panelOn, 4000))) return miss('concepts-home', 'Concepts did not open');
  await shoot('concepts-home', 'Home > Concepts');
  if (await domClick(`${topSel} [data-anchor]`)) { await sleep(400); await domClick(`${topSel} .cc-showall`); await shoot('concepts-anchor', 'Concepts > One bet, four numbers > Show all'); await press('#panelBack'); await sleep(300); }
  else miss('concepts-anchor', 'no anchor button');
  if (await domClick(`${topSel} button.cc-row[data-cid]`)) { await sleep(400); await domClick(`${topSel} .reveal`); await shoot('concepts-card', 'Concepts > tap an idea (its page)'); await press('#panelBack'); await sleep(300); }
  else miss('concepts-card', 'no idea row');
  if (await domClick(`${topSel} [data-start]`)) {
    await sleep(400);
    if (await exists(`${topSel} [data-ask-me]`)) await shoot('concepts-new-idea', 'Concepts > Learn the first ideas (New idea)');
    await runItems('concepts-q', 'Concepts > session (question cards)', { max: 30, needEnd: true, endSlug: 'concepts-session-done', pass: ['[data-ask-me]'] });
  } else miss('concepts-new-idea', 'no start button');
  await goMenu();
});
await step('today-6max', async () => {
  await goMenu(); await press('#modeToday');
  if (!(await waitFor(panelOn, 6000))) return miss('today-6max', '6-max Today did not open');
  await sleep(500); await shoot('today-6max', 'Home > Today (6-max plan)');
  await goMenu();
});
await step('leaks-6max', async () => { await goMenu(); const how = await press('#menuLeaks'); if (await waitFor(panelOn, 3000)) await shoot('leaks-6max', `6-max home > leak card (${how}); no 6-max hands played`); await closePanel(p); });

// Drills last: postflop-drills.js installs a document-level capture listener on every .drill-next once 6-max Drills have
// opened, which hijacks Concepts/Quiz "next" buttons into Drills (seen in the first atlas run); keep the other screens clean
await step('drills-6max', async () => {
  await goMenu(); await press('#modeDrills');
  if (!(await waitSel(ANSWER, 10000))) return miss('drills-6max-pre-item', '6-max Drills gave no item');
  await runItems('drills-6max', 'Home > Drills (6-max)', { max: 24, kinds: ['pre', 'post'], kindOf: () => p.evaluate((t) => document.querySelector(t + ' [data-judgment="drill-postflop"]') ? 'post' : 'pre', topSel) });
  await goMenu();
});

// ---------- optional: save the whole store (a returning player's state, used as a frozen fixture by gauge v13-face) ----------
if (arg('--dump-store', null)) { const st = await p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; }); fs.writeFileSync(path.resolve(root, arg('--dump-store')), JSON.stringify(st)); console.log('store saved:', arg('--dump-store'), Object.keys(st).length, 'keys'); }

// ---------- write ----------
const ok = atlas.filter(a => a.ok), bad = atlas.filter(a => !a.ok);
const meta = { look: LOOK, size: '390x844@1', seed: SEED, hands, decisions, seconds: Math.round((Date.now() - T0) / 1000), pageErrors: [...new Set(p.errs)].slice(0, 20), captured: ok.length, unreachable: bad.length };
fs.writeFileSync(path.join(OUT, 'atlas.json'), JSON.stringify({ meta, screens: atlas }, null, 1));
console.log(`\nreading-atlas (${LOOK}): ${ok.length} screens captured, ${ok.reduce((s, a) => s + a.files.length, 0)} PNGs, ${bad.length} unreachable, ${hands} hands, ${meta.seconds}s, page errors ${meta.pageErrors.length}`);
for (const a of ok) console.log(`  ${String(a.id).padStart(2, '0')} ${a.slug.padEnd(34)} ${String(a.textChars).padStart(5)} chars  ${a.files.length} shot${a.files.length > 1 ? 's' : ' '}  ${a.title}`);
if (bad.length) { console.log('UNREACHABLE:'); for (const a of bad) console.log(`  ${a.slug}: ${a.error}`); }
console.log('out:', OUT);
await env.close();
process.exit(0);

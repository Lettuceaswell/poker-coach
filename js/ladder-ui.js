// Ladder screens (run 6): home place, the rung list, and one rung = idea -> worked example -> drills -> checkpoint.
// Logic and the store live in ladder.js (pure). Spots come from data already shipped: the solved 6-max preflop
// strategy (drills.js scenarios/walk) and data/postflop-drills.json. Nothing is solved at runtime.
// Learning design: mastery gate (Bloom 1968), worked example then fading support (Renkl & Atkinson 2003; Kalyuga et al. 2003:
// full method for the first two drills, one line for the next two, none after), retrieval practice with an unassisted
// checkpoint (Roediger & Karpicke 2006). Rewards stay quiet: the checkpoint result is a plain pass or fail line, no
// [data-earned] element (a passed rung is shown as done in the list).
import * as L from './ladder.js';
import * as LS from './leakstate.js';
import { strategyAt, reachAt, className } from './coach.js';
import { POSITIONS, STACK } from './preflop-tree.js';
import { scenarios, walk } from './drills.js';
import { hintBoxHTML, revealMethodHTML, wireHint, preflopParts, preflopExplain, postflopParts, postflopExplain, postflopCardHTML, preflopCardHTML, optName, landReveal } from './drill-coach.js';
import { leakPlan, leakLabel, diffWeight, pickWeighted } from './skill.js';
import { treeFor } from './coach.js';

const R = '23456789TJQKA', SG = ['♠', '♥', '♦', '♣'], SGC = { s: '♠', h: '♥', d: '♦', c: '♣' }, SI = { s: 0, h: 1, d: 2, c: 3 };
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const bb = (x) => `${x >= 0 ? '' : '-'}${Math.abs(x).toFixed(1)} BB`;
const pcard = (c) => `<div class="card s-${SI[c[1]]}"><span class="rk">${c[0] === 'T' ? '10' : c[0]}</span><span class="st">${SGC[c[1]]}</span></div>`;
const N6 = 6;

let DATA = null, SPOTS = null, loading = null;
function loadData() {
  if (loading) return loading;
  loading = (async () => {
    try { DATA = await (await fetch(new URL('../data/ladder.json', import.meta.url))).json(); } catch { DATA = null; }
    try { SPOTS = (await (await fetch(new URL('../data/postflop-drills.json', import.meta.url))).json()).spots; } catch { SPOTS = []; }
  })();
  return loading;
}

// money state at the hero's decision (same arithmetic as drills.js)
function priceAt(node, hero) {
  const tree = treeFor(N6), names = POSITIONS[N6];
  const bets = names.map(x => x === 'SB' ? 0.5 : x === 'BB' ? 1 : 0);
  for (const st of node.path) { const a = tree.nodes[st.id].acts[st.ai]; if (a.t === 'r') bets[st.p] = a.to; else if (a.t === 'c') bets[st.p] = Math.max(...bets); }
  const cur = Math.max(...bets);
  return { pot: bets.reduce((x, y) => x + y, 0), toCall: cur - bets[hero] };
}
function cardsFor(cls) {
  const x = Math.floor(cls / 13), y = cls % 13, s1 = Math.floor(Math.random() * 4);
  const s2 = (s1 + 1 + Math.floor(Math.random() * 3)) % 4;
  if (x === y) return [[x, s1], [x, s2]];
  if (x > y) return [[x, s1], [y, s1]];
  return [[y, s1], [x, s2]];
}
const rc = ([r, s]) => `<div class="card s-${s}"><span class="rk">${r === 8 ? '10' : R[r]}</span><span class="st">${SG[s]}</span></div>`;
const combos = (c) => c % 14 === 0 ? 6 : Math.floor(c / 13) > c % 13 ? 4 : 12;

export function installLadder(ctx) {
  const { H } = ctx;
  loadData().then(() => refreshHome());
  const topLeakKey = () => { for (const l of H.topLeaks(60)) { if (LS.isClosed(LS.whereOf(l.key))) continue; if (L.rungOfLeak(l.key)) return l.key; } return ''; };
  const state = () => L.ladderState(DATA, topLeakKey());

  // ---------- home ----------
  function refreshHome() {
    const el = document.getElementById('modeLadder'); if (!el) return;
    if (ctx.homeOverride && ctx.homeOverride()) return; // R1 B-029: the ClubWPT table paints its own ladder on this tile
    const st = state();
    el.dataset.rung = st.place; el.dataset.rungs = st.n;
    el.querySelector('.mode-title').textContent = L.placeText(st);
    el.querySelector('.mode-sub').textContent = st.complete ? 'Every rung passed' : `${st.doneN} done · checkpoint: ${L.CP_PASS} of ${L.CP_N}`;
  }

  // ---------- list ----------
  const rankOf = (id) => (DATA && DATA.rungs || []).find(r => r.id === id);
  function listHTML() {
    const st = state();
    const rows = st.rows.map(r => {
      const rk = rankOf(r.id), best = L.load().best[r.id];
      const sub = r.state === 'done' ? `Passed${best ? ` · best ${best} of ${L.CP_N}` : ''}`
        : r.state === 'current' ? (r.leak ? 'Your top leak is here' : 'Next up') : 'Locked until the rung above is passed';
      const cost = rk ? `A typical mistake here costs about ${rk.kind === 'pre' ? rk.cost.toFixed(2) : rk.cost.toFixed(1)} BB.` : '';
      return `<button class="rung" data-rung-id="${r.id}" data-rung-state="${r.state}" ${r.state === 'locked' ? 'disabled' : ''}>
        <span class="rung-n">${r.index}</span><span class="rung-body"><span class="rung-name">${esc(r.name)}</span>
        <span class="rung-sub small dim">${esc(sub)}${r.state === 'current' && cost ? ' · ' + esc(cost) : ''}</span></span></button>`;
    }).join('');
    return `<div class="ladder" data-ladder-list="1"><p class="ladder-place" id="ladderPlace">${esc(L.placeText(st))}</p>
      <p class="small dim">Each rung: one idea, a real solved example, drills, then a checkpoint of ${L.CP_N} unassisted items. Pass ${L.CP_PASS} to climb. Your costliest leak goes first.</p>
      <div class="rung-list">${rows}</div></div>`;
  }
  async function open() { await loadData(); showList(); }
  const showList = () => { ctx.openPanel('Ladder', listHTML()); const v = ctx.panelView(); v.addEventListener('click', (e) => { const b = e.target.closest('[data-rung-id]'); if (b && !b.disabled) openRung(b.dataset.rungId); }); refreshHome(); };

  // ---------- rung ----------
  let S = null; // { rung, i: drills answered this visit, cp: {k, res[]}, last }
  const head = (r, part) => `<div class="rung-head"><button class="btn ghost rung-back" type="button" data-rung-list="1">All rungs</button>
    <p class="small dim">Rung ${state().rows.find(x => x.id === r.id)?.index} of ${state().n} · ${['idea', 'example', 'drill', 'checkpoint'].indexOf(part) + 1} of 4: ${{ idea: 'The idea', example: 'Worked example', drill: 'Drills', checkpoint: 'Checkpoint' }[part]}</p></div>`;
  function wireCommon(v) {
    v.querySelector('[data-rung-list]')?.addEventListener('click', showList);
  }
  async function openRung(id) {
    const r = L.RUNG[id]; S = { rung: r, i: 0, cp: null, last: null };
    if (r.kind === 'pre') await ensurePre();
    showIdea();
  }
  async function ensurePre() {
    if (!ctx.strategies[N6] || ctx.strategies[N6] === 'loading') {
      if (!ctx.strategies[N6]) ctx.loadStrategy(N6);
      for (let i = 0; i < 60 && (!ctx.strategies[N6] || ctx.strategies[N6] === 'loading'); i++) await new Promise(r => setTimeout(r, 100));
    }
  }
  const strat = () => { const s = ctx.strategies[N6]; return s && s.strat ? s.strat : null; };

  function showIdea() {
    const r = S.rung, rk = rankOf(r.id), st = state(), row = st.rows.find(x => x.id === r.id);
    ctx.openPanel('Ladder', `<div class="rung-screen" data-rung-part="idea">${head(r, 'idea')}
      <h3 class="rung-title">${esc(r.name)}</h3>
      <p class="rung-idea">${esc(r.idea)}</p>
      ${row && row.leak ? '<p class="small">This is your top leak, so it comes first.</p>' : ''}
      ${rk ? `<p class="small dim">Why this rung is here: a typical wrong play costs about ${rk.kind === 'pre' ? rk.cost.toFixed(2) : rk.cost.toFixed(1)} BB (from the solver's own numbers).</p>` : ''}
      <div class="rung-bar"><button class="btn primary wide" type="button" data-rung-next="example">Show a real example</button></div></div>`, '', { replace: true });
    const v = ctx.panelView(); wireCommon(v);
    v.querySelector('[data-rung-next]').addEventListener('click', showExample);
  }

  // worked example: a real solved spot, read-only
  function exampleHTML() {
    const r = S.rung;
    if (r.kind === 'pre') {
      const sc = scenarios(N6).filter(r.pre)[0], node = walk(N6, sc), st = strat();
      if (!node || !st) return { html: '<p class="dim">The solution is not loaded yet.</p>', key: '' };
      const reach = reachAt(st, N6, node.path, sc.hero);
      let best = -1, bs = -1;
      for (let c = 0; c < 169; c++) { if (reach[c] < 0.3) continue; const p = strategyAt(st, node, c); const m = Math.max(...p), sc2 = (1 - m) * combos(c); if (sc2 > bs) { bs = sc2; best = c; } }
      if (best < 0) best = 0;
      const p = strategyAt(st, node, best), px = priceAt(node, sc.hero);
      const rw = sc.type === 'first' ? 'Raise' : sc.type === 'open' ? '3-bet' : '4-bet';
      const labels = node.acts.map(a => a.t === 'f' ? 'Fold' : a.t === 'c' ? 'Call' : a.to >= STACK ? 'All-in' : `${rw} ${a.to}`);
      const mix = labels.map((l, k) => `${l} ${Math.round(p[k] * 100)}%`).filter((_, k) => p[k] >= 0.01).join(' · ');
      return { html: `<p class="drill-spot">${esc(sc.label)} · pot ${Math.round(px.pot * 10) / 10} BB · ${Math.round(px.toCall * 10) / 10} to call</p>
        <p>With <b>${className(best)}</b> the solver plays: <b>${esc(mix)}</b>.</p>
        <p class="small dim">${p.filter(x => x >= 0.05 && x <= 0.95).length ? 'This hand sits at the edge of the range, so the solver mixes: two plays are both fine and it does not matter which you pick here.' : 'The solver uses one play with this hand every time.'} The grid shows the whole range for this spot; your hand is marked.</p>
        ${ctx.gridHTML({ mixes: ctx.nodeMixes(st, node), mark: best, reach })}`, key: sc.label };
    }
    const pool = (SPOTS || []).filter(r.post);
    const cand = pool.filter(s => { const m = Math.max(...s.mix); return m >= 0.55 && m <= 0.9; });
    const s = (cand.length ? cand : pool)[0];
    if (!s) return { html: '<p class="dim">No solved spot available.</p>', key: '' };
    const best = s.mix.indexOf(Math.max(...s.mix)), evBest = Math.max(...s.ev);
    const where = s.hero === 'OOP' ? 'You act first' : s.facing ? `IP, facing a ${s.facing} BB bet` : 'IP, checked to you';
    return { html: `<p class="drill-spot">${{ flop: 'Flop', turn: 'Turn', river: 'River' }[s.street]} · ${where} · pot ${s.pot} BB · stack ${s.stack} BB</p>
      <div class="drill-board">${s.board.map(pcard).join('')}</div><div class="drill-cards">${s.hand.map(pcard).join('')}</div>
      <table class="pf-ev"><thead><tr><th>Play</th><th>Mix</th><th>Value</th><th>vs best</th></tr></thead>${s.opts.map((o, k) => `<tr class="${k === best ? 'g' : ''}"><td>${esc(o)}</td><td>${Math.round(s.mix[k] * 100)}%</td><td>${bb(s.ev[k])}</td><td>${k === best ? 'best' : bb(s.ev[k] - evBest)}</td></tr>`).join('')}</table>
      <p class="small dim">The solver's mix and each play's value in BB, measured from folding now. ${esc(String(s.prov || '').replace(/\s*\(data\/[^)]*\)/g, ''))}</p>`, key: String(s.id) };
  }
  function showExample() {
    const r = S.rung, ex = exampleHTML();
    ctx.openPanel('Ladder', `<div class="rung-screen" data-rung-part="example">${head(r, 'example')}<h3 class="rung-title">A real solved spot</h3>${ex.html}
      <div class="rung-bar"><button class="btn primary wide" type="button" data-rung-next="drill">Start the drills</button></div></div>`, '', { replace: true });
    const v = ctx.panelView(); wireCommon(v);
    v.querySelector('[data-rung-next]').addEventListener('click', () => { S.i = 0; nextItem('drill'); });
  }

  // ---------- items ----------
  const levelFor = (i) => i < 2 ? 'full' : i < 4 ? 'mid' : 'min'; // support fades with each drill on the rung
  const leakAim = () => {
    const key = topLeakKey();
    if (key && L.rungOfLeak(key) === S.rung.id) { const l = leakPlan(H).top.find(x => x.key === key); return { key, text: l ? leakLabel(l) : 'Your top leak' }; }
    return { key: '', text: `Rung practice: ${S.rung.name}`, why: `Practice for the ${S.rung.name} checkpoint, not your top leak` };
  };

  async function nextItem(part) {
    const r = S.rung;
    const isCp = part === 'checkpoint';
    const idx = isCp ? S.cp.res.length : S.i;
    const lvl = isCp ? null : levelFor(idx);
    const target = isCp ? 0.25 : Math.min(0.3, 0.1 + 0.05 * idx);
    const aim = leakAim();
    const wrap = (inner) => `<div class="rung-screen" data-rung-part="${part}">${head(r, part)}
      <p class="small dim rung-count">${isCp ? `Checkpoint item ${idx + 1} of ${L.CP_N}. No hints; pass at ${L.CP_PASS} right.` : `Drill ${idx + 1}. ${lvl === 'full' ? 'Full help' : lvl === 'mid' ? 'Less help' : 'Minimal help'}; the help fades as you go.`}</p>${inner}</div>`;
    if (r.kind === 'pre') {
      await ensurePre();
      const st = strat();
      if (!st) { ctx.openPanel('Ladder', wrap('<p class="dim">No solution available offline yet; open a table once with signal.</p>'), '', { replace: true }); wireCommon(ctx.panelView()); return; }
      const all = scenarios(N6).filter(r.pre);
      let pool = all.filter(s => s.label !== S.last); if (!pool.length) pool = all;
      const sc = pool[Math.floor(Math.random() * pool.length)]; S.last = sc.label;
      const node = walk(N6, sc), reach = reachAt(st, N6, node.path, sc.hero);
      const w = []; for (let c = 0; c < 169; c++) { const p = reach[c] < 0.15 ? null : strategyAt(st, node, c); w.push(p ? combos(c) * diffWeight(1 - Math.max(...p), target) : 0); }
      let x = Math.random() * w.reduce((a, b) => a + b, 0), cls = 168; for (let c = 0; c < 169; c++) { x -= w[c]; if (x <= 0) { cls = c; break; } }
      const p = strategyAt(st, node, cls), px = priceAt(node, sc.hero), P = POSITIONS[N6];
      const rw = sc.type === 'first' ? 'Raise' : sc.type === 'open' ? '3-bet' : '4-bet';
      const labels = node.acts.map(a => a.t === 'f' ? 'Fold' : a.t === 'c' ? 'Call' : a.to >= STACK ? 'All-in' : `${rw} ${a.to}`);
      const raiseA = node.acts.find(a => a.t === 'r');
      const pr = { pot: px.pot, toCall: px.toCall, raiseTo: raiseA ? raiseA.to : 0, pos: P[sc.hero], type: sc.type, openerName: P[sc.opener], threeName: P[sc.three] };
      const topK = p.indexOf(Math.max(...p));
      const parts = preflopParts(pr);
      ctx.openPanel('Ladder', wrap(`<div class="drill" data-feature="trainer" data-judgment="drill-preflop" data-rung-item="${part}" data-dif="${(1 - Math.max(...p)).toFixed(3)}" data-review="0" data-leak="${esc(aim.key)}" data-why="${esc(aim.why || '')}" data-solver="best:${topK},worst:${p.indexOf(Math.min(...p))}">
        <p class="drill-spot">${esc(sc.label)} · pot ${Math.round(px.pot * 10) / 10} BB · ${Math.round(px.toCall * 10) / 10} to call</p>
        <p class="drill-leak small">${esc(aim.text)}</p>
        <div class="drill-cards">${cardsFor(cls).map(rc).join('')}</div>
        ${isCp ? '' : hintBoxHTML(parts, lvl, H)}
        <div class="drill-acts">${node.acts.map((a, i) => `<button class="btn" data-i="${i}">${labels[i]}</button>`).join('')}</div>
        <div class="drill-out"></div></div>`), '', { replace: true });
      const v = ctx.panelView(); wireCommon(v); wireHint(v); if (part === 'drill') gate(v);
      const acts = v.querySelector('.drill-acts');
      acts.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return;
        acts.dataset.done = '1';
        const i = +b.dataset.i, t = node.acts[i].t, byT = {}; node.acts.forEach((a, k) => { byT[a.t] = (byT[a.t] || 0) + p[k]; });
        const f = byT[t], topT = Object.keys(byT).reduce((a, c) => (byT[c] > byT[a] ? c : a));
        const [word, gc] = f >= 0.5 || t === topT ? ['Best', 'g'] : f >= 0.15 ? ['Good', 'g'] : f >= 0.03 ? ['Rare', 'y'] : ['Mistake', 'r'];
        const ok = gc === 'g';
        H.recordDrill(ok, { n: N6, label: sc.label, cls, box: 0, review: false, type: 'preflop ' + sc.key, dif: +(1 - Math.max(...p)).toFixed(3) });
        acts.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === i) { x.classList.add('chosen'); if (gc === 'r') x.classList.add('chosen-wrong'); } });
        const names = labels.map(l => l.replace(/\s+[\d.]+$/, ''));
        const mix = names.map((nm, k) => `${nm} ${Math.round(p[k] * 100)}%`).filter((_, k) => p[k] >= 0.01).join(' · ');
        const out = v.querySelector('.drill-out');
        out.innerHTML = isCp ? `<p><span class="grade ${gc}">${word}</span> ${className(cls)}: ${esc(mix)}</p>`
          : `${preflopCardHTML({ names, p, top: topK, k: i, cls: className(cls), pr, pos: pr.pos, word, gc })}${ctx.gridHTML({ mixes: ctx.nodeMixes(st, node), mark: cls, reach })}
          <details class="sc-extra" data-mix><summary>The full mix</summary><p class="small">${className(cls)}: ${esc(mix)}</p><p class="small">${preflopExplain({ names, p, top: topK, k: i, cls: className(cls), pr, cost: '', pos: pr.pos })}</p></details>
          <details class="sc-extra" data-method><summary>The method</summary>${revealMethodHTML(parts, lvl)}</details>`;
        answered(part, ok, v);
      });
      return;
    }
    // postflop
    await loadData();
    const pool = (SPOTS || []).filter(r.post);
    if (!pool.length) { ctx.openPanel('Ladder', wrap('<p class="dim">No solved spots for this rung.</p>'), '', { replace: true }); wireCommon(ctx.panelView()); return; }
    const s = pickWeighted(pool.filter(x => x.id !== S.last).length ? pool.filter(x => x.id !== S.last) : pool, (x) => diffWeight(1 - Math.max(...x.mix), target));
    S.last = s.id;
    const best = s.mix.indexOf(Math.max(...s.mix)), evBest = Math.max(...s.ev), parts = postflopParts(s);
    const where = s.hero === 'OOP' ? 'You act first' : s.facing ? `IP, facing a ${s.facing} BB bet` : 'IP, checked to you';
    const nm = { flop: 'Flop', turn: 'Turn', river: 'River' }[s.street];
    ctx.openPanel('Ladder', wrap(`<div class="drill" data-judgment="drill-postflop" data-rung-item="${part}" data-dif="${(1 - Math.max(...s.mix)).toFixed(3)}" data-review="0" data-leak="${esc(aim.key)}" data-why="${esc(aim.why || '')}" data-solver="best:${best},worst:${s.mix.indexOf(Math.min(...s.mix))}">
      <p class="drill-spot">${nm} · ${where} · pot ${s.pot} BB · stack ${s.stack} BB</p>
      <p class="drill-leak small">${esc(aim.text)}</p>
      <div class="drill-board">${s.board.map(pcard).join('')}</div><div class="drill-cards">${s.hand.map(pcard).join('')}</div>
      ${isCp ? '' : hintBoxHTML(parts, lvl, H)}
      <div class="drill-acts">${s.opts.map((o, i) => `<button class="btn" data-i="${i}">${esc(o)}</button>`).join('')}</div>
      <div class="drill-out"></div></div>`), '', { replace: true });
    const v = ctx.panelView(); wireCommon(v); wireHint(v); if (part === 'drill') gate(v);
    const acts = v.querySelector('.drill-acts');
    acts.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return;
      acts.dataset.done = '1';
      const i = +b.dataset.i, f = s.mix[i], cost = evBest - s.ev[i];
      const [word, gc] = i === best || f >= 0.5 ? ['Best', 'g'] : f >= 0.15 ? ['Good', 'y'] : ['Mistake', 'r'];
      const ok = gc !== 'r';
      const typeKey = 'postflop ' + s.street;
      H.recordDrill(ok, { n: 0, label: 'postflop', type: typeKey, where: s.facing > 0 ? `${s.street} facing a bet` : `${s.street} ${s.hero === 'OOP' ? 'acting first' : 'checked to'}` });
      H.history.drills.queue = (H.history.drills.queue || []).filter(x => x.label !== 'postflop'); H.save();
      acts.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === i) { x.classList.add('chosen'); if (gc === 'r') x.classList.add('chosen-wrong'); } if (k === best) x.classList.add('coach-pick'); });
      const mixLine = s.opts.map((o, k) => `${optName(o)} ${Math.round(s.mix[k] * 100)}%`).filter((_, k) => s.mix[k] >= 0.01).join('  ');
      const evTable = `<table class="pf-ev"><thead><tr><th>Play</th><th>Mix</th><th>Value</th><th>vs best</th></tr></thead>${s.opts.map((o, k) => `<tr class="${k === best ? 'g' : ''}"><td>${esc(o)}</td><td>${Math.round(s.mix[k] * 100)}%</td><td>${bb(s.ev[k])}</td><td>${k === best ? 'best' : bb(s.ev[k] - evBest)}</td></tr>`).join('')}</table>`;
      const card = isCp ? null : postflopCardHTML({ s, best, k: i, cost, word, gc }); // READING.md Wave 2
      v.querySelector('.drill-out').innerHTML = card ? `${card}<details class="sc-extra" data-mix><summary>Solver mix and every option in BB</summary><p class="small">${nm} mix: ${esc(mixLine)}</p>${evTable}</details><details class="sc-extra" data-method><summary>The method</summary>${revealMethodHTML(parts, lvl)}</details>`
        : `<p><span class="grade ${gc}">${word}</span> ${nm} mix: ${esc(mixLine)}</p><p>${cost < 0.05 ? 'Matches the best play.' : `Costs ${bb(cost)} against the best play.`}</p>` + (isCp ? '' : `${revealMethodHTML(parts, lvl)}
        <p class="cb-explain" data-coach="explain">${postflopExplain({ s, best, k: i, cost, bb })}</p>${evTable}`);
      answered(part, ok, v);
    });
  }

  // once DRILL_MIN drills are answered, a button to the checkpoint stays on every drill screen
  function gate(v) {
    if (S.i < L.DRILL_MIN || v.querySelector('[data-rung-next="checkpoint"]')) return;
    const d = document.createElement('div'); d.className = 'rung-bar';
    d.innerHTML = '<button class="btn wide" type="button" data-rung-next="checkpoint">Ready for the checkpoint</button>';
    v.appendChild(d); d.querySelector('button').addEventListener('click', startCheckpoint);
  }
  // after an item is answered: next-drill bar, the checkpoint gate, or the checkpoint verdict
  function answered(part, ok, v) {
    landReveal(v.querySelector('.drill-out')); // READING gap 1: the verdict lands at the top
    const bar = document.createElement('div'); bar.className = 'drill-next-bar';
    if (part === 'drill') {
      S.i++; L.noteDrill(S.rung.id);
      bar.innerHTML = `${S.i >= L.DRILL_MIN ? '' : `<p class="small dim rung-more">${L.DRILL_MIN - S.i} more drill${L.DRILL_MIN - S.i > 1 ? 's' : ''} until the checkpoint opens.</p>`}<button class="btn primary wide" type="button" data-rung-more="1">Next drill</button>`;
      v.appendChild(bar);
      bar.querySelector('[data-rung-more]').addEventListener('click', (e) => { e.stopPropagation(); nextItem('drill'); });
      // the checkpoint button joins the pinned bar (a second block after the bar scrolled under it)
      const g = v.querySelector('[data-rung-next="checkpoint"]');
      if (g && g.parentElement.classList.contains('rung-bar')) g.parentElement.remove();
      if (S.i >= L.DRILL_MIN) {
        bar.classList.add('rung-gate');
        bar.insertAdjacentHTML('beforeend', '<button class="btn wide" type="button" data-rung-next="checkpoint">Ready for the checkpoint</button>');
        bar.querySelector('[data-rung-next="checkpoint"]').addEventListener('click', startCheckpoint);
      }
      return;
    }
    S.cp.res.push(ok);
    if (S.cp.res.length < L.CP_N) {
      bar.innerHTML = '<button class="btn primary wide" type="button" data-rung-more="1">Next item</button>';
      v.appendChild(bar);
      bar.querySelector('button').addEventListener('click', (e) => { e.stopPropagation(); nextItem('checkpoint'); });
      return;
    }
    const j = L.recordCheckpoint(S.rung.id, S.cp.res);
    refreshHome();
    const res = document.createElement('div'); res.className = 'cp-result'; res.dataset.checkpoint = j.pass ? 'pass' : 'fail';
    res.innerHTML = j.pass
      ? `<p class="cp-line"><b>Checkpoint passed.</b> ${esc(j.reason)}</p><p class="small dim">${esc(S.rung.name)} is done. The next rung is open.</p><button class="btn primary wide" type="button" data-rung-next="list">Back to the ladder</button>`
      : `<p class="cp-line"><b>Not yet.</b> ${esc(j.reason)}</p><button class="btn primary wide" type="button" data-rung-retry="1">Try the checkpoint again</button><button class="btn wide" type="button" data-rung-drills="1">More drills first</button>`;
    v.appendChild(res);
    res.querySelector('[data-rung-next]')?.addEventListener('click', showList);
    res.querySelector('[data-rung-retry]')?.addEventListener('click', startCheckpoint);
    res.querySelector('[data-rung-drills]')?.addEventListener('click', () => { S.i = 0; nextItem('drill'); });
  }
  function startCheckpoint() { S.cp = { res: [] }; nextItem('checkpoint'); }

  return { open, refreshHome, state, topLeakKey };
}

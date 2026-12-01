// THROWAWAY conformance stub (not hashed, not a feature): implements the HOOKS.md hooks minimally so the gauge drivers can be shown to
// award points in every category. Injected into a COPY of main (/tmp/run6-stub) via <script>. Never ships.
(async () => {
  const H = await import('/js/history.js'), S = await import('/js/schedule.js'), C = await import('/js/chances.js');
  const $ = (s, r = document) => r.querySelector(s), el = (h) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; };
  const LS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, W = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const SPOT = { UTG: ['UTG · folded to you', ['Fold', 'Raise'], 0, 'drill-preflop'], BB: ['BB · BTN opens', ['Fold', 'Call'], 1, 'drill-preflop'], flop: ['Flop · IP, facing a 4 BB bet', ['Fold', 'Call'], 0, 'drill-postflop'] };
  const kind = (key) => key.startsWith('UTG') ? 'UTG' : key.startsWith('BB') ? 'BB' : 'flop';
  const KEYS = ['UTG first in|too loose', 'BB vs open|too tight', 'flop facing a bet|too loose'];
  const leaks = () => { const t = H.topLeaks(3); const o = t.filter(l => KEYS.includes(l.key)); return o; };
  const dueN = () => S.dueItems().length;
  const css = document.createElement('style'); css.textContent = '.stub-ov{position:fixed;inset:0;background:#000;color:#fff;z-index:9999;overflow:auto;padding:60px 14px 14px}.stub-ov button{min-height:44px;margin:4px;padding:0 14px;background:#222;color:#fff;border:1px solid #555;border-radius:8px}.stub-back{position:fixed;top:50px;left:10px;z-index:10000}.drill-acts{display:flex;gap:8px}';
  document.head.appendChild(css);
  const menu = $('#menu .menu-inner'); const mk = (id, html) => { const b = document.createElement('button'); b.id = id; b.className = 'more-btn'; b.innerHTML = html; b.style.cssText = 'margin:4px;min-height:44px'; menu.appendChild(b); return b; };
  const bToday = mk('modeToday', 'Today <span data-due-count></span>'), bLad = mk('modeLadder', 'Ladder'), bData = mk('menuData', 'Your data');
  const refresh = () => { $('[data-due-count]').textContent = String(dueN()); const lad = LS('pc-ladder-v1', { done: 0 }); bLad.textContent = `Ladder · rung ${Math.min(lad.done + 1, 4)} of 4`; };
  refresh();
  let ov = null; const close = () => { ov?.remove(); ov = null; refresh(); };
  const open = (html) => { ov?.remove(); ov = el(`<div class="stub-ov">${html}</div>`); document.body.appendChild(ov); const back = el('<button id="panelBack" class="stub-back" aria-label="Back">Back</button>'); back.onclick = close; ov.appendChild(back); return ov; };
  // --- drill root
  const drillHTML = (it, extra = '') => `<div data-judgment="${it.judgment}" data-solver="best:${it.best}" data-leak="${it.leak}" data-why="${it.why}"><div class="drill-spot">${it.spot}</div><div class="drill-leak">${it.leak ? 'Your leak: ' + it.leak : it.why}</div><div class="drill-acts">${it.opts.map((o, i) => `<button class="btn" data-i="${i}">${o}</button>`).join('')}</div><div class="drill-fb"></div></div>${extra}`;
  const mkItem = (key, due) => { const k = kind(key || KEYS[0]), s = SPOT[k]; const cls = due?.spec?.cls ?? (500 + Math.floor(Math.random() * 10)); return { spot: due?.spec?.label || s[0], opts: s[1], best: s[2], judgment: s[3], leak: due ? '' : key, why: due ? 'due: you missed or are due to review this' : '', cls }; };
  const wireDrill = (root, it, after) => {
    root.querySelectorAll('.drill-acts .btn').forEach(b => b.onclick = () => {
      if (b.disabled) return; const ok = +b.dataset.i === it.best; root.querySelectorAll('.drill-acts .btn').forEach(x => x.disabled = true);
      const label = it.spot, id = `6|${label}|${it.cls}`; H.recordDrill(ok, { n: 6, label, cls: it.cls, box: 0, review: false, type: 'preflop ' + (label.split(' ')[0]) });
      S.record('pre', id, ok, { n: 6, label, cls: it.cls }); after(ok);
    });
  };
  // --- Today
  const tally = (key) => C.beforeNow(key);
  const state = () => LS('pc-today-v1', null);
  const buildPlan = () => {
    const L = leaks(), due = S.dueItems('pre').slice(0, 6), items = due.map(d => mkItem(null, d));
    const top = L[0]?.key || KEYS[0], others = L.slice(1).map(l => l.key); const total = 40;
    while (items.length < total) { const i = items.length; items.push(mkItem(i % 3 === 2 && others.length ? others[i % others.length] : top)); }
    return items.slice(0, total);
  };
  async function today() {
    const day = S.dayOf(); let st = state(); if (!st || st.day !== day) { const fresh = !H.history.hands.length && !H.history.drills.n; st = { day, step: fresh ? 'placement' : 'plan', idx: 0, items: buildPlan(), fresh }; W('pc-today-v1', st); }
    const render = () => {
      const o = open(''); const root = el(`<div data-today="${st.step === 'placement' && !st.started ? 'plan' : st.step}" data-today-index="${st.idx}" data-today-total="${st.items.length}"></div>`); o.appendChild(root); W('pc-today-v1', st);
      if (st.step === 'plan' || (st.step === 'placement' && !st.started)) { root.innerHTML = `<h2>Today</h2><p>${st.items.length} drills, about 10 min</p><button data-today-start>Start</button>`; $('[data-today-start]', root).onclick = () => { st.started = true; st.step = st.fresh ? 'placement' : 'drill'; render(); }; return; }
      if (st.step === 'summary') {
        const rows = leaks().map(l => { const b = tally(l.key); return `<div data-leak-row data-leak="${l.key}" data-acc-before="${b.before.pct}" data-acc-now="${b.now.pct}">${l.label}: ${b.before.pct}% to ${b.now.pct}%</div>`; }).join('');
        const dueT = S.dueItems().concat(Object.values(S.dump().items).filter(e => e.due === day + 1)).slice(0, 4);
        const closed = leaks().filter(l => { const b = tally(l.key); return b.now.n >= 20 && b.now.pct >= 80 && b.before.pct <= 60; });
        root.innerHTML = `<h2>Summary</h2>${rows}<div data-bb-saved>+0.0 BB</div>` + dueT.map(e => `<div data-due-tomorrow data-why="missed or due again">${e.spec?.label || e.id}</div>`).join('') + closed.map(l => `<div data-earned="leak-closed" data-leak="${l.key}" data-acc-before="${tally(l.key).before.pct}" data-acc-now="${tally(l.key).now.pct}">Leak closed: ${l.label}<button data-dismiss>OK</button></div>`).join('') + '<button data-today-next>Done</button>';
        root.querySelectorAll('[data-dismiss]').forEach(b => b.onclick = () => b.parentElement.remove()); $('[data-today-next]', root).onclick = close; return;
      }
      if (st.step === 'placement' && st.idx >= 3) { root.innerHTML = `<h2>Placement</h2><div data-placement-leak="${KEYS[0]}">First leak to work on: UTG first in, too loose</div><button data-today-next>Continue</button>`; $('[data-today-next]', root).onclick = () => { st.step = 'drill'; render(); }; return; }
      const it = st.items[st.idx]; if (!it) { st.step = 'summary'; render(); return; }
      root.innerHTML = drillHTML(it, '<div class="drill-next-bar" hidden><button class="btn">Next</button></div>');
      wireDrill(root, it, () => { const nb = $('.drill-next-bar', root); nb.hidden = false; $('.btn', nb).onclick = () => { st.idx++; if (st.step === 'drill' && st.idx >= st.items.length) st.step = 'summary'; render(); }; });
    };
    render();
  }
  bToday.onclick = today;
  // --- Ladder
  const RUNGS = () => { const t = H.topLeaks(1)[0]; const w = (t?.label || 'UTG').split(/\s+/)[0].toLowerCase(); return [w + '-first-leak', 'bb-defence', 'flop-facing-bet', 'river-bluff-catch'].map((id, i) => ({ id, i, text: i === 0 ? (t?.label || 'Top leak') : id.replace(/-/g, ' ') })); };
  bLad.onclick = () => {
    const lad = LS('pc-ladder-v1', { done: 0 }), o = open('<h2>Ladder</h2>');
    RUNGS().forEach(r => { const state = r.i < lad.done ? 'done' : r.i === lad.done ? 'current' : 'locked'; const b = el(`<button data-rung-id="${r.id}" data-rung-state="${state}">${r.text} (${state})</button>`); b.onclick = () => { if (state === 'current') rung(r); }; o.appendChild(b); });
  };
  function rung(r) {
    const parts = ['idea', 'example', 'drill', 'checkpoint']; let pi = 0, n = 0, ok = true;
    const show = () => {
      const o = open(''), part = parts[pi]; const root = el(`<div data-rung-part="${part}"></div>`); o.appendChild(root);
      if (part === 'idea' || part === 'example') { root.innerHTML = `<p>${part}: ${r.text}</p><button data-rung-next>Next</button>`; $('[data-rung-next]', root).onclick = () => { pi++; show(); }; return; }
      const it = mkItem(KEYS[0], null); it.leak = KEYS[0];
      const draw = () => { root.innerHTML = drillHTML(it, '<div class="drill-next-bar" hidden><button class="btn">Next</button></div>'); wireDrill(root, it, (good) => { if (!good) ok = false; const nb = $('.drill-next-bar', root); nb.hidden = false; $('.btn', nb).onclick = () => { n++; if (part === 'drill') { if (n >= 2) { n = 0; pi++; show(); } else draw(); } else if (n >= 2) { root.innerHTML = `<div data-checkpoint="${ok ? 'pass' : 'fail'}">Checkpoint ${ok ? 'passed' : 'missed'}</div><button data-rung-next>Continue</button>`; $('[data-rung-next]', root).onclick = () => { if (ok) { const l = LS('pc-ladder-v1', { done: 0 }); l.done = Math.max(l.done, r.i + 1); W('pc-ladder-v1', l); } close(); bLad.onclick(); }; } else draw(); }; }); };
      draw();
    };
    show();
  }
  // --- Your data
  bData.onclick = () => {
    const o = open('<h2>Your data</h2><button id="backupBtn">Back up my play</button><input type="file" id="restoreFile" accept=".json"><button id="restoreBtn">Restore</button>');
    $('#backupBtn', o).onclick = () => { const all = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); all[k] = localStorage.getItem(k); } const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(all)], { type: 'application/json' })); a.download = 'backup.json'; a.click(); };
    $('#restoreBtn', o).onclick = async () => { const f = $('#restoreFile', o).files[0]; if (!f) return; const all = JSON.parse(await f.text()); localStorage.clear(); for (const k in all) localStorage.setItem(k, all[k]); location.reload(); };
  };
  // --- leaks screen: append open/closed states when the app's own #panel shows the leaks view
  new MutationObserver(() => {
    const p = $('#panel.on #panelBody'); if (!p || p.querySelector('[data-stub-leaks]')) return; if (!/leak|losing/i.test(p.textContent + ($('#panel .panel-title')?.textContent || ''))) return;
    const wrap = el('<div data-stub-leaks></div>');
    for (const l of leaks()) { const b = tally(l.key), closed = b.now.n >= 20 && b.now.pct >= 80 && b.before.pct <= 60; wrap.appendChild(el(`<div data-leak-state="${closed ? 'closed' : 'open'}" data-leak="${l.key}" data-acc-before="${b.before.pct}" data-acc-now="${b.now.pct}">${l.label}: ${closed ? 'closed' : 'open'} ${b.now.pct}%</div>`)); if (closed) wrap.appendChild(el(`<div data-earned="leak-closed" data-leak="${l.key}" data-acc-before="${b.before.pct}" data-acc-now="${b.now.pct}">Leak closed<button data-dismiss>OK</button></div>`)); }
    p.prepend(wrap);
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
})();

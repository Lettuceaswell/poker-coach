// Keyboard layer for desktop and laptop play (2026-11-28): every action has rebindable keys, scoped to the screen
// that is open (table, size sheet, drills/quiz, other panels, home). Bindings live in localStorage; '?' shows them.
// Keys act by clicking the same buttons a tap would, so there is one code path for touch and keyboard.
const STORE = 'poker-coach-keys-v1';
const OPTS = 'poker-coach-keyopts-v1';
const $ = (s, r = document) => r.querySelector(s);
const vis = (e) => !!e && !e.disabled && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
const click = (sel, root) => { const e = typeof sel === 'string' ? $(sel, root) : sel; if (vis(e)) { e.click(); return true; } return false; };
const nth = (sel, i) => { const all = [...document.querySelectorAll(sel)].filter(vis); return all[i] ? (all[i].click(), true) : false; };

// [id, screen, label, default keys, run(api) -> handled]
const A = [];
const add = (id, ctx, label, keys, run) => A.push({ id, ctx, label, keys, run });

// table, your turn or waiting
add('fold', 'table', 'Fold (any time: before your turn it is a fast fold, never check/fold)', ['F'], (api) => api.fold());
add('check', 'table', 'Check', ['Space'], () => click('#actions [data-a="check"]') || click('#actions [data-pre="check"]'));
add('call', 'table', 'Call', ['C'], () => click('#actions [data-a="call"]') || click('#actions [data-pre="call"]'));
add('raise', 'table', 'Bet / raise (selected size)', ['R'], () => click('#actions [data-a="raise"]'));
add('allin', 'table', 'All-in', ['Shift+A'], (api) => api.allin());
add('sheet', 'table', 'Open the size sheet', ['S'], () => click('#actions [data-a="more"]'));
for (let i = 1; i <= 8; i++) add('size' + i, 'table', `Size chip ${i}`, [String(i)], () => nth('#quick button', i - 1));
add('callany', 'table', 'Call any (while waiting)', ['K'], () => click('#actions [data-pre="callany"]'));
// hand over (results wait for a tap): its own screen, so Space can check during a hand and deal the next one after
add('next', 'result', 'Next hand', ['Space', 'Enter'], () => click('#actions [data-a="next"]'));
add('replay', 'result', 'Replay the hand', ['P'], () => click('#actions [data-a="replay"]'));
add('why', 'table', 'Why? / coach panel', ['W'], () => click('.why-btn'));
add('analysis', 'table', 'Analysis', ['A'], () => click('#analysisBtn'));
add('menu', 'table', 'Home', ['Escape'], () => click('#backBtn'));
add('units', 'table', 'BB / chips', ['U'], () => click('#unitBtn'));
add('coach', 'table', 'Coach: always / after I act', ['T'], (api) => api.toggleCoach());

// size sheet
add('sheetUp', 'sheet', 'Bigger', ['ArrowUp', 'ArrowRight', '='], () => click('#raiseSheet .step[data-d="1"]'));
add('sheetDown', 'sheet', 'Smaller', ['ArrowDown', 'ArrowLeft', '-'], () => click('#raiseSheet .step[data-d="-1"]'));
for (let i = 1; i <= 8; i++) add('preset' + i, 'sheet', `Preset ${i}`, [String(i)], () => nth('#presets button', i - 1));
add('sheetGo', 'sheet', 'Confirm the bet', ['Enter', 'R'], () => click('#raiseGo'));
add('sheetClose', 'sheet', 'Close', ['Escape', 'S'], () => click('#sheetBg'));

// drills and quiz
for (let i = 1; i <= 6; i++) add('answer' + i, 'drill', `Answer ${i}`, [String(i)], () => nth('#panelBody .drill-acts button, #panelBody .quiz-acts button', i - 1));
add('drillNext', 'drill', 'Next drill / question', ['Space', 'Enter'], () => click(lastOf('#panelBody .drill-next')));
add('hint', 'drill', 'Hint', ['H'], () => click('#panelBody .hint-tog'));
add('drillClose', 'drill', 'Close', ['Escape'], () => click('#panelClose'));

// any other panel
add('back', 'panel', 'Back (or close)', ['Escape', 'Backspace'], () => click('#panelBack') || click('#panelClose'));
add('closeAll', 'panel', 'Close everything', ['Shift+Escape'], () => click('#panelClose'));
add('reveal', 'panel', 'Reveal / next spot', ['Enter'], () => click('#panelBody .reveal') || click('#panelBody .next-spot'));

// home
add('play', 'menu', 'Play', ['P', 'Enter', 'Space'], () => click('#modeCash'));
add('drills', 'menu', 'Drills', ['D'], () => click('#modeDrills'));
add('quiz', 'menu', 'Quiz', ['Q'], () => click('#modeQuiz'));
add('concepts', 'menu', 'Concepts', ['C'], () => click('#modeConcepts'));
add('leaks', 'menu', "Why you're losing", ['L'], () => click('#menuLeaks'));
add('hands', 'menu', 'Hands', ['H'], () => click('#menuHands'));
add('mAnalysis', 'menu', 'Analysis', ['A'], () => click('#menuAnalysis'));

// everywhere
add('help', 'any', 'Keyboard shortcuts', ['?'], (api) => (api.openKeys(), true));
add('settings', 'any', 'Settings', [','], () => click('#menuSettings') || click('#gearBtn'));

const lastOf = (sel) => { const all = [...document.querySelectorAll(sel)].filter(vis); return all[all.length - 1] || null; };
export const SCREENS = { table: 'Table', result: 'Hand over', sheet: 'Size sheet', drill: 'Drills and quiz', panel: 'Other screens', menu: 'Home', any: 'Everywhere' };

let over = {}; try { over = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { over = {}; }
export let opts = { fast: false }; try { opts = { ...opts, ...JSON.parse(localStorage.getItem(OPTS)) }; } catch { /* defaults */ }
const saveOpts = () => { try { localStorage.setItem(OPTS, JSON.stringify(opts)); } catch { /* full */ } };
export const keysOf = (a) => over[a.id] ?? a.keys;
export const actions = () => A;
const persist = () => { try { localStorage.setItem(STORE, JSON.stringify(over)); } catch { /* full */ } refreshHints(); };

export function keyName(e) {
  let k = e.key;
  if (k === ' ' || k === 'Spacebar') k = 'Space';
  if (k.length === 1 && /[a-z]/i.test(k)) k = k.toUpperCase();
  const mods = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.metaKey && 'Meta', e.shiftKey && (k.length > 1 || /[A-Z]/.test(k)) && 'Shift'].filter(Boolean);
  return [...mods, k].join('+');
}
export const pretty = (k) => k.replace('Escape', 'Esc').replace('ArrowUp', '↑').replace('ArrowDown', '↓').replace('ArrowLeft', '←').replace('ArrowRight', '→').replace('Backspace', '⌫');

function screen() {
  if ($('#raiseSheet.on')) return 'sheet';
  if ($('#settingsSheet.on')) return 'settings';
  if ($('#panel.on')) return $('#panelBody .drill-acts, #panelBody .quiz-acts') ? 'drill' : 'panel';
  if ($('#menu.on')) return 'menu';
  return $('#actions [data-a="next"]') ? 'result' : 'table';
}
// table keys (Esc, W, A, U ...) also work on the hand-over screen; its own keys are checked first
const inScreen = (a, s) => a.ctx === s || a.ctx === 'any' || (s === 'result' && a.ctx === 'table');
const ordered = (s) => s === 'result' ? [...A.filter(a => a.ctx === 'result'), ...A.filter(a => a.ctx !== 'result')] : A;

// one key per action per screen: binding a key takes it from any other action that shares a screen with it
export function bind(id, key) {
  const a = A.find(x => x.id === id); if (!a) return [];
  const moved = [];
  for (const b of A) {
    if (b === a) continue;
    const share = b.ctx === a.ctx || b.ctx === 'any' || a.ctx === 'any';
    if (share && keysOf(b).includes(key)) { over[b.id] = keysOf(b).filter(k => k !== key); moved.push(b.label); }
  }
  over[id] = [...new Set([...keysOf(a), key])];
  persist(); return moved;
}
export function unbind(id, key) { const a = A.find(x => x.id === id); if (!a) return; over[id] = keysOf(a).filter(k => k !== key); persist(); }
export function resetKeys() { over = {}; persist(); }
export function setFast(v) { opts.fast = !!v; saveOpts(); }

let capture = null; // (key) => void while rebinding
let openedBy = null; // the action whose key opened the current panel
// screens a key toggles even when they were opened by tap
const TOGGLE = { Analysis: ['analysis', 'mAnalysis'], Keyboard: ['help'], "Why you're losing": ['leaks'], Hands: ['hands'], Drills: ['drills'], Quiz: ['quiz'] };
export const captureNext = (fn) => { capture = fn; };

// fast drills: a correct answer moves on by itself after a short look; a miss waits for you (feedback first)
function fastAdvance() {
  if (!opts.fast) return;
  let tries = 0;
  const t = setInterval(() => {
    const out = $('#panelBody .drill-out, #panelBody .quiz-out');
    const g = out && out.querySelector('.grade');
    if (g || ++tries > 20) {
      clearInterval(t);
      if (g && (g.classList.contains('g') || g.classList.contains('qok'))) {
        const nb = lastOf('#panelBody .drill-next'); if (!nb) return;
        const was = nb;
        setTimeout(() => { if (was.isConnected && screen() === 'drill') was.click(); }, 700);
      }
    }
  }, 50);
}

// key badges on desktop: CSS variables read by ::after rules
function refreshHints() {
  const root = document.documentElement.style;
  for (const a of A) root.setProperty('--k-' + a.id, `"${pretty(keysOf(a)[0] || '')}"`);
}

export function installKeys(api) {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const mark = () => document.body.classList.toggle('kbd', fine.matches && innerWidth >= 600); // phone-sized windows keep the phone look
  mark(); fine.addEventListener?.('change', mark); addEventListener('resize', mark);
  refreshHints();
  document.addEventListener('click', (e) => { if (e.target.closest('.drill-acts button, .quiz-acts button')) fastAdvance(); }, true);
  addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    const k = keyName(e);
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    if (capture) { e.preventDefault(); const f = capture; capture = null; f(k === 'Escape' ? null : k); return; }
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) && t.type !== 'checkbox' && t.type !== 'range') { if (k === 'Escape') t.blur(); return; }
    const s = screen();
    // the key that opened a screen closes it again (A opens and closes Analysis, ? the Keyboard screen, W the coach panel ...)
    if (s === 'panel' || s === 'drill') {
      const title = $('#panelTitle')?.textContent || '';
      const ids = TOGGLE[title] || (openedBy && openedBy.title === title ? [openedBy.id] : []);
      if (ids.some(id => keysOf(A.find(a => a.id === id)).includes(k))) { e.preventDefault(); click('#panelClose'); openedBy = null; return; }
    }
    if (s === 'settings') { if (k === 'Escape' || k === ',') { e.preventDefault(); click('#sheetBg'); } return; }
    for (const a of ordered(s)) {
      if (!inScreen(a, s) || !keysOf(a).includes(k)) continue;
      const was = $('#panel.on') ? $('#panelTitle').textContent : null;
      if (a.run(api)) {
        e.preventDefault();
        setTimeout(() => { const t = $('#panel.on') ? $('#panelTitle').textContent : null; if (t && t !== was) openedBy = { id: a.id, title: t }; }, 400);
        return;
      }
    }
    if (k === 'Space' || k === 'Enter') e.preventDefault(); // never let a key re-press whatever button the mouse last focused
  });
  // a clicked button keeps focus, and Space/Enter would press it again: drop focus after mouse clicks
  document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && e.detail > 0) b.blur(); });
}

// ---- the Keyboard screen: rebind, reset, fast drills ----
export function openKeys(api) {
  const row = (a) => `<div class="kb-row" data-id="${a.id}"><span class="kb-lbl">${a.label}</span><span class="kb-keys">${keysOf(a).map(k => `<button class="kb-key" data-un="${k}" title="Remove">${pretty(k)}</button>`).join('')}<button class="kb-add" data-add="1" aria-label="Add a key for ${a.label}">+</button></span></div>`;
  const groups = Object.entries(SCREENS).map(([c, t]) => `<div class="sec-h">${t}</div>${A.filter(a => a.ctx === c).map(row).join('')}`).join('');
  api.openPanel('Keyboard', `<div class="kb">
    <p class="small dim">Tap a key to remove it; + then press a key to add one (Esc cancels). A key belongs to one action per screen: taking it moves it.</p>
    <label class="an-toggle kb-fast"><input type="checkbox" id="kbFast"${opts.fast ? ' checked' : ''}> Fast drills: a correct answer moves on after 0.7 s; a miss waits for you</label>
    <p id="kbNote" class="small kb-note"></p>${groups}
    <button class="btn wide f-btn" id="kbReset">Reset to defaults</button></div>`);
  const v = api.panelView(), note = (t) => { const n = v.querySelector('#kbNote'); if (n) n.textContent = t; };
  v.querySelector('#kbFast').addEventListener('change', (e) => setFast(e.target.checked));
  v.querySelector('#kbReset').addEventListener('click', () => { resetKeys(); openKeys(api); });
  v.addEventListener('click', (e) => {
    const r = e.target.closest('.kb-row'); if (!r) return;
    const un = e.target.closest('[data-un]');
    if (un) { unbind(r.dataset.id, un.dataset.un); return openKeys(api); }
    if (e.target.closest('[data-add]')) {
      e.target.closest('[data-add]').textContent = 'Press a key';
      captureNext((k) => { if (!k) return openKeys(api); const moved = bind(r.dataset.id, k); openKeys(api); if (moved.length) setTimeout(() => note(`${pretty(k)} moved here from: ${moved.join(', ')}`), 0); });
    }
  });
}

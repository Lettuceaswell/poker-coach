// Diagnostic questions behind the leaks (gauge v12-diag, tools/score/v12-diag/claims.md; SPEC "Diagnostic questions"; research/leak-library-2026-12-15.md 3b).
// Several of his leaks can come from ONE missing idea. Five hinge questions on that idea (Wiliam, "Designing great hinge questions", R20): each wrong
// option is the answer one named wrong rule gives, so four of five picks of the same wrong option name the rule. A hinge card is a Concepts card
// (js/concepts.js run(), type 'hinge'); its result is kept in the Concepts store (key diag), never as a memory item. Six gaps; the numbers in every
// question come from the engine (data/diag-bank.json, built by tools/build-diag-bank.js, never typed). No runtime AI.
// A gap is served on the ClubWPT leaks screen when two of its surface leaks or habits are open (servable) and it was not answered for 14 days.
import { run, dayOf, diagStore, saveDiag } from './concepts.js';
import { habitIds } from './club-post-leaks.js';

export const Q_PER_GAP = 5, HITS = 4, OPEN_MIN = 2, COOLDOWN_DAYS = 14;
export const GAP_IDS = ['price', 'outs', 'multiway', 'bluff', 'range', 'plan'];
const LC = 'club-post-light-call', OF = 'club-post-over-fold';
/* line: the sentence that names the gap; intro opens the five questions; link is the plain text of the Concept button; says: what the wrong rule does */
export const GAPS = {
  price: {
    id: 'price', name: 'the price of a call', concept: 'potodds', leaks: [LC, OF], habits: ['ft-draw', 'ft-weak-pair'],
    line: 'This looks like a gap in working out the price of a call.',
    intro: 'Five questions about the price of a call. Tap Not sure if you do not know.',
    link: 'Read the card on the price of a call',
    ms: {
      'price-ratio': { says: 'You divide the bet by the pot. Your own call goes in the pot too.' },
      'price-left-out': { says: 'You do not add your own call to the pot. The price counts it.' },
      'price-defend': { says: 'You give how often to keep calling, not what your hand needs.' },
    },
  },
  outs: {
    id: 'outs', name: 'counting the cards that finish a draw', concept: 'outs', leaks: [LC, OF], habits: ['ft-draw'],
    line: 'This looks like a gap in counting the cards that finish a draw.',
    intro: 'Five questions about counting the cards that finish a draw. Tap Not sure if you do not know.',
    link: 'Read the card on counting those cards',
    ms: {
      'outs-suit': { says: 'You count every card of the suit, even the ones you can see.' },
      'outs-twice': { says: 'You count a card twice when it finishes two draws.' },
      'outs-times4': { says: 'You use times four with only one card to come. Use times two.' },
    },
  },
  multiway: {
    id: 'multiway', name: 'how a hand weakens against more players', concept: 'multiway', leaks: ['club-post-mw-cbet', 'club-post-pot-control'], habits: ['ft-behind'],
    line: 'This looks like a gap in how a hand weakens against more players.',
    intro: 'Five questions about how a hand weakens against more players. Tap Not sure if you do not know.',
    link: 'Read the card on more players',
    ms: {
      'mw-same': { says: 'You treat your hand as just as strong against more players.' },
      'mw-add': { says: 'You add up each player’s chance to beat you. That takes off too much.' },
      'mw-share': { says: 'You think every player has the same chance to win.' },
    },
  },
  bluff: {
    id: 'bluff', name: 'how often a bluff must work', concept: 'alpha', leaks: ['club-post-no-bluff-station', 'club-post-mw-cbet'], habits: ['ft-nothing', 'station-flop', 'station-later'],
    line: 'This looks like a gap in how often a bluff must work.',
    intro: 'Five questions about how often a bluff must work. Tap Not sure if you do not know.',
    link: 'Read the card on how often a bluff must work',
    ms: {
      'bluff-flip': { says: 'You give how often he must call. A bluff needs him to fold.' },
      'bluff-price': { says: 'You use the price he gets to call. A bluff needs more than that.' },
      'bluff-ratio': { says: 'You divide the bet by the pot. Your own bet counts in the total.' },
    },
  },
  range: {
    id: 'range', name: 'counting the hands he can hold', concept: 'combos', leaks: ['club-post-fold-river', 'club-post-call-maniac', 'club-post-river-call'], habits: ['ft-raised', 'ft-top-big'],
    line: 'This looks like a gap in counting the hands he can hold.',
    intro: 'Five questions about counting the hands he can hold. Tap Not sure if you do not know.',
    link: 'Read the card on counting his hands',
    ms: {
      'range-one-hand': { says: 'You count only one hand. He can hold those ranks in several ways.' },
      'range-dead': { says: 'You forget the cards you can see. He cannot hold them.' },
      'range-one-rank': { says: 'You count ways for only one of his cards. His hand needs both ranks.' },
    },
  },
  plan: {
    id: 'plan', name: 'how big the pot grows by the river', concept: 'spr', leaks: ['club-post-thin-value', 'club-post-big-hand-check', 'club-post-pot-control'], habits: ['ft-top-big', 'ft-big-hand'],
    line: 'This looks like a gap in how big the pot grows by the river.',
    intro: 'Five questions about how big the pot grows by the river. Tap Not sure if you do not know.',
    link: 'Read the card on how the pot grows',
    ms: {
      'plan-flat': { says: 'You keep every bet the same size. Each bet grows with the pot.' },
      'plan-one': { says: 'You count only the flop bet. The turn and river cost more.' },
      'plan-skip': { says: 'You forget the river bet. It is the biggest one.' },
    },
  },
};

// ---------- the question bank (data/diag-bank.json): fetch in the browser, file read in node (like js/rules.js) ----------
let BANK = null, pending = null;
(() => { /* node: read now (no network) */
  try {
    if (typeof window !== 'undefined' || typeof WorkerGlobalScope !== 'undefined') return;
    const fs = globalThis.process && process.getBuiltinModule ? process.getBuiltinModule('fs') : null;
    if (fs) BANK = JSON.parse(fs.readFileSync(new URL('../data/diag-bank.json', import.meta.url), 'utf8'));
  } catch { BANK = null; }
})();
export async function loadBank() {
  if (BANK) return BANK;
  if (pending) return pending;
  const url = new URL('../data/diag-bank.json', import.meta.url);
  pending = (async () => {
    if (typeof window !== 'undefined' || typeof WorkerGlobalScope !== 'undefined') BANK = await (await fetch(url)).json();
    else { const fs = await import('fs'); BANK = JSON.parse(fs.readFileSync(url, 'utf8')); }
    return BANK;
  })().catch(() => { pending = null; return null; });
  return pending;
}
export const setBank = (obj) => { BANK = obj; };
export const bank = () => BANK;

// ---------- the five questions of a gap ----------
const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const shuffled = (a, rnd) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const rightOf = (q) => q.choices.find(c => c.ok).n, setOf = (q) => q.choices.map(c => c.n).sort((a, b) => a - b).join('/');
/* the same seed gives the same five questions in the same option order. `avoid` (ids of the last set) goes to the back of the line. A set never repeats a right
   answer or a set of four numbers more often than the bank forces (a gap whose bank holds 5 different answers serves 5 different ones): the first questions in
   the seeded order that fit are taken, the rest fill the set only if too few fit. */
export function questionsFor(gap, seed, avoid = []) {
  const pool = ((BANK && BANK.gaps && BANK.gaps[gap]) || []).slice(), av = new Set(avoid);
  const order = shuffled(pool, mulberry(hash(gap) ^ Math.imul(seed | 0, 2654435761)));
  const line = [...order.filter(q => !av.has(q.id)), ...order.filter(q => av.has(q.id))];
  const capR = Math.ceil(Q_PER_GAP / Math.max(1, new Set(pool.map(rightOf)).size)), capS = Math.ceil(Q_PER_GAP / Math.max(1, new Set(pool.map(setOf)).size)), nR = {}, nS = {}, qs = [];
  for (const q of line) { const r = rightOf(q), t = setOf(q); if (qs.length < Q_PER_GAP && (nR[r] || 0) < capR && (nS[t] || 0) < capS) { qs.push(q); nR[r] = (nR[r] || 0) + 1; nS[t] = (nS[t] || 0) + 1; } }
  for (const q of line) if (qs.length < Q_PER_GAP && !qs.includes(q)) qs.push(q);
  return qs.map(q => ({ ...q, choices: shuffled(q.choices, mulberry(hash(q.id) ^ Math.imul(seed | 0, 40503))) }));
}

// ---------- reading the five picks ----------
/* picks: 5 entries, each 'ok', a misunderstanding id or 'unsure'. A misunderstanding picked HITS or more times names the gap. */
export function diagnose(gap, picks) {
  const G = GAPS[gap];
  if (!G || !Array.isArray(picks) || picks.length !== Q_PER_GAP) return null;
  for (const m of Object.keys(G.ms)) { const hits = picks.filter(p => p === m).length; if (hits >= HITS) return { gap, m, hits }; }
  return null;
}
export function verdict(gap, picks) {
  const d = diagnose(gap, picks), right = picks.filter(p => p === 'ok').length, unsure = picks.filter(p => p === 'unsure').length;
  if (d) return { kind: 'gap', right, m: d.m, hits: d.hits, unsure };
  return { kind: right >= 4 ? 'clear' : 'mixed', right, m: null, unsure };
}
const NEXT = 'Next: read the card below, then redo your drills.';
export function resultText(gap, v) {
  const G = GAPS[gap];
  if (v.kind === 'gap') return { line: G.line, says: G.ms[v.m].says, next: NEXT };
  const line = v.right > 0 ? `You got ${v.right} right on ${G.name}.` : `None were right yet on ${G.name}.`;
  if (v.kind === 'clear') return { line, says: 'That idea looks solid. Something else is behind these leaks.', next: 'Next: keep drilling your leaks, and open the card below any time.' };
  return { line, says: (v.unsure || 0) >= 3 ? 'You were unsure on most. That is a fine place to start.' : 'No one wrong rule showed up. Your answers went different ways.', next: NEXT };
}
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function resultHTML(gap, v) {
  const r = resultText(gap, v), G = GAPS[gap];
  return `<div class="concepts diag-result" data-diag-result="${v.kind}" data-gap="${gap}">
    <p class="cc-lead" data-diag-line>${esc(r.line)}</p><p data-diag-says>${esc(r.says)}</p>${v.kind === 'gap' ? `<p data-diag-count>You got ${v.right} right.</p>` : ''}
    <p class="diag-next" data-diag-next>${esc(r.next)}</p>
    <button class="btn primary wide" type="button" data-concept="${G.concept}">${esc(G.link)}</button></div>`;
}

// ---------- when a gap is served ----------
/* open = { leaks: [open leak ids], habits: [open habit keys] }; -> gap ids to serve, the biggest count first, then table order.
   A gap's count = its open leaks + its open habits whose parent leaks are none of those open leaks (a habit under a leak already counted is the same symptom). */
export function servable(open, today = dayOf()) {
  const L = new Set((open && open.leaks) || []), Hs = new Set((open && open.habits) || []), done = diagStore(), got = [];
  GAP_IDS.forEach((g, order) => {
    const G = GAPS[g], lk = G.leaks.filter(x => L.has(x)), hb = G.habits.filter(h => Hs.has(h) && !habitIds(h).some(p => lk.includes(p)));
    const last = done[g], count = lk.length + hb.length;
    if (last && today - last.day < COOLDOWN_DAYS) return;
    if (count >= OPEN_MIN) got.push({ g, count, order });
  });
  return got.sort((a, b) => b.count - a.count || a.order - b.order).map(x => x.g);
}
/* CP: js/club-post.js. The open leaks are rankedLeaks(); the open habits are openHabits(id) of every record id. */
export function symptomsOf(CP) {
  const leaks = new Set(CP.rankedLeaks().map(l => l.id)), habits = new Set();
  for (const id of CP.RECORD_IDS) for (const h of CP.openHabits(id)) habits.add(h.habit);
  return { leaks: [...leaks], habits: [...habits] };
}
/* the block under the top leak card of the leaks screen: '' when no gap is served */
export function diagBlockHTML(open, today = dayOf()) {
  const g = servable(open, today)[0];
  if (!g) return '';
  const G = GAPS[g];
  return `<div class="diag-block" data-diag><p class="diag-says">Your leaks may share one cause: ${esc(G.name)}.</p><p>Five quick questions show if this is it.</p><button class="btn wide" type="button" data-diag-start="${g}">Find out in five questions</button></div>`;
}

// ---------- the run: an intro, five hinge cards on the Concepts card screen, then the result ----------
/* ctx: { openPanel, panelView, H, closePanel } as for openConcepts. The intro is pushed (Back returns to the leaks screen); the cards replace it. */
export async function openDiag(ctx, gap) {
  const G = GAPS[gap]; if (!G) return;
  await loadBank();
  if (!BANK) return;
  const prev = diagStore()[gap], qs = questionsFor(gap, Date.now() % 1e9, (prev && prev.ids) || []);
  if (qs.length !== Q_PER_GAP) return;
  const plan = {
    kind: 'diag', gap, picks: [],
    cards: qs.map(q => ({ cid: G.concept, type: 'hinge', card: { heading: G.name.charAt(0).toUpperCase() + G.name.slice(1), q: q.q, explain: q.explain, choices: q.choices.map(c => ({ label: c.label, ok: !!c.ok, m: c.m, note: c.m ? G.ms[c.m].says : '' })) } })),
    finish: (c2, picks) => {
      const v = verdict(gap, picks);
      saveDiag(gap, { day: dayOf(), kind: v.kind, m: v.m, right: v.right, ids: qs.map(q => q.id) });
      if (typeof document !== 'undefined') document.querySelectorAll('.diag-block[data-diag]').forEach(el => el.remove()); /* the leaks screen under this one no longer offers a set that was just answered */
      c2.openPanel('Quick check', resultHTML(gap, v), { replace: true });
    },
  };
  ctx.openPanel('Quick check', `<div class="concepts diag-intro" data-diag-intro><p class="cc-lead">${esc(G.intro)}</p><button class="btn primary wide" type="button" data-diag-go>Start</button></div>`);
  ctx.panelView().querySelector('[data-diag-go]').addEventListener('click', () => run(ctx, plan));
}

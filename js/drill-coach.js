// Coaching scaffold for drill prompts: definition of the decision, the inputs, a method with
// worked arithmetic, a hint on demand (before the answer), and an explanation after the reveal.
// Scaffolding fades with the player's drill accuracy: worked examples help novices and get in the
// way of experts (Renkl & Atkinson 2003 fading; Kalyuga et al. 2003 expertise reversal effect).
// Hints are requested before committing and never state the answer (retrieval first, Roediger &
// Karpicke 2006). Text avoids "word NN%" except for real solver mixes (frozen format).

const f1 = (x) => String(Math.round(x * 10) / 10);
const pc = (x) => Math.round(100 * x);

// full -> worked method + example; mid -> one method line + example; min -> one-line method only
// the 6-max trainer's level: the one rule in help-level.js on his pooled drill record
export function fadeLevel(H) {
  const d = H.history.drills, acc = H.drillAccuracy(), n = acc == null ? 0 : d.n, ok = Math.round(n * (acc || 0));
  return helpLevel(helpStart({ n, ok, un: { n, ok } }));
}
// GD-66: the help on a ClubWPT drill or a Ladder drill, on the screen before he answers. full = the worked method, mid = one line,
// min = nothing. parts = {full: html, line: text}. The box keeps [data-hint] so every drill screen is read the same way.
export function helpBeforeHTML(lvl, { full, line }) {
  if (lvl === 'min') return '';
  return lvl === 'mid' ? `<p class="help-line" data-hint data-fade="mid" data-level="mid" data-coach="method">${line}</p>`
    : `<div class="coach-box help-full" data-hint data-fade="full" data-level="full">${full}</div>`;
}

// parts: { definition, inputs, steps[], example, brief, hint }
// READING.md R6: a method step leads with its name in bold ("1. Price: ..." -> **1. Price** ...), so the eye can run down the names
const stepHTML = (t) => { const m = /^(\d+\.\s*[^:]{2,30}):\s*(.*)$/.exec(String(t)); return m ? `<p class="cb-step"><b>${m[1]}</b> ${m[2]}</p>` : `<p>${t}</p>`; };
export function scaffoldHTML(parts, lvl) {
  const steps = lvl === 'full' ? parts.steps : [parts.brief];
  const ex = lvl === 'min' ? '' : `<p class="cb-ex" data-coach="example">${parts.example}</p>`;
  return `<div class="coach-box" data-level="${lvl}">
    <p class="cb-def" data-coach="definition">${parts.definition}</p>
    <p class="cb-in" data-coach="inputs">${parts.inputs}</p>
    <div class="cb-m" data-coach="method">${steps.map(stepHTML).join('')}</div>
    ${ex}
    <button class="btn ghost hint-tog" type="button" data-coach="hint-toggle" aria-expanded="false">Hint</button>
    <p class="cb-hint" data-coach="hint" hidden>${parts.hint}</p></div>`;
}

// Drill screens: before the answer only a Hint button shows; the method (faded by level) opens behind it
// and is repeated in the reveal. Unlike scaffoldHTML this keeps the pre-answer screen to spot, cards and one line.
export function methodInner(parts, lvl) {
  const steps = lvl === 'full' ? parts.steps : [parts.brief];
  const ex = lvl === 'min' ? '' : `<p class="cb-ex" data-coach="example">${parts.example}</p>`;
  return `<p class="cb-def" data-coach="definition">${parts.definition}</p>
    <p class="cb-in" data-coach="inputs">${parts.inputs}</p>
    <div class="cb-m" data-coach="method">${steps.map(stepHTML).join('')}</div>${ex}`;
}
// First-time player (no hands in history and fewer than 10 drills answered): the full scaffold shows before the answer.
export function isFirstTimer(H) {
  const h = H && H.history;
  return !!h && !(h.hands && h.hands.length) && !((h.drills && h.drills.n) >= 10);
}
export function hintBoxHTML(parts, lvl, H) {
  if (isFirstTimer(H)) return scaffoldHTML(parts, 'full');
  return `<div class="coach-box hint-box" data-level="${lvl}">
    <button class="btn ghost hint-tog" type="button" data-coach="hint-toggle" aria-expanded="false">Hint</button>
    <div class="cb-hint" data-coach="hint" hidden>${methodInner(parts, lvl)}<p class="cb-hint-q">${parts.hint}</p></div></div>`;
}
export function revealMethodHTML(parts, lvl) {
  return `<div class="coach-box cb-reveal" data-level="${lvl}" data-coach="reveal-method">${methodInner(parts, lvl)}</div>`;
}

export function wireHint(root) {
  const t = root.querySelector('[data-coach="hint-toggle"]'), h = root.querySelector('[data-coach="hint"]');
  if (!t || !h) return;
  t.addEventListener('click', () => { h.hidden = !h.hidden; t.setAttribute('aria-expanded', String(!h.hidden)); });
}

import * as SFX from './sfx.js';
import { helpLevel, start as helpStart } from './help-level.js';
import { reasonFor, headHTML, streakChip } from './reason.js';
import { preflopGroup, SEAT_WORDS } from './decider.js';
// ---------- preflop ----------
// pr: { pot, toCall, raiseTo, pos, type, opener, three, hand, cur }
export function preflopParts(pr) {
  const { pot, toCall, raiseTo, pos, type } = pr;
  const spotWords = type === 'first' ? `everyone folded to you in ${pos}` : type === 'open' ? `${pr.openerName} opened and action is on you in ${pos}` : `you opened from ${pos} and ${pr.threeName} 3-bet`;
  let price, ex, brief;
  if (type === 'first') {
    const need = raiseTo / (raiseTo + pot);
    price = `Price: raising to ${f1(raiseTo)} BB risks ${f1(raiseTo)} to win the ${f1(pot)} BB in the blinds: ${f1(raiseTo)} / ${f1(raiseTo + pot)} = ${pc(need)} percent. If the raise wins that often it is profitable before counting your equity when called.`;
    ex = `Worked here: ${f1(raiseTo)} / (${f1(raiseTo)} + ${f1(pot)}) = ${f1(raiseTo)} / ${f1(raiseTo + pot)} = ${pc(need)} percent.`;
    brief = `Is the hand in the ${pos} range? Price: ${f1(raiseTo)} / ${f1(raiseTo + pot)} = ${pc(need)} percent.`;
  } else {
    const need = toCall / (toCall + pot);
    price = `Price: calling ${f1(toCall)} BB to win the ${f1(pot)} BB already in: ${f1(toCall)} / ${f1(toCall + pot)} = ${pc(need)} percent equity needed. Raising instead needs fold equity or a hand that beats their range.`;
    ex = `Worked here: ${f1(toCall)} / (${f1(toCall)} + ${f1(pot)}) = ${f1(toCall)} / ${f1(toCall + pot)} = ${pc(need)} percent.`;
    brief = `Is the hand in your range for this seat? Price: ${f1(toCall)} / ${f1(toCall + pot)} = ${pc(need)} percent.`;
  }
  return {
    definition: `Decide whether to fold, call or raise this hand when ${spotWords}; the solver plays each hand a fixed share of the time.`,
    inputs: `Seat ${pos}. Pot ${f1(pot)} BB. To call ${f1(toCall)} BB. Stacks 100 BB.`,
    steps: [`1. Range: is this hand in the range for this seat? Strong hands always play, weak hands always fold.`, `2. Edge hands sit near the cutoff and mix, so two answers can both be right.`, `3. ${price}`],
    example: ex, brief,
    hint: `Is this hand clearly inside the range for ${pos}, clearly outside, or at the edge? Pairs, suited hands and connected cards play more; offsuit gappers fold first.`,
  };
}

// explain after reveal (labels: action names without sizes, p: probabilities, k: chosen index, top: best index)
// HEAL W2-DECIDER (B-207, B-245): the verdict names his move first, then the hand group + seat; the Balanced mix stays as the number.
const PRE_R = '23456789TJQKA';
function labelCls(lbl) { // "K5o" / "76s" / "88" -> the 169-class index (decider.clsParts layout)
  const m = /^([2-9TJQKA])([2-9TJQKA])([so]?)$/.exec(String(lbl || '')); if (!m) return null;
  const a = PRE_R.indexOf(m[1]), b = PRE_R.indexOf(m[2]), hi = Math.max(a, b), lo = Math.min(a, b);
  return a === b ? a * 13 + a : m[3] === 's' ? hi * 13 + lo : lo * 13 + hi;
}
export function preflopExplain({ names, p, top, k, cls, pr, cost, pos }) {
  const mix = names.map((n, i) => ({ n, f: Math.round(p[i] * 100) })).filter(x => x.f >= 1).map(x => `${x.n} ${x.f}%`).join('  ');
  const tf = Math.round(p[top] * 100);
  const edge = p[top] < 0.75;
  const price = pr.type === 'first' ? `a raise to ${f1(pr.raiseTo)} BB into ${f1(pr.pot)} BB` : `${f1(pr.toCall)} BB to win ${f1(pr.pot)} BB`;
  const lc = (x) => String(x).toLowerCase();
  const ci = labelCls(cls), grp = ci != null ? preflopGroup(ci) : null, seat = SEAT_WORDS[pos] || pos;
  const verdict = k === top ? `Right: ${lc(names[top])} is the play with ${cls} here.` : `The play here is ${lc(names[top])}, not ${lc(names[k])}.`;
  const why = edge
    ? `${cls}${grp ? ` is ${grp}, and` : ''} from ${seat} it sits at the edge: Balanced splits it because ${lc(names[top])} and the other plays are worth about the same at ${price}, so mixing costs about 0 BB.`
    : `${cls}${grp ? ` is ${grp}:` : ' is'} from ${seat} against ${price}, ${lc(names[top])}; the other plays lose value.`;
  return `${verdict} ${why} Balanced mix: ${mix} (Balanced plays ${names[top]} ${tf}% of the time). Stacks are 100 BB. ${cost}`.trim();
}

// READING.md: the 6-max preflop reveal as the spot card. The mix becomes one strategy bar (GTO Wizard's colour per action,
// the same colours as the range grid), the method and the full mix sentence stay one tap away (the caller folds them).
const escP = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ACT_CLS = (n) => (/^fold/i.test(n) ? 'mx-f' : /^(call|check|limp)/i.test(n) ? 'mx-c' : 'mx-r');
export function preflopCardHTML({ names, p, top, k, cls, pr, pos, word, gc, costBB = 0 }) {
  const lc = (x) => String(x).toLowerCase();
  const tier = gc === 'r' ? (costBB >= 3 ? 'big' : 'mistake') : gc === 'y' ? 'close' : k === top ? 'right' : 'fine';
  const T = { right: ['✓', 'Right'], fine: ['≈', 'Fine'], close: ['≈', 'Rare play'], mistake: ['✗', 'Mistake'], big: ['✗✗', 'Big mistake'] }[tier];
  const cost = gc === 'r' && costBB > 0.05 ? `<span class="sc-cost">−${costBB.toFixed(1)} BB<small>per time, estimate</small></span>` : '';
  const ci = labelCls(cls), grp = ci != null ? preflopGroup(ci) : null, seat = SEAT_WORDS[pos] || pos;
  const price = pr.type === 'first' ? `raise to ${f1(pr.raiseTo)} BB into ${f1(pr.pot)} BB` : `${f1(pr.toCall)} BB to win ${f1(pr.pot)} BB`;
  const row = (kk, v, c = '') => `<div class="sc-row${c ? ' ' + c : ''}"><span class="sc-k">${kk}</span><span class="sc-v">${v}</span></div>`;
  const segs = names.map((n, i) => ({ n, f: p[i] })).filter(x => x.f >= 0.01);
  const bar = `<div class="mx-bar" role="img" aria-label="${escP(segs.map(x => `${x.n} ${Math.round(x.f * 100)}%`).join(', '))}">${segs.map(x => `<i class="${ACT_CLS(x.n)}" style="flex:${x.f.toFixed(3)}"></i>`).join('')}</div>`
    + `<div class="mx-t">${segs.map(x => `<span><b class="${ACT_CLS(x.n)}-t">■</b> ${escP(x.n)} <strong>${Math.round(x.f * 100)}%</strong></span>`).join('')}</div>`;
  const edge = p[top] < 0.75;
  const because = edge ? 'It sits at the edge: the plays are worth about the same, so Balanced mixes them' : 'The other plays lose value here';
  return `<section class="why-head sc" data-why-head data-tier="${tier}"><div class="sc-verdict t-${tier} grade ${gc}" data-no-gl data-verdict data-tier="${tier}"><span class="sc-icon" aria-hidden="true">${T[0]}</span><span class="sc-tier">${T[1]}</span>${cost}</div>`
    + (k !== top ? `<div class="sc-vs" data-no-gl data-vs><span>You <strong>${escP(lc(names[k]))}</strong></span><span><span class="sc-arrow" aria-hidden="true">${gc === 'r' ? '→' : '≈'}</span> ${gc === 'r' ? 'Best' : 'Coach'} <strong class="kw-pick">${escP(lc(names[top]))}</strong></span></div>` : '')
    + `<div class="sc-why why-reason" data-reason data-coach="explain">`
    + row('Hand', `<span class="kw-hand">${escP(cls)}</span>${grp ? ` <span class="dim">(${escP(grp)})</span>` : ''}`)
    + row('Spot', `${escP(seat.charAt(0).toUpperCase() + seat.slice(1))} · ${escP(price)}`)
    + row('Mix', `<div class="mx">${bar}</div>`)
    + row('Because', escP(because))
    + row('So', `<strong class="kw-pick">${escP(names[top])}</strong> <em class="prov-tag" data-prov>solved</em>`, 'sc-so')
    + `</div></section>`;
}

// ---------- postflop ----------
const nameOf = (o) => o.replace(/\s+(to\s+)?[\d.]+$/, '');
export const optName = nameOf;

function blockers(s) {
  const suits = {}; s.board.forEach(c => { suits[c[1]] = (suits[c[1]] || 0) + 1; });
  const fs = Object.keys(suits).find(x => suits[x] >= 3);
  const ranks = s.board.map(c => c[0]);
  const hr = s.hand.filter(c => ranks.includes(c[0])).length;
  if (fs && s.hand.some(c => c[1] === fs)) return `You hold a card of the flush suit, which removes some of their flush hands.`;
  if (hr) return `You hold a card matching the board, so they have fewer ways to hold that rank.`;
  return `Your cards do not touch the board; blockers matter little here.`;
}

export function postflopParts(s) {
  const pot = s.pot, F = s.facing;
  let price, ex, brief;
  if (F) {
    const need = F / (pot + 2 * F);
    price = `Price: call ${f1(F)} BB into the ${f1(pot)} BB pot plus their ${f1(F)} bet: ${f1(F)} / ${f1(pot + 2 * F)} = ${pc(need)} percent equity needed.`;
    ex = `Worked here: ${f1(F)} / (${f1(pot)} + ${f1(F)} + ${f1(F)}) = ${f1(F)} / ${f1(pot + 2 * F)} = ${pc(need)} percent.`;
    brief = `Price: ${f1(F)} / ${f1(pot + 2 * F)} = ${pc(need)} percent equity needed.`;
  } else {
    const b = s.opts.map(o => parseFloat((o.match(/[\d.]+/) || [0])[0])).find(x => x > 0 && x < s.stack) || pot / 2;
    const need = b / (b + pot);
    price = `Price: a bet of ${f1(b)} BB into ${f1(pot)} BB risks ${f1(b)} to win ${f1(pot)}: ${f1(b)} / ${f1(b + pot)} = ${pc(need)} percent of the time it must work if called hands always win.`;
    ex = `Worked here: ${f1(b)} / (${f1(b)} + ${f1(pot)}) = ${f1(b)} / ${f1(b + pot)} = ${pc(need)} percent.`;
    brief = `Price: ${f1(b)} / ${f1(b + pot)} = ${pc(need)} percent.`;
  }
  const nm = { flop: 'flop', turn: 'turn', river: 'river' }[s.street];
  const act = s.hero === 'OOP' ? 'You act first' : F ? 'You face a bet' : 'It is checked to you';
  return {
    definition: `Pick the play with the highest expected value on this ${nm}; the solver shows how often each play is used and what each costs in BB.`,
    inputs: `${s.street} board, pot ${f1(pot)} BB${F ? `, bet to call ${f1(F)} BB` : ''}, stack ${f1(s.stack)} BB. ${act}.`,
    steps: [`1. ${price}`, `2. Range advantage: which side has more strong hands on this board? That side bets more and bigger.`, `3. Blockers and hand: ${blockers(s)}`],
    example: ex, brief,
    hint: `Compare the equity you need with what this hand has against their range. Then ask who has more strong hands on this board.`,
  };
}

// HEAL W2-DECIDER: the Balanced reveal reads like the table's Why: verdict (names his move, BB on average) -> reason -> next time.
const keyOfOpt = (o, F) => { const t = String(o).toLowerCase(); if (t.startsWith('fold')) return 'fold'; if (t.startsWith('check')) return 'check'; if (t.startsWith('call')) return 'call';
  const m = /([\d.]+)/.exec(t); return `${F ? 'raise' : 'bet'}:${m ? +m[1] : 'allin'}`; };
// READING.md Wave 2: the Balanced reveal as the spot card (same slots as the table's Why). null when the spot has no option values.
export function postflopCardHTML({ s, best, k, cost, word, gc }) {
  try {
    if (!Array.isArray(s.ev) || s.ev.length !== s.opts.length) return null;
    const F = s.facing, options = s.opts.map((o, i) => ({ key: keyOfOpt(o, F), label: o, bb: s.ev[i] }));
    const r = reasonFor({ street: s.street, hero: s.hand, board: s.board, pot: s.pot, toCall: F || 0, nPlayers: 2, options, pick: options[best].key,
      answer: 'balanced', provenance: 'solved' }, { chosen: options[k].key, tier: k === best || cost < 0.05 ? 'best' : undefined });
    return headHTML(r, { g: { label: word, cls: gc }, follow: false, whyAttrs: 'data-coach="explain"' });
  } catch (e) { return null; }
}
export function postflopExplain({ s, best, k, cost, bb }) {
  const mix = s.opts.map((o, i) => ({ n: nameOf(o), f: Math.round(s.mix[i] * 100) })).filter(x => x.f >= 1).map(x => `${x.n} ${x.f}%`).join('  ');
  const F = s.facing;
  try {
    if (Array.isArray(s.ev) && s.ev.length === s.opts.length) {
      const options = s.opts.map((o, i) => ({ key: keyOfOpt(o, F), label: o, bb: s.ev[i] }));
      const r = reasonFor({ street: s.street, hero: s.hand, board: s.board, pot: s.pot, toCall: F || 0, nPlayers: 2, options, pick: options[best].key,
        answer: 'balanced', provenance: 'solved' }, { chosen: options[k].key, tier: k === best || cost < 0.05 ? 'best' : undefined });
      return `${r.verdict} ${r.line} ${r.next} Balanced mix: ${mix}.`;
    }
  } catch (e) { /* fall through to the plain line */ }
  const top = nameOf(s.opts[best]);
  const own = k === best ? `Right: ${top} is the play here.` : `The play here is ${top}, not ${nameOf(s.opts[k])}: ${cost < 0.05 ? 'they are worth about the same, on average' : `a difference of ${bb(cost)}, on average`}.`;
  return `${own} Balanced mix: ${mix}. ${F ? `${f1(F)} BB to call, pot ${f1(s.pot)} BB` : `Pot ${f1(s.pot)} BB`}, stack ${f1(s.stack)} BB.`;
}

// READING gap 1 (Duolingo's answer sheet): when an answer lands, its verdict goes to the top of the screen, so the first view after
// a tap is verdict -> you vs best -> why rows -> rule, with Next pinned below, not the question again. out = the reveal container.
const RUN_KEY = 'pc-inrow-v1', TALLY_KEY = 'pc-tally-v1';
function noteTally(right, bb = 0) {
  const k = dayKey(); let o = { k, n: 0, r: 0, bb: 0 };
  try { const x = JSON.parse(localStorage.getItem(TALLY_KEY)); if (x && x.k === k) o = x; } catch { /* fresh */ }
  o.n++; if (right) { o.r++; o.bb = (o.bb || 0) + Math.max(0, bb); } // bb: what the right play beat the next best by (the verdict's +BB)
  try { localStorage.setItem(TALLY_KEY, JSON.stringify(o)); } catch { /* memory only */ }
  return o;
}
function scrollerOf(e) {
  for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) { const o = getComputedStyle(n).overflowY; if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight + 1) return n; }
  return document.scrollingElement;
}
export function landReveal(out) {
  const el = out && (out.querySelector('[data-verdict]') || out.firstElementChild);
  if (!el || !el.scrollIntoView) return;
  const card = el.closest('.rv-card, .sc, .why-head') || el;
  // swing 3: a run of right answers named beside the verdict on every drill screen (the lessons screen counts its own)
  const sec = el.closest('[data-why-head]'), own = !!(sec && sec.hasAttribute('data-streak-own'));
  const unscoredRet = !!(out.closest && out.closest('[data-unscored]')); // B-279: an unscored practice return adds to no right counter, run or streak
  const t = el.dataset.tier || '', right = !unscoredRet && (t === 'right' || t === 'fine' || (!t && el.classList.contains('g')));
  // swing 5: today's tally (Duolingo's lesson count) on every right answer, beside the run
  const costEl = el.querySelector('.sc-cost'), m = costEl && /^\+([\d.]+) BB/.exec(costEl.textContent.trim());
  const tally = unscoredRet ? { r: 0, n: 0, bb: 0 } : noteTally(right, m ? +m[1] : 0);
  if (right) { notePractice(); SFX.play('right'); } /* v118 sound on a right answer; v117: the streak is earned (SPEC 2026-12-17): a day counts only with a spot right */
  const tierEl = el.querySelector('.sc-tier');
  const put = (h) => tierEl ? tierEl.insertAdjacentHTML('beforeend', h) : el.insertAdjacentHTML('afterend', `<p class="sc-run-line">${h}</p>`); // old verdict chips keep their own text
  if (!card.querySelector('.sc-streak') && !own && !unscoredRet) {
    let n = 0; try { n = right ? (+sessionStorage.getItem(RUN_KEY) || 0) + 1 : 0; sessionStorage.setItem(RUN_KEY, String(n)); } catch { /* none */ }
    if (n >= 2) put(streakChip(n));
  }
  if (right && tally.r >= 2) { // a count of right answers (Duolingo's XP), not an accuracy grade
    const chip = card.querySelector('.sc-streak'), found = Math.round(tally.bb || 0), txt = found >= 1 ? `${tally.r} right · +${found} BB today` : `${tally.r} right today`; // v101: one line in the banner (74 wrapped)
    if (chip) chip.insertAdjacentHTML('beforeend', ` <span class="sc-tally" data-tally="${tally.r}/${tally.n}">· ${txt}</span>`);
    else put(`<small class="sc-streak sc-tally-only"><span class="sc-tally" data-tally="${tally.r}/${tally.n}">${txt}</span></small>`);
  }
  // room under the card so it can reach the top of the screen: the old buttons scroll away and nothing hides under Next
  const sc = scrollerOf(card);
  if (sc) {
    let sp = out.querySelector(':scope > .reveal-room'); if (!sp) { sp = document.createElement('div'); sp.className = 'reveal-room'; sp.setAttribute('aria-hidden', 'true'); out.appendChild(sp); }
    sp.style.height = '0px';
    const view = sc === document.scrollingElement ? window.innerHeight : sc.clientHeight;
    const top = card.getBoundingClientRect().top - (sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top) + sc.scrollTop;
    const need = Math.ceil(top + view - sc.scrollHeight);
    sp.style.height = need > 0 ? `${need}px` : '0px';
  }
  const smooth = !(typeof navigator !== 'undefined' && navigator.webdriver) && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  card.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' });
}

// READING gap 4 (Duolingo's lesson end): practice days for a streak, and the summary tiles every session end leads with.
// Days come from every right answer (landReveal, v117 earned form) plus, once, the rating log's days, so table play and old practice count too.
const DAYS_KEY = 'pc-days-v1';
const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function loadDays() {
  try { const o = JSON.parse(localStorage.getItem(DAYS_KEY)); if (o && Array.isArray(o.days)) return o; } catch { /* fresh */ }
  const days = new Set();
  try { const r = JSON.parse(localStorage.getItem('pc-rating-v1')); (r && r.log || []).forEach(x => x.t && days.add(dayKey(x.t))); } catch { /* none */ }
  return { days: [...days].sort() };
}
export function notePractice(t = Date.now()) {
  try { const o = loadDays(), k = dayKey(t); if (!o.days.includes(k)) { o.days.push(k); o.days.sort(); if (o.days.length > 400) o.days.splice(0, o.days.length - 400); } localStorage.setItem(DAYS_KEY, JSON.stringify(o)); } catch { /* memory only */ }
}
export const practicedToday = (now = Date.now()) => loadDays().days.includes(dayKey(now)); // the Home flame lights
// the solving streak (GD-26, 2026-12-25): solved days in the run ending today (or yesterday, so a morning check still shows it). A week
// (Monday to Sunday) forgives 2 missed days by itself; a missed day adds nothing and nothing is shown or sold about it. Days step by
// calendar date, never by 24 hours, so a clock change can't skip one
const FREE_MISSES = 2;
const back = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12);
const monday = (d) => dayKey(back(d, (d.getDay() + 6) % 7).getTime());
export function streakDays(now = Date.now()) {
  const set = new Set(loadDays().days), first = [...set].sort()[0], missed = {}, d0 = new Date(now); let n = 0;
  if (!first) return 0;
  for (let i = 0; i < 4000; i++) {
    const d = back(d0, i), k = dayKey(d.getTime());
    if (k < first) break;
    if (set.has(k)) { n++; continue; }
    if (i === 0) continue; // today isn't missed yet
    const w = monday(d); if ((missed[w] = (missed[w] || 0) + 1) > FREE_MISSES) break;
  }
  return n;
}
// solved days since Monday: a count a missed day can't take away (GD-25)
export function weekDays(now = Date.now()) { const m = monday(new Date(now)), t = dayKey(now); return loadDays().days.filter(k => k >= m && k <= t).length; }
// tiles: accuracy (with a bar), the rating move, the streak. scoreAttrs/scoreText keep the old score line's hooks and words.
export function sessionTilesHTML({ right, n, rating = null, scoreText = '', scoreAttrs = '', count = false }) { // count: the tile counts up ("4 right today"), no percent
  if (!n) return '';
  const pct = Math.round((100 * right) / n), st = streakDays();
  const rt = rating && Number.isFinite(rating.to) ? `<div class="ss-tile" data-ss-rating><b>${Math.round(rating.to)}</b><span>Table Rating <em class="${rating.delta >= 0.5 ? 'up' : rating.delta <= -0.5 ? 'down' : ''}">${rating.delta >= 0.5 ? '▲ ' + Math.round(rating.delta) : rating.delta <= -0.5 ? '▼ ' + Math.round(-rating.delta) : 'no change'}</em></span></div>` : '';
  return `<div class="ss-tiles" data-session-tiles><div class="ss-tile ss-acc" data-ss-acc="${pct}"><b>${count ? right : pct + '%'}</b><span ${scoreAttrs}>${scoreText || `${right} of ${n} right`}</span>${count ? '' : `<i class="ss-bar" aria-hidden="true"><u style="width:${pct}%"></u></i>`}</div>`
    + `${rt}<div class="ss-tile" data-ss-streak="${st}"><b>${st}</b><span>day streak</span></div></div>`;
}

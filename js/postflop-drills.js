// Postflop drills from pre-solved heads-up spots (data/postflop-drills.json, built offline by
// tools/build-postflop-drills.js). Mixed into the preflop drill stream: after any "Next drill" tap
// there is a chance the next item is a postflop spot (interleaving, Rohrer & Taylor 2007).
// Ask first, reveal on tap (retrieval practice, Roediger & Karpicke 2006); the reveal prices every
// option in BB against the best one (specific feedback, Hattie & Timperley 2007). A missed spot
// comes back once, 3-4 items later, as a sibling spot (same street, facing and line; unscored), and the spot itself is due
// the next day through schedule.js (B-018; expanding gaps across days, Cepeda et al. 2006).
// Only the solver's best option is ever green.
const R = '23456789TJQKA', SG = { s: '♠', h: '♥', d: '♦', c: '♣' }, SI = { s: 0, h: 1, d: 2, c: 3 };
const LINE_NAMES = { 'BTN-BB-SRP': 'BTN opens, BB calls', 'CO-BB-SRP': 'CO opens, BB calls', 'SB-BB-SRP': 'SB opens, BB calls', 'BTN-BB-3BP': 'BTN opens, BB 3-bets, BTN calls' };
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
import { postflopLine } from './prior-action.js';
import { fadeLevel, hintBoxHTML, revealMethodHTML, wireHint, postflopParts, postflopExplain, postflopCardHTML, optName, landReveal } from './drill-coach.js';
import { rewardFor, rewardHTML } from './reward.js';
import * as SCH from './schedule.js';
import * as QZ from './quiz.js';
import { createSession, matchesFocus, leakLine } from './drill-plan.js';
import { setPreIntent } from './drills.js';
import { leakPlan, leakLabel, leakForPost, postflopProb, skillEstimate, targetDifficulty, diffWeight, pickWeighted, difficultyLine, progressLine, levelBefore, holdReview } from './skill.js';
const QK = 'pf-drill-q', MAX_GAP = 8; // at least one postflop item in every 9 so retrieval of postflop stays practiced
let streamN = 0, sinceQuiz = 0, SPOTS = null, installed = false, ctxRef = null, openPre = null, lastStreet = '', session = null, planned = null;

const loadQ = () => { try { return JSON.parse(localStorage.getItem(QK)) || { n: 0, q: [] }; } catch { return { n: 0, q: [] }; } };
const saveQ = (s) => { try { localStorage.setItem(QK, JSON.stringify(s)); } catch {} };
async function spots() {
  if (SPOTS) return SPOTS;
  try { SPOTS = (await (await fetch(new URL('../data/postflop-drills.json', import.meta.url))).json()).spots; } catch { SPOTS = []; }
  return SPOTS;
}
const card = (c) => `<div class="card s-${SI[c[1]]}"><span class="rk">${c[0] === 'T' ? '10' : c[0]}</span><span class="st">${SG[c[1]]}</span></div>`;
const bb = (x) => `${x >= 0 ? '' : '-'}${Math.abs(x).toFixed(1)} BB`;

// reviews run on the GLOBAL drill counter (history.drills.n), so a miss returns 2-3 items later in the
// whole stream and a long preflop run cannot pile up a postflop backlog
const G = () => ctxRef.H.history.drills.n;
const difOf = (x) => { const s = (SPOTS || []).find(y => y.id === x.id); return s ? 1 - Math.max(...s.mix) : null; };
const ready = (x) => x.due <= G() && !holdReview(ctxRef.H, x, difOf(x));
const isDue = (st) => st.q.some(ready);
const recent = []; // spot ids shown in this page load (siblings avoid them)
function siblingOf(all, o) {
  const c = all.filter(x => x.id !== o.id && x.street === o.street && !!x.facing === !!o.facing && !recent.includes(x.id));
  const same = c.filter(x => x.line === o.line && x.hero === o.hero), pool = same.length ? same : c;
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
}
function pick(all, st, plan0) {
  const H = ctxRef.H, pl = plan0 || { focus: false, reviewOK: true, focusInfo: null };
  if (pl.reviewOK) {
    const i = st.q.findIndex(ready);
    // B-018: the one in-session return is a sibling (same street, facing and line; another spot), unscored; none left: dropped
    if (i >= 0) { const it = st.q.splice(i, 1)[0]; const o = all.find(x => x.id === it.id); const s = o && siblingOf(all, o); if (s) return { s, box: 0, review: 'missed', ret: true, leak: leakForPost(leakPlan(H), s) }; }
    const cd = SCH.takeDue('post'); // across days: due items go before new ones
    if (cd) { const s = all.find(x => x.id === cd.id); if (s) return { s, box: 0, review: 'due', leak: leakForPost(leakPlan(H), s) }; }
  }
  const plan = leakPlan(H);
  const target = targetDifficulty(skillEstimate(H, null).skill);
  if (pl.focus) { // the top leak's street and facing; the street-alternation rule does not apply here
    const pool = all.filter(x => matchesFocus(pl.focusInfo, x));
    if (pool.length) { const s = pickWeighted(pool, (x) => diffWeight(1 - Math.max(...x.mix), target)); return { s, box: 0, review: null, leak: pl.focusInfo.leak }; }
  }
  // interleave: prefer a street different from the previous item; aim at the leak's street and difficulty
  let pool = all.filter(x => x.street !== lastStreet && !(pl.focusInfo && matchesFocus(pl.focusInfo, x) && !pl.focus));
  if (!pool.length) pool = all;
  const s = pickWeighted(pool, (x) => diffWeight(1 - Math.max(...x.mix), target) * (leakForPost(plan, x) ? 12 : 1));
  return { s, box: 0, review: null, leak: leakForPost(plan, s) };
}

async function show() {
  const all = await spots();
  if (!all.length) return openPre(ctxRef);
  const { openPanel, panelView, H } = ctxRef;
  const st = loadQ();
  const pl = planned; planned = null;
  const { s, box, review, leak, ret } = pick(all, st, pl); saveQ(st);
  lastStreet = s.street; recent.push(s.id); if (recent.length > 40) recent.shift();
  const best = s.mix.indexOf(Math.max(...s.mix)), evBest = Math.max(...s.ev);
  const where = s.hero === 'OOP' ? 'You act first' : s.facing ? `IP, facing a ${s.facing} BB bet` : 'IP, checked to you';
  const nm = { flop: 'Flop', turn: 'Turn', river: 'River' }[s.street];
  const lvl = fadeLevel(H);
  const ln = leakLine(H, { focus: !!pl?.focus && matchesFocus(pl.focusInfo, s), kind: 'post', type: 'postflop ' + s.street, leak, review: ret ? 'sibling' : review });
  openPanel('Drills', `<div class="drill" data-judgment="drill-postflop" data-dif="${(1 - Math.max(...s.mix)).toFixed(3)}" data-review="${review ? 1 : 0}" data-leak="${esc(ln.leak)}" data-why="${esc(ln.why)}" data-solver="best:${best},worst:${s.mix.indexOf(Math.min(...s.mix))}">
    <p class="drill-spot">${nm} · ${where} · pot ${s.pot} BB · stack ${s.stack} BB</p>
    ${postflopLine(s) ? `<p class="drill-line">${esc(postflopLine(s))}</p>` : ''}
    <p class="drill-leak small">${esc(ln.text)}</p>
    <div class="drill-board">${s.board.map(card).join('')}</div>
    <div class="drill-cards">${s.hand.map(card).join('')}</div>
    ${hintBoxHTML(postflopParts(s), lvl, H)}
    <div class="drill-acts">${s.opts.map((o, i) => `<button class="btn" data-i="${i}">${o}</button>`).join('')}</div>
    <div class="drill-out"></div>
    <p class="small dim drill-stats">${s.line ? `${LINE_NAMES[s.line] || s.line}, ${s.street} spot. ` : ''}Pick your play; the solver grades it in BB.</p></div>`);
  const body = panelView(), acts = body.querySelector('.drill-acts');
  wireHint(body);
  acts.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]'); if (!b || acts.dataset.done) return;
    acts.dataset.done = '1';
    const i = +b.dataset.i, f = s.mix[i], cost = evBest - s.ev[i];
    const [word, gc] = i === best || f >= 0.5 ? ['Best', 'g'] : f >= 0.15 ? ['Good', 'y'] : ['Mistake', 'r'];
    const ok = gc !== 'r';
    // B-018: one return per miss, as a sibling; the return is unscored (no drill stats, no reward) and never requeued; a missed
    // return is due tomorrow like any miss. A cross-day review ('due') is scored as usual.
    if (!ok && !ret) st.q.push({ id: s.id, box: 0, due: G() + 3 + Math.floor(Math.random() * 2) });
    if (!ret || !ok) SCH.record('post', s.id, ok, { id: s.id });
    const cur = loadQ(); cur.q = st.q; saveQ(cur);
    const typeKey = 'postflop ' + s.street, prior = H.typeAccuracy(typeKey), lvl0 = levelBefore(H, typeKey);
    if (!ret) H.recordDrill(ok, { n: 0, label: 'postflop', type: typeKey, where: s.facing > 0 ? `${s.street} facing a bet` : `${s.street} ${s.hero === 'OOP' ? 'acting first' : 'checked to'}` });
    H.history.drills.queue = (H.history.drills.queue || []).filter(x => x.label !== 'postflop'); H.save(); // postflop reviews live in the postflop queue
    const rwd = ret ? null : rewardFor({ correct: i === best, topFreq: s.mix[best], prior, now: H.typeAccuracy(typeKey), split: H.typeSplit(typeKey), review, label: typeKey }); // counts in drill stats; the dummy preflop-queue entry is ignored there
    acts.querySelectorAll('button').forEach((x, k) => { x.disabled = true; if (k === i) { x.classList.add('chosen'); if (gc === 'r') x.classList.add('chosen-wrong'); } if (k === best) x.classList.add('coach-pick'); });
    const sizes = s.opts.map((o, k) => (/[\d.]/.test(o) && !/all-in/i.test(o) && s.mix[k] >= 0.01) ? `${optName(o).toLowerCase()} ${o.match(/[\d.]+/)[0]} BB` : null).filter(Boolean);
    const mixLine = s.opts.map((o, k) => `${optName(o)} ${Math.round(s.mix[k] * 100)}%`).filter((_, k) => s.mix[k] >= 0.01).join('  ') + (sizes.length ? ` (${sizes.join(', ')})` : '');
    const evTable = `<table class="pf-ev"><thead><tr><th>Play</th><th>Mix</th><th>Value</th><th>vs best</th></tr></thead>${s.opts.map((o, k) => `<tr class="${k === best ? 'g' : ''}"><td>${o}</td><td>${Math.round(s.mix[k] * 100)}%</td><td>${bb(s.ev[k])}</td><td>${k === best ? 'best' : bb(s.ev[k] - evBest)}</td></tr>`).join('')}</table>
      <p class="small dim">Solver mix and expected value in BB, measured from folding now. ${esc(String(s.prov || '').replace(/\s*\(data\/[^)]*\)/g, '') || 'Ranges are approximate single raised pot ranges (Chen-score cutoffs).')}</p>`;
    const card = postflopCardHTML({ s, best, k: i, cost, word, gc }); // READING.md Wave 2: verdict -> you vs best -> why rows -> rule; the rest folded
    body.querySelector('.drill-out').innerHTML = card ? `${card}${rwd ? rewardHTML(rwd) : ''}${ok && !ret ? progressLine(H, typeKey, 'Postflop ' + s.street, lvl0) : ''}
      <details class="sc-extra" data-mix><summary>Solver mix and every option in BB</summary><p class="small">${nm} mix: ${mixLine}</p>${evTable}</details>
      <details class="sc-extra" data-method><summary>The method</summary>${revealMethodHTML(postflopParts(s), lvl)}</details>`
      : `<p><span class="grade ${gc}">${word}</span> ${nm} mix: ${mixLine}</p>
      <p>${cost < 0.05 ? 'Matches the best play.' : `Costs ${bb(cost)} against the best play.`}</p>
      ${revealMethodHTML(postflopParts(s), lvl)}
      <p class="cb-explain" data-coach="explain">${postflopExplain({ s, best, k: i, cost, bb })}</p>
      ${rwd ? rewardHTML(rwd) : ''}
      ${ok && !ret ? progressLine(H, typeKey, 'Postflop ' + s.street, lvl0) : ''}
      ${evTable}`;
    const nb = document.createElement('div'); nb.className = 'drill-next-bar';
    nb.innerHTML = '<button class="btn primary wide drill-next" data-pf="1">Next drill</button>';
    body.appendChild(nb);
    nb.querySelector('.drill-next').addEventListener('click', (ev) => { ev.stopPropagation(); advance(); });
    landReveal(body.querySelector('.drill-out'));
  });
}

// What the next item is: the session's quota rule (focus on the top leak, interleave the rest), with due reviews
// taking a mix slot. Sets `planned` for show() and, for preflop, the intent drills.js reads.
function wantPost() {
  if (!session) session = createSession(ctxRef.H, { spots: SPOTS });
  const p = planned = session.next();
  if (p.reviewOK && (isDue(loadQ()) || SCH.hasDue('post'))) { p.kind = 'post'; return true; }
  if (p.kind === 'post') return true;
  setPreIntent({ focus: p.focus, focusKey: p.focus ? p.focusInfo.preKey : null, avoidKey: !p.focus && p.focusInfo && !p.focusInfo.post ? p.focusInfo.preKey : null, allowReview: p.reviewOK });
  planned = null; return false;
}
// Only DUE quiz reviews are interleaved: a quiz item missed in this session, or due from an earlier day.
// There is no forced new-item slot (it stalled the frozen drill loop); new quiz practice is in the Quiz menu.
// Never two quiz items in a row.
function quizTurn() {
  streamN++;
  const t = sinceQuiz >= 1 && (QZ.inSessionDue(streamN) || (QZ.crossDayDue() && sinceQuiz >= 2));
  if (t) sinceQuiz = 0; else sinceQuiz++;
  return t;
}
function showQuizItem() { QZ.showQuiz(ctxRef, { title: 'Drills', moneyOnly: true, streamN: () => streamN, onNext: advance }); }
function advance() {
  if (quizTurn()) return showQuizItem();
  if (wantPost()) show(); else openPre(ctxRef);
}
export const currentSession = () => session;
// first item when Drills open: due items from earlier days go first (new items stay unlimited)
export async function startDrills(ctx, opts = {}) {
  ctxRef = ctx; streamN = 0; sinceQuiz = 1; planned = null;
  await spots();
  session = createSession(ctx.H, { spots: SPOTS, focus: opts.focus }); // "Drill this leak" may pass a focus; default = top leak by cost
  if (!session.focus && !SCH.hasDue('pre') && !SCH.hasDue('post') && SCH.hasDue('quiz')) return showQuizItem();
  if (SPOTS.length) { if (wantPost()) return show(); return openPre(ctx); }
  setPreIntent(null); openPre(ctx);
}

// Called from the drill menu entry each time drills open; the click hook is installed once.
export function installPostflopDrills(ctx, openDrills) {
  ctxRef = ctx; openPre = openDrills;
  if (installed) return; installed = true;
  spots(); // warm the cache
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('.drill-next');
    if (!b || b.dataset.pf || !b.dataset.drills) return; // only the 6-max Drills' own Next: Concepts and ClubWPT lessons keep theirs
    if (!SPOTS) return;
    if (quizTurn()) { e.stopImmediatePropagation(); e.preventDefault(); showQuizItem(); return; }
    if (wantPost()) { e.stopImmediatePropagation(); e.preventDefault(); show(); }
  }, true);
}

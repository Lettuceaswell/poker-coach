// HEAL W2-CLIMB (PLAN R6, B-231 a): the stage model. Where he is on the climb, computed from his own play (no quiz), and the
// flags every surface reads to decide what to show. getStage() and stageGates() are the only API the other lanes use.
//
// Stages (0-5) and their thresholds (T below; one place, tested by tools/heal/stage-test.js):
//   0 New            no hands played at either table (and no graded spot on record).
//   (2026-12-15) every exit also needs its exam: 1->2 exam 1, 2->3 exam 2, 3->4 exam 3 (js/exams.js, weekly check-ups).
//   1 Learning       under 300 hands, or clearly losing: the 95% range of his win rate is wholly below 0 (over at least
//                    30 hands with a known result). A bad night inside the noise is not "losing".
//   2 Steadying      300+ hands and not clearly losing.
//   3 Beating the loose table   stage 2, plus at least 1 ClubWPT leak fixed (closed) and a positive skill line on at least
//                    2 leak families: he beats the best one-button player on the same spots (10+ spots each), or the family
//                    is closed (a close already had to beat one button by 10 points).
//   4 Crushing it    stage 3, plus 3+ leaks fixed and the whole win-rate range above 0 (the edge is real, not a heater).
//   5 Aiming higher  manual opt-in (settings.aimHigher) from stage 4 only. Below 4 the opt-in waits.
// The skill line, closes and win rate are measured at ClubWPT (his real game, the one-button baseline lives there). Hands count
// from both tables. At the 6-max practice table the win rate is the 6-max one, leaks fixed are the 6-max closes, and there is no
// skill line, so 6-max play tops out at stage 2 on its own.
// Debug override (hidden settings row "Stage (test)", or window.__poker.stage.set(n)): settings.stageOverride 0-5 forces the
// stage everywhere; 'auto' or absent = computed.
import * as LEDGER from './ledger.js';
import * as CP from './club-post.js';
import * as LS from './leakstate.js';
import { STAGE_IDS, familyOf } from './club-post-leaks.js';
import { setStageSource } from './reason.js';
import * as EX from './exams.js';

export const T = {
  HANDS_STEADY: 300,   // stage 2 needs this many hands
  WR_MIN_HANDS: 30,    // a win-rate range is read only from this many hands with a known result
  SKILL_MIN_N: 10,     // a family's skill line counts from this many spots
  SKILL_FAMS: 2,       // stage 3: families with a positive skill line
  CLOSED_3: 1,         // stage 3: leaks fixed
  CLOSED_4: 3,         // stage 4: leaks fixed
};
export const NAMES = ['New', 'Learning', 'Steadying', 'Beating the loose table', 'Crushing it', 'Aiming higher'];
// what each stage opens (shown as "what unlocks next")
export const OPENS = [
  'your first leak',
  'Balanced answers and orbit reviews',
  'both answers with BB for each option',
  'thinking players',
  'tougher tables',
  '',
];

// the families of leak ids (light-call + over-fold are one decision type); the 7 leaks "fixed N of 7" counts
// v11-leaks: counted on the eight older types (STAGE_IDS). The two newer record types (big-hand-check, river-call) are shown as leaks and
// have drill spots (gauge v12-drills) but do not join the stage count: exits stay on the old seven until tools/score/v9/climb.js is re-run
// with nine and still passes (SPEC.md "v12-drills stage decision", gauge claim D8).
export const FAMILIES = [...new Set(STAGE_IDS.map(id => familyOf(id)[0]))];

// pure: the stage from its inputs. inp = {hands, wr:{n, lo, hi, per100}|null, closed, skillFams, aimHigher, override}
export function computeStage(inp) {
  const o = inp.override;
  if (o !== undefined && o !== null && o !== 'auto' && o !== '' && Number.isFinite(+o)) return Math.max(0, Math.min(5, Math.round(+o)));
  const hands = inp.hands || 0;
  if (!hands && !inp.graded) return 0; // a graded spot means he has played, even when the hand store was cleared
  const wr = inp.wr, sure = wr && wr.n >= T.WR_MIN_HANDS;
  const clearlyLosing = !!(sure && wr.hi < 0);
  const ex = inp.exams || 0; // PHASE-B (2026-12-15): each stage's exit also needs its exam (js/exams.js, from the weekly check-up)
  if (hands < T.HANDS_STEADY || clearlyLosing || ex < 1) return 1;
  if (!((inp.closed || 0) >= T.CLOSED_3 && (inp.skillFams || 0) >= T.SKILL_FAMS) || ex < 2) return 2;
  if (!((inp.closed || 0) >= T.CLOSED_4 && sure && wr.lo > 0) || ex < 3) return 3;
  return inp.aimHigher ? 5 : 4;
}

// ---- inputs from the stores (one source each: ledger.js, club-post.js, leakstate.js) ----
let settingsFn = () => { try { return (JSON.parse(globalThis.localStorage.getItem('poker-coach-v1')) || {}).settings || {}; } catch { return {}; } };
export function setSettings(fn) { settingsFn = fn; }
const club = () => settingsFn().table === 'clubwpt';
const beats = (g) => !!(g && g.base && g.you && g.you.n >= T.SKILL_MIN_N && g.you.k / g.you.n > g.base.k / g.base.n);
// per family: {fam, closed, skill:{you, base}|null, positive}
export function families() {
  const closed = new Set(CP.closed());
  return FAMILIES.map(fam => {
    const ids = familyOf(fam), isClosed = ids.some(id => closed.has(id));
    const g = ids.map(id => CP.chances(id).gate).find(x => x && x.base) || null; // one gate per family (it already spans the family)
    return { fam, ids, closed: isClosed, skill: g ? { you: g.you, base: g.base } : null, positive: isClosed || beats(g) };
  });
}
export function inputs() {
  const s = settingsFn(), scope = club() ? 'clubwpt' : 'six';
  const hands = LEDGER.handsPlayed('clubwpt') + LEDGER.handsPlayed('six');
  const sum = LEDGER.summary({ scope }), wr = sum.winrate;
  let closed, skillFams;
  if (scope === 'clubwpt') { CP.evaluate(); const f = families(); closed = f.filter(x => x.closed).length; skillFams = f.filter(x => x.positive).length; }
  else { closed = LS.closedList().length; skillFams = 0; }
  const cpN = Object.values(CP.data().ids || {}).reduce((a, L) => a + (L.n || 0), 0);
  let exams = 0; try { const o = JSON.parse(globalThis.localStorage.getItem('pc-checkup-v1')); exams = Object.keys(EX.passed((o && o.weeks) || {})).length; } catch { /* none */ }
  return { scope, hands, exams, graded: Math.max(sum.n, scope === 'clubwpt' ? cpN : 0), wr, closed, skillFams, aimHigher: s.aimHigher === true, override: s.stageOverride };
}
// -> {stage, name, inp, next:{stage, need, opens}|null, forced}
export function getStage() {
  const inp = inputs(), stage = computeStage(inp), auto = computeStage({ ...inp, override: null });
  return { stage, name: NAMES[stage], inp, next: nextStep(stage, inp), forced: stage !== auto };
}
setStageSource(() => getStage().stage); // HEAL W2-WIRE: reason.js (the Why's More fold, B-234) reads this stage, not its stub
// what the next stage needs, in his words (one short line), and what it opens
export function nextStep(stage, inp) {
  const wr = inp.wr, n = (x, w) => `${x} ${w}${x === 1 ? '' : 's'}`;
  switch (stage) {
    case 0: return { stage: 1, need: 'play your first hand', opens: OPENS[0] };
    case 1: {
      const left = Math.max(0, T.HANDS_STEADY - (inp.hands || 0));
      const parts = [left ? `${n(left, 'more hand')}, not losing big` : !(wr && wr.n >= T.WR_MIN_HANDS && wr.hi < 0) ? '' : 'stop losing big'];
      if ((inp.exams || 0) < 1) parts.push('pass exam 1 on a weekly check-up');
      const need = parts.filter(Boolean).join(' and ') || 'keep it up';
      return { stage: 2, need, opens: OPENS[1] };
    }
    case 2: {
      const parts = [];
      if ((inp.closed || 0) < T.CLOSED_3) parts.push('fix 1 leak');
      if ((inp.skillFams || 0) < T.SKILL_FAMS) parts.push(`beat one button on ${T.SKILL_FAMS} leaks (now ${inp.skillFams || 0})`);
      if ((inp.exams || 0) < 2) parts.push('pass exam 2');
      return { stage: 3, need: parts.join(' and ') || 'keep it up', opens: OPENS[2] };
    }
    case 3: {
      const parts = [];
      if ((inp.closed || 0) < T.CLOSED_4) parts.push(`fix ${T.CLOSED_4 - (inp.closed || 0)} more ${T.CLOSED_4 - (inp.closed || 0) === 1 ? 'leak' : 'leaks'}`);
      if (!(wr && wr.n >= T.WR_MIN_HANDS && wr.lo > 0)) parts.push('a win rate sure above 0');
      if ((inp.exams || 0) < 3) parts.push('pass exam 3');
      return { stage: 4, need: parts.join(' and '), opens: OPENS[3] };
    }
    case 4: return { stage: 5, need: 'turn on Aim higher in settings', opens: OPENS[4] };
    default: return null;
  }
}

// ---- the gates (B-231 a, B-248 a, B-233 hand-off). Every lane reads these flags; none re-derives the stage. ----
// stage 0-1: no Balanced mix lines, no Orbit math, no calibration, Concepts starts at the basics, plain glossary lines.
// stage 2:   Orbit review and calibration open as a dismissible card on home (never a panel over Next).
// stage 3+:  both answers with BB per option, bet sizes, range views, the deeper glossary line.
// stage 4-5: the "thinking players" entry.
export function stageGates(stage = getStage().stage) {
  return {
    stage,
    balancedMix: stage >= 2,          // Balanced mix lines ("Bet 84% · Check 16%") on answers and Why
    orbitReview: stage >= 2,          // the orbit review card (auto setting); never a panel over Next at any stage
    calibration: stage >= 2,          // calibration questions inside the orbit review (auto setting)
    orbitMath: stage >= 2,            // break-even / "90% range" math
    concepts: stage <= 1 ? 'basics' : 'all', // W2-CURRICULUM: concepts.js starts at the basics (not MDF) when 'basics'
    bothAnswers: stage >= 3,          // Balanced and vs this table side by side, with BB per option
    bbPerOption: stage >= 3,
    sizes: stage >= 3,                // bet sizes named per option
    rangeViews: stage >= 3,
    glossaryDepth: stage >= 3 ? 'deep' : 'plain',
    thinkingPlayers: stage >= 4,      // W3-DEPTH / CURRICULUM: the thinking-players entry (node lock to the pool)
    firstRun: stage === 0,            // the 3 orientation cards on home (until dismissed)
  };
}

// ---- the auto settings for Orbit review and Calibration (B-248): 'auto' follows the stage; true / false are his choice ----
export const orbitOn = (setting, stage = getStage().stage) => setting === true || (setting !== false && stageGates(stage).orbitReview);
export const calibOn = (setting, stage = getStage().stage) => setting === true || (setting !== false && stageGates(stage).calibration);

// ---- home's own small store: first-run cards dismissed, the pending orbit card ----
export const KEY = 'pc-climb-v1';
export function loadClimb() { try { const o = JSON.parse(globalThis.localStorage.getItem(KEY)); if (o && typeof o === 'object') return o; } catch { /* fresh */ } return {}; }
export function saveClimb(o) { try { globalThis.localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* memory only */ } }
export function patchClimb(p) { const o = { ...loadClimb(), ...p }; saveClimb(o); return o; }

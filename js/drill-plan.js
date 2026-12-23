// Drill planner (run 6, playtest 2026-11-30 note 1): drills aim at the TOP leak by cost.
// Deliberate practice (Ericsson, Krampe & Tesch-Romer 1993): practice the specific weakness with feedback, so
// 50-85% of every session's items sit on the focus leak (street + facing for postflop, the exact spot for preflop),
// starting with item 1 and also for a fresh profile. The rest interleave other spots (Rohrer & Taylor 2007) and due
// reviews; each non-focus item says why in one line. Pure functions of the history; callers: postflop-drills.js
// (Drills) and, next, Today (planDrills / createSession / leakLine).
import { leakPlan, leakLabel, isFresh, difficultyLine } from './skill.js';

export const FOCUS_MIN = 0.5, FOCUS_MAX = 0.85, FOCUS_P = 0.7, PRE_MIX_POST = 0.4, POST_MIX_PRE = 0.6;
const PRE_KEY = /^(UTG1|UTG|HJ|LJ|MP|CO|BTN|SB|BB) (first in|vs open|vs 3-bet)$/;
const POST_KEY = /^(flop|turn|river) (facing a bet|acting first|checked to|first to act)$/;

// The focus: the costliest leak (H.topLeaks order) that the drills can actually serve.
// spots: optional postflop spot list; a postflop leak needs at least one matching spot.
export function focusOf(H, spots = null) {
  for (const l of leakPlan(H).top) {
    const where = l.key.split('|')[0];
    if (l.post) {
      const m = POST_KEY.exec(where); if (!m) continue;
      const facing = m[2] === 'facing a bet';
      if (spots && !spots.some(s => s.street === m[1] && !!s.facing === facing)) continue;
      return { leak: l, key: l.key, post: true, street: m[1], facing, where };
    }
    if (PRE_KEY.test(where) && where !== 'BB first in') return { leak: l, key: l.key, post: false, preKey: where, where };
  }
  return null;
}
export const matchesFocus = (f, s) => !!f && f.post && s.street === f.street && !!s.facing === f.facing;

// Session state: how many items were served and how many were on the focus.
export function createSession(H, { focus, spots = null, rand = Math.random } = {}) {
  const f = focus === undefined ? focusOf(H, spots) : focus;
  const S = { focus: f, served: 0, focusServed: 0, sinceLast: 0, H, rand };
  S.next = () => nextItem(S);
  return S;
}

// Decide the next item: { focus, kind:'post'|'pre', reviewOK, reason, leakKey }. Quota rule: focus share of every
// prefix stays in [FOCUS_MIN, FOCUS_MAX] when the session has >= 2 items, and item 1 is always the focus.
export function nextItem(S, { maxGap = 8 } = {}) {
  const i = S.served, f = S.focus;
  let focus = false;
  if (f) {
    if (S.focusServed < Math.ceil(FOCUS_MIN * (i + 1))) focus = true;
    else if (S.focusServed + 1 > FOCUS_MAX * (i + 1)) focus = false;
    else focus = S.rand() < FOCUS_P;
  }
  // a due review may take a mix slot only when it keeps the focus share at or above the minimum
  const reviewOK = !f || (!focus && S.focusServed >= FOCUS_MIN * (i + 1));
  let kind;
  if (focus) kind = f.post ? 'post' : 'pre';
  else if (S.sinceLast >= maxGap) kind = 'post';
  else if (f) kind = S.rand() < (f.post ? 1 - POST_MIX_PRE : PRE_MIX_POST) ? 'post' : 'pre';
  else kind = S.rand() < 0.45 ? 'post' : 'pre';
  S.served++; if (focus) S.focusServed++;
  S.sinceLast = kind === 'post' ? 0 : S.sinceLast + 1;
  return { focus, kind, reviewOK, leakKey: focus ? f.key : '', focusInfo: f };
}

// A preview of n planned slots (kind + focus), for tests and for Today's plan screen.
export function planDrills(H, { focus, n = 10, spots = null, rand = Math.random } = {}) {
  const S = createSession(H, { focus, spots, rand }), out = [];
  for (let k = 0; k < n; k++) { const it = nextItem(S); out.push({ index: k, focus: it.focus, kind: it.kind, leakKey: it.leakKey }); }
  return { focus: S.focus, items: out, focusShare: out.filter(x => x.focus).length / (out.length || 1) };
}

// The one line shown on a drill item and its data attributes.
// info: { focus:bool, kind:'pre'|'post', type: skill type for the difficulty line, leak: leak this spot trains (a top leak) or null, review: null|'due'|'missed' }
export function leakLine(H, info) {
  const top = leakPlan(H).top;
  if (info.focus && info.leak) return { text: leakLabel(info.leak), leak: info.leak.key, why: '' };
  let why;
  if (info.review === 'due') why = 'Back from an earlier day';
  else if (info.review === 'missed') why = 'Missed earlier, back for another try';
  else if (info.review === 'sibling') why = 'Like a spot you missed earlier: practice, not scored'; // B-018 postflop return
  else if (info.leak) why = 'Next leak on your list';
  else if (!top.length) why = isFresh(H) ? 'New spot to find your level' : difficultyLine(H, info.type); // no leak on record: the level being served is the reason
  else if (isFresh(H)) why = 'New spot to find your level';
  else why = info.kind === 'post' ? 'Mixing in a postflop spot' : 'Mixing in a preflop spot';
  return { text: why, leak: info.leak ? info.leak.key : '', why };
}

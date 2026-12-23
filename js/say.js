// THE COACH'S ONE VOICE (2026-12-22, swarm R5 theme 2; Levi: "must fix, we've already taken swings at fixing this unsuccessfully").
// Root cause of the old reveals: about eight lines, each from its own logic, explained the pick against the RUNNER-UP, never what HE did
// against the pick. So a card could say "Big mistake" (his fold) and "either play is fine" (call or raise) at once.
// The rule here: one claim, about his play vs the best play, and a number is quoted only when it points the same way as the claim.
//   coachSay({ sp, D, chosenKey, tier, loss, next }) -> { title, icon, tone, cost, why, by, next }
//   by = which fact backs the sentence ('price' | 'later' | 'callers' | 'folds' | 'size' | 'value' (no single fact: says so)).
// tools/say-test.mjs re-checks every sentence against the stored numbers for every spot and every answer.
import { famOf, actOf, condOf } from './decider.js';
const pc = (x) => Math.round(x * 100);
const tenths = (x) => Math.round(x * 10);
const inTen = (x) => { const t = tenths(x); return t <= 0 ? 'almost none' : t >= 10 ? 'nearly all' : `${t} in 10`; };
const few = (x) => (tenths(x) >= 5 ? 'Only about half' : tenths(x) <= 0 ? 'Almost none of' : `Only ${tenths(x)} in 10 of`);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const size = (k) => { const v = +String(k).split(':')[1]; return Number.isFinite(v) ? v : null; };
const n1 = (x) => String(+(+x).toFixed(1));

export function whySentence({ F, facing, street, pickKey, chosenKey, pot, loss = 0 }) {
  const p = famOf(pickKey), c = famOf(chosenKey), same = p === c, win = F.win, need = F.need, river = street === 'river';
  const price = win != null && need != null ? { w: pc(win), n: pc(need) } : null, later = F.later ? F.later.laterBB : 0;
  if (facing) {
    if (p === 'f') {
      const extra = c === 'r' ? ' Raising only puts in more.' : '';
      if (price && price.w < price.n) return { by: 'price', why: `You win ${price.w}% of the time here. You need ${price.n}% to call.${extra}` };
      if (!river && later < 0) return { by: 'later', why: `You win often enough for this one bet, but more bets are coming and this hand can't pay them.${extra}` };
      return { by: 'value', why: c === 'r' ? 'Raising risks a lot of chips and gets called when you are beaten.' : loss >= 1 ? 'The price looks okay, but this hand keeps losing chips after the call.' : 'It is right at the price, and folding comes out a little ahead.' };
    }
    const priceOk = price && price.w > price.n;
    if (p === 'c') {
      if (c === 'r') {
        const R = F.vsRaise;
        if (R && R.worse < 0.5) return { by: 'callers', why: `${few(R.worse)} the hands that call your raise are worse than yours. Just calling keeps the weak ones in.` };
        if (R && R.worseFold >= 0.4) return { by: 'folds', why: `A raise scares off ${inTen(R.worseFold)} of the hands you beat. Just call and keep them in.` };
        return { by: 'value', why: 'Calling already does well here. A raise risks more chips and earns less.' };
      }
      if (priceOk) return { by: 'price', why: `You win ${price.w}% of the time and only need ${price.n}%.${c === 'f' ? ' Folding gives that away.' : ''}` };
      if (!river && later > 0) return { by: 'later', why: `You're a little short on price right now, but this hand wins extra when it improves.` };
      return { by: 'value', why: loss >= 1 ? 'This hand earns more by staying in than by folding.' : 'It is right at the price, and calling comes out a little ahead.' };
    }
    // pick = raise
    const R = F.vsRaise;
    if (same && pickKey !== chosenKey) return sizeWhy(pickKey, chosenKey, F);
    if (R && R.worse >= 0.5) return { by: 'callers', why: `${cap(inTen(R.worse))} of the hands that call your raise are worse than yours. Get the money in now.` };
    if (R && R.foldAll >= 0.5) return { by: 'folds', why: `Everyone folds about ${inTen(R.foldAll)}, so a raise often wins the pot right here.` };
    if (win != null && win >= 0.6) return { by: 'price', why: `You win ${pc(win)}% of the time. Put more money in while you're ahead.` };
    return { by: 'value', why: c === 'c' ? 'Calling is okay, but a raise earns more in this spot.' : 'This hand is worth playing, and a raise earns the most.' };
  }
  const V = F.vsCall;
  if (p === 'c') { // check
    if (V && V.worse < 0.5) return { by: 'callers', why: `If you bet, ${few(V.worse).toLowerCase()} the hands that call are worse than yours. ${river ? 'Check and turn them over.' : 'Check and see the next card free.'}` };
    if (V && V.worseFold >= 0.5) return { by: 'folds', why: `If you bet, ${inTen(V.worseFold)} of the hands you beat just fold. Checking keeps them in.` };
    return { by: 'value', why: 'A bet builds a big pot with a hand that can\'t handle a raise.' };
  }
  if (same && pickKey !== chosenKey) return sizeWhy(pickKey, chosenKey, F);
  if (V && V.worse >= 0.5) return { by: 'callers', why: `${cap(inTen(V.worse))} of the hands that call you are worse than yours. Bet and get paid.` };
  const b = V && size(V.bet) != null ? size(V.bet) : size(pickKey), must = b && pot ? b / (pot + b) : null;
  if (V && must != null && V.foldAll > must) return { by: 'folds', why: `Everyone folds about ${inTen(V.foldAll)}. A bet only needs ${inTen(must)} to make money.` };
  return { by: 'value', why: V && V.foldAll >= 0.2 && !river ? 'Some players fold now, and you can still improve when they don\'t.' : (loss >= 1 ? 'A bet earns more than checking here.' : 'A bet earns a little more than checking here.') };
}
function sizeWhy(pickKey, chosenKey, F) {
  const V = F.vsCall || F.vsRaise, value = V && V.worse >= 0.5;
  return { by: 'size', why: size(pickKey) > size(chosenKey) ? (value ? `Right idea, too small. ${cap(inTen(V.worse))} of the hands that call are worse than yours, so charge them more.` : 'Right idea, too small. The bigger one earns more here.')
    : 'Right idea, too big. The smaller one earns more here.' };
}
const label = (key, facing) => { const w = actOf(key, facing), v = size(key); return v != null && w !== 'check' ? `${w} ${n1(v)}` : w; };

// The change that would flip the answer, only when it is something he can see at the table and only on a clear spot.
export function changesIf(F, facing) {
  if (!F || F.close || !F.real || !F.tipped) return '';
  const x = (F.inputs || []).find(r => r.id === F.tipped.id); if (!x || !x.flips || x.id === 'hand' || !x.pickCF) return '';
  return `${cap(actOf(x.pickCF, facing))} instead if ${condOf(x)}.`;
}
export function coachSay({ F, facing, street, pickKey, chosenKey, tier, loss = 0, pot = null, atLeast = false, dep = '' }) {
  const same = famOf(pickKey) === famOf(chosenKey), exact = pickKey === chosenKey, pw = actOf(pickKey, facing), cw = actOf(chosenKey, facing);
  const w = whySentence({ F, facing, street, pickKey, chosenKey: tier === 'best' || tier === 'good' ? (exact ? pickKey : chosenKey) : chosenKey, pot, loss });
  const cost = loss >= 0.05 ? `−${n1(loss)} BB${atLeast ? ' or more' : ''}` : '';
  if (tier === 'mistake') return { icon: '✗', tone: loss >= 3 ? 'big' : 'miss', title: same ? `${cap(label(pickKey, facing))}, not ${n1(size(chosenKey))}` : `${cap(pw)}, don't ${cw}`, cost, ...w, next: changesIf(F, facing) };
  if (tier === 'close') return { icon: '≈', tone: 'close', title: dep ? 'Depends who you\'re up against' : 'Too close to call', cost: '', by: 'close',
    why: dep ? `${cap(cw)} is right ${dep}. As this table looks now, ${pw} is a little better.` : same ? `${n1(size(pickKey))} and ${n1(size(chosenKey))} BB come out about even. No points lost.` : `${cap(cw)} and ${pw} come out about even here. No points lost.`, next: '' };
  // right (or within a hair)
  if (exact) { const big = loss < 0.05; void big; return { icon: '✓', tone: 'right', title: `Right: ${label(pickKey, facing)}`, cost: '', ...w, next: changesIf(F, facing) }; }
  return { icon: '✓', tone: 'fine', title: 'Good enough', cost: '', by: 'fine', why: `${cap(label(chosenKey, facing))} and ${label(pickKey, facing)} are worth about the same here.`, next: '' };
}

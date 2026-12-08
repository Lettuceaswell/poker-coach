// Hand review: the vs-this-table answer as a bet-sizing lesson (Levi, 2026-12-06: "enough to tell me I was wrong, but not
// enough to teach me about proper bet sizing and what the inputs are. I can't see what the pot was").
// Pure (no DOM): takes one logged decision (history record with rec.br from the ClubWPT pool engine) and returns HTML.
// Parts: the spot (the inputs), every size the model scored for this spot, then what those numbers say about sizing.
// Numbers are the pool model's (our model of this table), never called exact; old records without the stored inputs degrade.
import { rankOf, suitOf, rankLabel, describe } from './cards.js';

const f1 = (x) => (Math.round(x * 10) / 10).toString();
const bb = (x) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(1)} BB`;
const keyAct = (k) => { if (k === 'fold') return { t: 'f', to: 0 }; if (k === 'check' || k === 'call') return { t: 'c', to: 0 }; const m = /^(?:bet|raise):([\d.]+)$/.exec(k || ''); return m ? { t: 'r', to: +m[1] } : { t: 'c', to: 0 }; };
const RANKW = ['twos', 'threes', 'fours', 'fives', 'sixes', 'sevens', 'eights', 'nines', 'tens', 'jacks', 'queens', 'kings', 'aces'];

// what the hand is, in table words
export function handWords(hero, board) {
  if (!hero || hero.length < 2 || !board || board.length < 3) return null;
  const hr = hero.map(rankOf), br = board.map(rankOf), top = Math.max(...br);
  const made = describe([...hero, ...board]);
  const pairR = hr.find(r => br.includes(r));
  if (hr[0] === hr[1] && !br.includes(hr[0])) return hr[0] > top ? `overpair (${RANKW[hr[0]]})` : `pocket ${RANKW[hr[0]]} under the board`;
  if (pairR != null && hr.filter(r => br.includes(r)).length === 1 && !/Two|Three|Straight|Flush|Full|Four/i.test(made)) {
    const kick = hr[0] === pairR ? hr[1] : hr[0];
    if (pairR === top) return `top pair, ${kick >= 9 ? 'good' : kick >= 6 ? 'medium' : 'weak'} kicker (${rankLabel(kick)})`;
    return pairR === [...new Set(br)].sort((a, b) => b - a)[1] ? 'second pair' : 'a low pair';
  }
  return made ? made.toLowerCase() : null;
}

// what the board offers draws to
export function boardWords(board) {
  if (!board || board.length < 3) return null;
  const suits = [0, 0, 0, 0]; for (const c of board) suits[suitOf(c)]++;
  const maxS = Math.max(...suits), rs = [...new Set(board.map(rankOf))].sort((a, b) => a - b);
  const paired = rs.length < board.length;
  let conn = 0; for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) if (rs[j] - rs[i] <= 2) conn++;
  const out = [];
  if (maxS >= 3) out.push(board.length === 3 ? 'three of a suit: a flush is already possible' : 'a flush is possible');
  else if (maxS === 2 && board.length < 5) out.push('two of a suit: flush draws');
  if (conn >= 1) out.push('connected cards: straight draws');
  if (paired) out.push('paired');
  const wet = maxS >= 2 && board.length < 5 || conn >= 1;
  return { text: out.length ? out.join(', ') : 'dry: few draws', wet };
}

// share of the pot a raise-to of `to` BB is, given the pot (incl. bets in front) and his call
const pctOf = (to, d) => Math.round(100 * (to - (d.curBB || 0)) / Math.max(0.01, (d.pot || 0) + (d.toCallBB || 0)));

export function sizeLessonHTML(d, cardsTxt = (c) => String(c)) {
  const b = d.br; if (!b) return '';
  const opts = (b.opts || []).map(o => ({ ...o, a: keyAct(o.k) }));
  const lab = (k, l) => l || (k === 'check' || k === 'call' || k === 'fold' ? k[0].toUpperCase() + k.slice(1) : String(k).replace(/^bet:/, 'Bet ').replace(/^raise:/, 'Raise to '));
  const pick = lab(b.pick, b.pickLabel), mine = lab(b.chosen, b.chosenLabel);
  const pA = keyAct(b.pick), cA = keyAct(b.chosen);
  const sizeOnly = pA.t === 'r' && cA.t === 'r' && b.pick !== b.chosen;
  const graded = d.gcls === 'r';
  const parts = [];

  // 1. the spot: the inputs a sizing decision starts from
  const spot = [];
  if (d.pot != null) spot.push(`<li><b>Pot</b> ${f1(d.pot)} BB${d.toCallBB ? ` (${f1(d.toCallBB)} BB to call)` : ''}</li>`);
  if (d.stackBB != null) spot.push(`<li><b>Behind</b> ${f1(d.stackBB)} BB, ${f1(d.stackBB / Math.max(0.5, d.pot || 1))}× the pot</li>`);
  if (d.players) spot.push(`<li><b>Players</b> ${d.players}${d.vs && d.vs.length ? ` (you vs ${d.vs.join(', ')})` : ''}</li>`);
  const hw = handWords(d.hero, d.board); if (hw) spot.push(`<li><b>Your hand</b> ${d.hero ? cardsTxt(d.hero) + ' ' : ''}${hw}</li>`);
  const bw = boardWords(d.board); if (bw) spot.push(`<li><b>Board</b> ${bw.text}</li>`);
  if (spot.length) parts.push(`<h4 class="sl-h">The spot</h4><ul class="sl-spot">${spot.join('')}</ul>`);

  // 2. every size the model scored
  if (opts.length) {
    const max = Math.max(...opts.map(o => o.bb)), min = Math.min(0, ...opts.map(o => o.bb));
    const rows = opts.map(o => {
      const isP = o.k === b.pick, isM = o.k === b.chosen;
      const pct = o.a.t === 'r' && d.pot != null ? ` <small>${pctOf(o.a.to, d)}%</small>` : '';
      const w = max > min ? Math.max(3, Math.round(100 * (o.bb - min) / (max - min))) : 50;
      return `<div class="sl-row${isP ? ' pick' : ''}${isM ? ' mine' : ''}"><span class="sl-l">${o.l}${pct}</span><span class="sl-bar"><i style="width:${w}%"></i></span><span class="sl-v">${bb(o.bb)}</span><span class="sl-tag">${isP ? 'pick' : ''}${isM ? (isP ? ' · you' : 'you') : ''}</span></div>`;
    }).join('');
    parts.push(`<h4 class="sl-h">Every size, scored vs this table <small>(our model: what each choice wins on average)</small></h4><div class="sl-rows">${rows}</div>`);
  } else {
    parts.push(`<p><em class="alab">vs this table (our model)</em> <b style="color:var(--go)">${pick}</b> ${bb(b.bestBB)} · you: ${mine} ${bb(b.chosenBB)}</p>`);
  }

  // 3. what it says about sizing. B-022: the sizing bullets only when he bet or raised; facing a bet or checking, the
  // bullets are the call/fold logic (price vs how often he wins), never "smaller wins more" under a call or a fold.
  const why = [];
  const hc = d.hclass;
  const betting = cA.t === 'r';
  if (!betting) {
    if (d.toCallBB > 0 && d.need != null) why.push(`Facing a bet: you put in ${f1(d.toCallBB)} BB to win a pot of ${f1((d.pot || 0) + d.toCallBB)} BB, so a call needs to win ${Math.round(d.need * 100)}% of the time${d.eq != null ? `; against the hands they play like this you win about ${Math.round(d.eq * 100)}%` : ''}.`);
    else if (!(d.toCallBB > 0) && pA.t === 'r') why.push(`Nobody has bet. The table pick bets: checking gives up what ${pick} wins against this table.`);
  }
  if (betting && d.size != null && d.sizePct != null && d.pot != null) why.push(`Size is the bet as a share of the pot: you bet ${f1(d.size)} into ${f1(d.pot + (d.toCallBB || 0))}, so ${d.sizePct}%.${pA.t === 'r' ? ` The pick, ${pick}, is ${pctOf(pA.to, d)}%.` : ''}`);
  const bets = opts.filter(o => o.a.t === 'r').sort((x, y) => x.a.to - y.a.to);
  if (betting && d.size != null && bets.length && d.size < bets[0].a.to - 0.05) why.push(`Your ${d.sizePct}% is smaller than any size the model scores, so it was scored as its nearest one (${bets[0].l}). Tiny bets let the hands you beat stay in for almost nothing.`);
  if (betting && bets.length >= 2) {
    const up = bets[bets.length - 1].bb > bets[0].bb + 0.3, down = bets[0].bb > bets[bets.length - 1].bb + 0.3;
    const best = bets.reduce((x, y) => (y.bb > x.bb ? y : x));
    const bluff = d.hclass === 'air';
    if (up && best === bets[bets.length - 1]) why.push(bluff ? 'Here the bigger the bet, the more it wins: the model expects big bets to fold out hands that a small bet would not.' : 'Here the bigger the bet, the more it wins: the model expects the players left to keep calling big bets with hands you beat. That is what a value bet wants.');
    else if (down && best === bets[0]) why.push(bluff ? 'Here smaller wins more: a small bet already gets most of the folds it is going to get, and the bigger bets risk more without buying many extra folds.' : 'Here smaller wins more: big bets fold out the hands you beat and get called mostly by better ones.');
    else if (best !== bets[0] && best !== bets[bets.length - 1]) why.push(`Here a middle size wins most: bigger starts folding out the hands you beat, smaller leaves money on the table.`);
  }
  if (betting && (hc === 'strong' || hc === 'monster')) why.push(`Your hand is ${hc === 'monster' ? 'very strong' : 'strong'}: you are betting for value, so size for the most calls by worse hands, not for folds.`);
  else if (betting && hc === 'air') why.push('Your hand has no pair: a bet here works as a bluff, so it only needs to be big enough to fold better hands.');
  if (betting && bw && bw.wet && (d.board || []).length < 5 && (hc === 'strong' || hc === 'monster' || hc === 'medium')) why.push('Draws are out there: a bigger bet makes them pay now instead of seeing the next card cheaply.');
  if (betting && d.stackBB != null && d.pot && d.stackBB / d.pot <= 4) why.push(`Only ${f1(d.stackBB / d.pot)}× the pot is behind: bigger bets now set up all-in by the river.`);
  const verdict = b.pick === b.chosen ? 'You made the table pick.'
    : sizeOnly ? (graded ? `Right move, wrong size: about ${b.lossBB.toFixed(1)} BB given up.` : `Right move, different size: about ${b.lossBB.toFixed(1)} BB less on average${b.close ? '. The spot is close (the top sizes overlap), so it is not counted as a mistake' : ''}.`)
    : `The table pick is ${pick}; ${mine} is about ${b.lossBB.toFixed(1)} BB worse${graded ? '' : b.close ? ', not counted as a mistake (close spot)' : ''}.`;
  parts.push(`<h4 class="sl-h">What it says</h4><p class="sl-verdict">${verdict}</p>${why.length ? `<ul class="sl-why">${why.map(w => `<li>${w}</li>`).join('')}</ul>` : ''}`);
  if (betting || pA.t === 'r') parts.push('<p class="dim small">Sizing check, every bet: value or bluff? How wide do they call? Draws to charge? How much is behind?</p>');
  return `<div class="size-lesson">${parts.join('')}</div>`;
}

// HEAL W2-CLIMB (PLAN R1, B-077 / B-236 / B-226): ONE meaning per word. Every screen that shows one of these words takes its
// definition from here; a tap on the word (dotted underline) opens a small sheet with the plain line, and from stage 3 a deeper
// line. Opponent types also say how to spot each one at ClubWPT and what to do when unsure (B-236 a).
//   defineTerms(html, {stage})  -> the html with every glossary word wrapped (for other lanes' render functions)
//   defineIn(el, {stage})       -> the same on live DOM text (home uses it after painting)
//   installGlossary(getStage)   -> one tap handler for the whole page (works inside buttons: it captures the tap first)
// Words that do two jobs get one: "cards" = playing cards (drill flash cards are "practice cards"); "spot" = one choice after
// the flop; "medium" is for hands only (W1-HAND); "range" = hands only, a guess between two numbers is "between X and Y".
export const TERMS = {
  bb: { word: 'BB', match: ['BB'], cs: true,
    plain: 'Big blind. Amounts here are counted in big blinds: 1 BB is the size of the big blind, so 100 BB is a full stack (one buy-in).',
    deep: 'Counting in BB lets you compare any stake: 5 BB per 100 hands is the same skill at $0.05 or $2 blinds. The big blind is also a seat: the player two to the left of the button.' },
  'buy-in': { word: 'Buy-in', match: ['buy-ins', 'buy-in'],
    plain: 'One full stack: 100 BB. Losing "4 buy-ins per 100 hands" means losing 400 BB every 100 hands.',
    deep: 'Win rates swing a lot. Over 100 hands even a winning player can be down several buy-ins, so the range around your number matters more than the number.' },
  spot: { word: 'Spot', match: ['spots', 'spot'],
    plain: 'One choice after the flop: fold, check, call, bet or raise. Each graded spot is one choice the app checked.',
    deep: 'A spot is your hand, the board, the bet you face and who is in the pot. The same spot type (say, a flop bet into you) can have opposite right answers when your hand or the bettor changes.' },
  leak: { word: 'Leak', match: ['leaks', 'leak'],
    plain: 'A habit that loses you chips again and again in the same kind of spot. Fix it at the table and it counts as fixed.',
    deep: 'A leak is fixed when your latest table spots of that kind are mostly right AND beat pressing one button on the same spots, and you still play them right a week later. It comes back if it costs you again.' },
  onebutton: { word: 'One button', match: ['one-button', 'one button'],
    plain: 'A player who always presses the same button (always fold, always call or always bet). If you only beat that player, you are not reading the spot yet.',
    deep: 'Your score is shown beside the best one-button player on the same spots. Folding everything can look like 70% right; beating that is the real skill.' },
  range: { word: 'Range', match: ['ranges', 'range'],
    plain: 'All the hands a player could have here, not just one hand. "Their range is wide" means they could have many hands.',
    deep: 'You beat a range, not a hand: count how often your hand wins against all the hands that would bet like this, then compare it with the price.' },
  balanced: { word: 'Balanced', match: ['Balanced'], cs: true,
    plain: 'The safe play that works against anyone, even a perfect player. It does not use what you know about this table.',
    deep: 'The solver\'s equilibrium: a mix no opponent can exploit. Against loose players the "vs this table" answer usually wins more; Balanced is the floor you fall back on.' },
  vstable: { word: 'vs this table', match: ['vs this table'],
    plain: 'The best play against loose players like the ones at your ClubWPT tables. It uses how they really play.',
    deep: 'A best response to the pool model (the mix of player types measured for ClubWPT). It wins more than Balanced against them, but a thinking opponent who adapts could punish it. Records for the two never mix.' },
  station: { word: 'Calling station', match: ['calling stations', 'calling station', 'stations', 'station'], type: true,
    plain: 'A player who calls almost every bet and rarely folds or raises.',
    spot: 'Limps in, calls raises, then calls your bets on every street and shows down weak pairs.',
    play: 'Bet your good hands for value, and bigger. Do not bluff them: they call.',
    deep: 'Stations fold too little, so bluffs lose and thin value bets win. When a station suddenly raises, believe it: they rarely raise without a strong hand.' },
  bigfish: { word: 'Big fish', match: ['big fish'], type: true,
    plain: 'A very loose player who plays most hands and loses a lot of chips.',
    spot: 'In almost every pot, calls with any two cards, shows down junk.',
    play: 'Play more pots against them with good hands and bet for value. Bluff them rarely.',
    deep: 'Big fish call too wide before the flop and too often after it, but they do fold some big bets on later streets. Value first; a bluff needs a scare card.' },
  maniac: { word: 'Maniac', match: ['maniacs', 'maniac'], type: true,
    plain: 'A player who bets and raises all the time, often with nothing.',
    spot: 'Raises before the flop most hands and bets every street when checked to.',
    play: 'Call down more with medium hands and let them keep betting. Raise your strong hands. Do not bluff them.',
    deep: 'A maniac\'s bets carry many bluffs, so your calling bar drops. The boundary: when a maniac checks and then raises, or bets very big on the river after you raise, they are less often bluffing.' },
  casual: { word: 'Casual', match: ['casual players', 'casual'], type: true,
    plain: 'A loose recreational player who plays too many hands but gives up when bet into.',
    spot: 'Limps and calls, then folds when you bet the turn and river.',
    play: 'Bet your good hands. Keep betting when they just call the flop; they fold weak hands later.',
    deep: 'Casual players fold the turn and river more than stations. Their big river bets are mostly strong: fold medium hands to them.' },
  reg: { word: 'Regular', match: ['regulars', 'Regular', 'regs', 'reg'], type: true,
    plain: 'A solid player who plays fewer hands and bets with a plan.',
    spot: 'Rarely limps, raises when they play, bets the flop often, folds weak hands to big bets.',
    play: 'Avoid big pots with medium hands against them. Value-bet thinner against the loose players instead.',
    deep: 'Regs are close to Balanced. The exploits that beat the loose players (no bluffs, thin value) are weaker against them; use the Balanced answer.' },
  nit: { word: 'Nit', match: ['nits', 'nit'], type: true,
    plain: 'A very tight, passive player who plays few hands and rarely raises.',
    spot: 'Folds most hands, limps or calls with strong ones, raises before the flop only with the very best.',
    play: 'Steal their blinds and fold to their raises. When a nit bets big, believe it.',
    deep: 'A nit who limps or calls holds a strong hand, and one who raises holds a monster. Their bets are value, so fold medium hands; bluff them when they check.' },
  unsure: { word: 'When unsure', match: ['when unsure', 'not sure who'], type: true,
    plain: 'If you cannot tell what kind of player bet, play them like a loose player who calls too much.',
    spot: 'Most players at loose ClubWPT tables call too much (about 6 in 10 are casual or stations).',
    play: 'Bet good hands for value, bluff less, and fold medium hands to big river bets from passive players.',
    deep: 'This default is right against the most common types. It is wrong against a maniac (call more) and a reg (closer to Balanced): change it once you have seen them bluff or raise.' },
  equity: { word: 'Chance to win', match: ['chance to win', 'equity'],
    plain: 'How often your hand wins by the end if nobody folds. 40% means you win about 4 times in 10.',
    deep: 'Equity is measured against their range (all the hands they could have), not one hand. Compare it with the price to decide a call.' },
  foldeq: { word: 'Fold equity', match: ['fold equity'],
    plain: 'The extra chips you win when your bet makes them fold.',
    deep: 'A bet wins two ways: they fold now, or you win at showdown. Against stations fold equity is near zero, so bluffs lose there.' },
  price: { word: 'Price', match: ['the price', 'price'],
    plain: 'What a call costs compared with what you can win. You pay 1 to win 3, so you must win at least 1 time in 4.',
    deep: 'Price needed = call / (pot after your call). Call when your chance to win beats it, unless more betting is coming that you cannot pay for.' },
  potodds: { word: 'Pot odds', match: ['pot odds'],
    plain: 'The price of a call: what you pay against what is in the pot.',
    deep: 'Pot odds 3 to 1 means you need to win 1 time in 4 (25%). Implied odds add the chips you can still win later.' },
  position: { word: 'Position', match: ['in position', 'out of position', 'position'],
    plain: 'Where you sit compared with the button. Acting last (on the button) is a big edge: you see what others do first.',
    deep: 'In position you control the pot size and get free cards; out of position, play fewer and stronger hands.' },
  outs: { word: 'Outs', match: ['outs'],
    plain: 'The cards still in the deck that make your hand. A flush draw has 9 outs.',
    deep: 'The 2/4 rule: outs x 2 = your rough % for one card, outs x 4 for two cards (flop to river, when no more bets come).' },
  mdf: { word: 'MDF', match: ['MDF'], cs: true,
    plain: 'Minimum defence: how often you must keep playing so a bluff cannot win every time. Only matters against players who bluff.',
    deep: 'MDF = pot / (pot + bet). Against a half-pot bet, continue 67% of the time. Loose players bluff too little, so fold more than MDF against them.' },
  spr: { word: 'SPR', match: ['SPR'], cs: true,
    plain: 'Stack-to-pot ratio: how many pots are left in the smaller stack. Low SPR = one pair can go all in.',
    deep: 'SPR under 3: top pair is usually good enough to stack off. Over 10: you need a stronger hand for a big pot.' },
  rake: { word: 'Rake', match: ['rake'],
    plain: 'The site\'s cut of each pot that sees a flop: 5% at ClubWPT, capped at a few BB.',
    deep: 'Rake makes small pots and loose calls cost more. It is why a play that is break-even without rake loses money with it.' },
  ev: { word: 'EV', match: ['EV'], cs: true,
    plain: 'Expected value: what a play wins or loses on average if you made it many times.',
    deep: 'EV is counted in BB here. A choice that is -2 BB EV loses 2 BB on average each time, even if it wins this hand.' },
  orbit: { word: 'Orbit', match: ['orbits', 'orbit'],
    plain: 'One full trip of the button around the table: one hand in every seat.',
    deep: 'An orbit costs you both blinds once, so a win rate is often read per orbit or per 100 hands.' },
};
// plain-word renames (B-226): words that must not do a second job on any screen we own
export const RENAMES = { 'flash cards': 'practice cards' };

const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// one regex for all words, longest first; case-sensitive words are matched by their exact case after the scan
const ALL = Object.entries(TERMS).flatMap(([k, t]) => t.match.map(m => ({ k, m, cs: !!t.cs }))).sort((a, b) => b.m.length - a.m.length);
const RE = new RegExp(`(?<![\\w-])(${ALL.map(x => reEsc(x.m)).join('|')})(?![\\w-])`, 'gi');
export function keyOf(text) {
  for (const x of ALL) if (x.cs ? text === x.m : text.toLowerCase() === x.m.toLowerCase()) return x.k;
  return null;
}
export const termHTML = (k, text) => `<span class="gl-term" data-term="${k}" role="button" tabindex="0">${esc(text)}</span>`;
// text (unescaped) -> html with terms wrapped
export function wrapText(text) {
  let out = '', i = 0;
  for (const m of String(text).matchAll(RE)) {
    const k = keyOf(m[0]); if (!k) continue;
    out += esc(text.slice(i, m.index)) + termHTML(k, m[0]); i = m.index + m[0].length;
  }
  return out + esc(text.slice(i));
}
// html -> html: only text between tags is touched; skips existing terms and [data-no-gl] / script / style / textarea blocks
const SKIP_TAG = /^<(script|style|textarea|select|option|svg)\b/i;
export function defineTerms(html) {
  const parts = String(html).split(/(<[^>]+>)/);
  let skip = 0; const stack = [];
  return parts.map(p => {
    if (!p) return p;
    if (p[0] === '<') {
      if (p[1] === '/') { const s = stack.pop(); if (s) skip--; return p; }
      if (/\/>$/.test(p) || /^<(br|img|input|hr|meta|link)\b/i.test(p)) return p;
      const sk = SKIP_TAG.test(p) || /class="[^"]*\bgl-term\b/.test(p) || /\bdata-no-gl\b/.test(p);
      stack.push(sk); if (sk) skip++;
      return p;
    }
    if (skip) return p;
    // the text is already escaped html: unescape the 4 entities, wrap, re-escape
    const raw = p.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    return RE.test(raw) ? (RE.lastIndex = 0, wrapText(raw)) : (RE.lastIndex = 0, p);
  }).join('');
}
// live DOM: wrap every glossary word in text nodes under el
export function defineIn(el) {
  if (!el || typeof document === 'undefined') return 0;
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => {
    const p = n.parentElement; if (!p || p.closest('.gl-term, [data-no-gl], script, style, textarea, select, svg')) return NodeFilter.FILTER_REJECT;
    RE.lastIndex = 0; return RE.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
  } });
  const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  for (const n of nodes) { RE.lastIndex = 0; const t = document.createElement('template'); t.innerHTML = wrapText(n.nodeValue); n.replaceWith(t.content); }
  RE.lastIndex = 0;
  return nodes.length;
}
// every glossary word in a plain text (for tests): [{k, text, index}]
export function findTerms(text) { RE.lastIndex = 0; return [...String(text).matchAll(RE)].map(m => ({ k: keyOf(m[0]), text: m[0], index: m.index })).filter(x => x.k); }

// the sheet: plain line always; the deeper line from stage 3 (stageGates.glossaryDepth); opponent types add spot + play
export function sheetHTML(k, stage = 1) {
  const t = TERMS[k]; if (!t) return '';
  const deep = stage >= 3 && t.deep;
  return `<div class="gl-w">${esc(t.word)}</div><p class="gl-p" data-gl-plain>${esc(t.plain)}</p>`
    + (t.spot ? `<p class="gl-x" data-gl-spot><b>How to spot:</b> ${esc(t.spot)}</p>` : '')
    + (t.play ? `<p class="gl-x" data-gl-play><b>What to do:</b> ${esc(t.play)}</p>` : '')
    + (t.type && k !== 'unsure' ? `<p class="gl-x gl-unsure" data-gl-unsure><b>Not sure who it is?</b> ${esc(TERMS.unsure.play)}</p>` : '')
    + (deep ? `<p class="gl-d" data-gl-deep>${esc(t.deep)}</p>` : '');
}
let installed = false;
export function installGlossary(getStage = () => 1) {
  if (installed || typeof document === 'undefined') return; installed = true;
  const open = (k) => {
    let sh = document.getElementById('glSheet'), bg = document.getElementById('glBg');
    if (!sh) {
      bg = document.createElement('div'); bg.id = 'glBg'; bg.className = 'gl-bg'; document.body.appendChild(bg);
      sh = document.createElement('div'); sh.id = 'glSheet'; sh.className = 'gl-sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); document.body.appendChild(sh);
      const close = () => { sh.classList.remove('on'); bg.classList.remove('on'); };
      bg.addEventListener('click', close);
      sh.addEventListener('click', (e) => { if (e.target.closest('[data-gl-close]')) close(); });
    }
    sh.dataset.term = k;
    sh.innerHTML = `${sheetHTML(k, getStage())}<button class="btn wide gl-ok" type="button" data-gl-close>Got it</button>`;
    sh.classList.add('on'); bg.classList.add('on');
  };
  const hit = (e) => { const t = e.target.closest && e.target.closest('.gl-term'); if (!t) return; e.preventDefault(); e.stopPropagation(); open(t.dataset.term); };
  document.addEventListener('click', hit, true); // capture: the tap opens the word, not the card it sits in
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.gl-term')) hit(e); }, true);
}

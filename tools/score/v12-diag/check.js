// Gauge v12-diag checker (claims.md: B N P G S W R X U).   node tools/score/v12-diag/check.js [--part bank|diag|serve|words|result|x|ui]
// Exit 0 when every claim passes, 1 otherwise. Node only except --part ui (a browser run through shots.mjs). About 1-2 minutes.
// The checker implements every wrong rule itself (claims.md "three misunderstandings of each gap"), from the question's given inputs only.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { ROOT, mods, plantLeaks, mul, LC, OF } from './lib.mjs';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; }, part = arg('--part', 'all'), on = (p) => part === 'all' || part === p;
let bad = 0; const out = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const D = await import('../../../js/diag.js').catch((e) => { console.log('NOTE js/diag.js not loadable: ' + String(e.message).split('\n')[0]); return null; });
const C = await import('../../../js/concepts.js'), CARDS = await import('../../../js/cards.js'), { M, SIZES } = C;
const need = (what, f) => (D && f(D) ? true : (out(false, `${what}: js/diag.js does not export it yet`), false));

const GAP_IDS = ['price', 'outs', 'multiway', 'bluff', 'range', 'plan'];
const MS = { price: ['price-ratio', 'price-left-out', 'price-defend'], outs: ['outs-suit', 'outs-twice', 'outs-times4'], multiway: ['mw-same', 'mw-add', 'mw-share'], bluff: ['bluff-flip', 'bluff-price', 'bluff-ratio'], range: ['range-one-hand', 'range-dead', 'range-one-rank'], plan: ['plan-flat', 'plan-one', 'plan-skip'] };
const CONCEPT = { price: 'potodds', outs: 'outs', multiway: 'multiway', bluff: 'alpha', range: 'combos', plan: 'spr' };
const LEAKS = { price: [LC, OF], outs: [LC, OF], multiway: ['club-post-mw-cbet', 'club-post-pot-control'], bluff: ['club-post-no-bluff-station', 'club-post-mw-cbet'], range: ['club-post-fold-river', 'club-post-call-maniac', 'club-post-river-call'], plan: ['club-post-thin-value', 'club-post-big-hand-check', 'club-post-pot-control'] };
const HABITS = { price: ['ft-draw', 'ft-weak-pair'], outs: ['ft-draw'], multiway: ['ft-behind'], bluff: ['ft-nothing', 'station-flop', 'station-later'], range: ['ft-raised', 'ft-top-big'], plan: ['ft-top-big', 'ft-big-hand'] };
const Q_PER_GAP = 5, HITS = 4, OPEN_MIN = 2, COOLDOWN_DAYS = 14, SLIP = 0.1, MC_SIMS = 20000;
const POTS = [6, 12, 18, 24, 30, 36], FR = { price: [1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4], bluff: [1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4], plan: [1 / 4, 1 / 3, 2 / 3, 3 / 4] }; /* ruling 3: plan gains 1/4 (the bank uses 1/4, 2/3 and 3/4; 1/3 and 1/2 make a wrong option equal a printed number or another option) */
const BANKP = path.join(ROOT, 'data/diag-bank.json');
const bank = fs.existsSync(BANKP) ? JSON.parse(fs.readFileSync(BANKP, 'utf8')) : null;
if (D && bank && D.setBank) D.setBank(bank);

// ---------- the checker's own implementation of every rule, from the given inputs only ----------
const pc = (x) => Math.round(100 * x), r1 = (x) => Math.round(x * 10) / 10;
const fmtOf = { price: (n) => `${n} percent`, bluff: (n) => `${n} percent`, outs: (n) => `${n} percent`, multiway: (n) => `${n} percent`, range: (n) => `${n} way${n === 1 ? '' : 's'}`, plan: (n) => `${n} BB` };
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
function unseenOf(cs) { const u = new Set(cs), r = []; for (let c = 0; c < 52; c++) if (!u.has(c)) r.push(c); return r; }
function recompute(kind, g) {
  if (kind === 'price' || kind === 'bluff') {
    const { P, B } = g, a = { P, B, 'P+B': P + B, 'P+2B': P + 2 * B };
    const right = kind === 'price' ? pc(M.potOdds(P, B)) : pc(M.alpha(P, B));
    const wrong = kind === 'price' ? { 'price-ratio': pc(B / P), 'price-left-out': pc(M.alpha(P, B)), 'price-defend': pc(M.mdf(P, B)) } : { 'bluff-flip': pc(M.mdf(P, B)), 'bluff-price': pc(M.potOdds(P, B)), 'bluff-ratio': pc(B / P) };
    return { right, wrong, allowed: [...Object.values(a), right, ...Object.values(wrong)], facts: {} };
  }
  if (kind === 'outs') {
    const hero = g.hero, board = g.board, seen = [...hero, ...board], un = unseenOf(seen), cat = (cs) => CARDS.category(CARDS.evalHand(cs));
    const noSuits = (cs) => cs.map((c, i) => (c >> 2) * 4 + (i % 4)); // a straight is read with the suits taken away (the evaluator returns the flush for a card that makes both)
    const F = un.filter(c => [5, 8].includes(cat([...seen, c]))), S = un.filter(c => cat(noSuits([...seen, c])) === 4);
    const both = F.filter(c => S.includes(c)), K = new Set([...F, ...S]).size, U = un.length, sOnly = S.filter(c => !F.includes(c)).length;
    const right = pc(K / U), wrong = { 'outs-suit': pc((13 + sOnly) / U), 'outs-twice': pc((F.length + S.length) / U), 'outs-times4': Math.min(99, 4 * K) };
    return { right, wrong, allowed: [F.length, S.length, both.length, K, U, right, ...Object.values(wrong)], facts: { made: cat(seen), F: F.length, S: S.length, both: both.length, U, board: board.length } };
  }
  if (kind === 'multiway') {
    const E1 = CARDS.equity(g.hero, g.board, 1, g.sims, mul(g.seed)), EN = CARDS.equity(g.hero, g.board, g.n, g.sims, mul(g.seed + 1));
    const right = pc(EN), wrong = { 'mw-same': pc(E1), 'mw-add': pc(1 - g.n * (1 - E1)), 'mw-share': pc(1 / (g.n + 1)) };
    return { right, wrong, allowed: [g.n, pc(E1), right, ...Object.values(wrong)], facts: {} };
  }
  if (kind === 'range') {
    const [X, Y] = g.ranks, un = unseenOf([...g.hero, ...g.board]), uX = un.filter(c => (c >> 2) === X).length, uY = un.filter(c => (c >> 2) === Y).length;
    const right = uX * uY, wrong = { 'range-one-hand': 1, 'range-dead': 16, 'range-one-rank': uX };
    return { right, wrong, allowed: [uX, uY, right, ...Object.values(wrong)], facts: { X, Y, distinct: X !== Y } };
  }
  const { P, S, f } = g, b1 = P * f, pot1 = P + 2 * b1, b2 = f * pot1, pot2 = pot1 + 2 * b2, b3 = f * pot2, T = b1 + b2 + b3;
  const right = r1(T), wrong = { 'plan-flat': r1(3 * b1), 'plan-one': r1(b1), 'plan-skip': r1(b1 + b2) };
  return { right, wrong, allowed: [P, S, b1, pot1, b2, pot2, b3, right, ...Object.values(wrong)], facts: { T, S, b1, b2, b3 } };
}
const stripCards = (t) => t.replace(/(?:10|[2-9TJQKA])[♠♥♦♣]/g, '');
const numsIn = (t) => (stripCards(t).match(/\d+(?:\.\d+)?/g) || []).map(Number);
const near = (a, t) => Math.abs(a - t) <= 0.051;

// ---------- ruling 3 helpers: arithmetic as shown (A), no echo of a printed number (E), variety (V) ----------
const num = '(\\d+(?:\\.\\d+)?)', R = (re, fl = '') => new RegExp(re.replace(/NUM/g, num), fl);
const c2 = (x) => Math.round(x * 100), tenthOf = (cents) => Math.floor(cents / 10 + 0.5) / 10;
const mult = (a) => Math.max(...Object.values(a.reduce((m, x) => (m[x] = (m[x] || 0) + 1, m), {})));
const rightOf = (q) => q.choices.find(c => c.ok).n, setOf = (q) => q.choices.map(c => c.n).sort((a, b) => a - b).join('/');
/* every sum, product and quotient an explanation shows must be true as shown; -> {n: statements found, bad: first failure or ''} */
function arith(g, q, r) {
  const t = q.explain, right = rightOf(q); let n = 0, bad = '';
  const fail = (m) => { if (!bad) bad = m; };
  for (const m of t.matchAll(R('NUM ÷ NUM = NUM percent', 'g'))) { n++; if (Math.abs(100 * +m[1] / +m[2] - +m[3]) > 0.5 + 1e-9 || +m[3] !== right) fail(`${m[0]} is not true as shown (or is not the right option ${right})`); }
  for (const m of t.matchAll(R('NUM × NUM = NUM', 'g'))) { n++; if (+m[1] * +m[2] !== +m[3] || +m[3] !== right) fail(`${m[0]} is not true as shown`); }
  for (const m of t.matchAll(R('NUM \\+ NUM \\+ NUM = NUM(?:, or NUM BB to the nearest tenth)?', 'g'))) {
    n++; const sum = c2(+m[1]) + c2(+m[2]) + c2(+m[3]), shown = c2(+m[4]);
    if (sum !== shown) fail(`${m[0]}: the terms sum to ${sum / 100}, the text shows ${m[4]}`);
    if (tenthOf(shown) !== right) fail(`${m[0]}: ${m[4]} does not round to the right option ${right}`);
    if (m[5] !== undefined && +m[5] !== right) fail(`${m[0]}: the tenth shown is not the right option`);
    if (c2(+m[1]) !== c2(r.facts.b1) || c2(+m[2]) !== c2(r.facts.b2) || c2(+m[3]) !== c2(r.facts.b3)) fail(`${m[0]}: a term differs from the recomputed bet`);
  }
  if (g === 'price') { const m = t.match(R('The pot with his bet is NUM BB\\. Your call makes it NUM BB')); if (m) { n++; if (c2(+m[1]) !== c2(q.given.P + q.given.B) || c2(+m[2]) !== c2(q.given.P + 2 * q.given.B)) fail(`${m[0]}: not P + B and P + 2B`); } }
  if (g === 'bluff') { const m = t.match(R('you win NUM BB\\. If he calls, you lose NUM BB\\. It breaks even when he folds NUM ÷ NUM')); if (m) { n++; if (+m[1] !== q.given.P || c2(+m[2]) !== c2(q.given.B) || c2(+m[3]) !== c2(q.given.B) || c2(+m[4]) !== c2(q.given.P + q.given.B)) fail(`${m[0]}: not P, B and P + B`); } }
  if (g === 'outs') { const m = t.match(R('NUM cards make your flush\\. NUM make your straight\\. NUM do both, so count them once\\. NUM of the NUM cards')); if (m) { n++; if (+m[1] + +m[2] - +m[3] !== +m[4] || +m[1] !== r.facts.F || +m[2] !== r.facts.S || +m[3] !== r.facts.both || +m[5] !== r.facts.U) fail(`${m[0]}: flush + straight - both is not the count`); } }
  return { n, bad };
}
/* how many different right answers and number sets the frozen pools can give a gap, so the most any one may repeat in the 10 is ceil(10 / that) */
const pool = {
  price: { v: new Set(FR.price.map(f => pc(M.potOdds(1, f)))).size, s: new Set(FR.price.map(f => pc(M.potOdds(1, f)))).size },
  bluff: { v: new Set(FR.bluff.map(f => pc(M.alpha(1, f)))).size, s: new Set(FR.bluff.map(f => pc(M.alpha(1, f)))).size },
  outs: { v: new Set([12, 15].flatMap(K => [46, 47].map(U => pc(K / U)))).size, s: 4 }, /* a flush draw sharing cards with a straight draw: K is 15 (open-ended) or 12 (gutshot), U is 47 or 46 */
  range: { v: new Set([2, 3, 4].flatMap(a => [2, 3, 4].filter(b => !(a === 4 && b === 4)).map(b => a * b))).size, s: [2, 3, 4].flatMap(a => [2, 3, 4].filter(b => !(a === 4 && b === 4)).map(b => a * b + ':' + a)).filter((x, i, arr) => arr.indexOf(x) === i).length }, /* 2 to 4 cards of each rank left; 16 is the range-dead answer, fewer than 2 makes a wrong option equal another */
  multiway: { v: Infinity, s: Infinity }, plan: { v: Infinity, s: Infinity },
};

// ---------- B + N: the bank ----------
if (on('bank')) {
  out(!!bank && bank.v === 1 && same(Object.keys(bank.gaps || {}), GAP_IDS), `B data/diag-bank.json exists with the six gaps (${bank ? Object.keys(bank.gaps || {}).join(', ') : 'missing'})`);
  if (bank) {
    let builtOk = false, why = '';
    try { const B = await import('../../build-diag-bank.js'); builtOk = JSON.stringify(B.build()) === JSON.stringify(JSON.parse(fs.readFileSync(BANKP, 'utf8'))); if (!builtOk) why = 'build() differs from the stored file'; } catch (e) { why = String(e.message).split('\n')[0]; }
    out(builtOk, `B build() from tools/build-diag-bank.js equals the stored bank ${builtOk ? '' : '- ' + why}`);
    const G = D && D.GAPS;
    for (const g of GAP_IDS) {
      const qs = (bank.gaps || {})[g] || [], ids = new Set(qs.map(q => q.id)), gv = new Set(qs.map(q => JSON.stringify(q.given)));
      let okQ = qs.length >= 8 && ids.size === qs.length && gv.size === qs.length && qs.every(q => q.gap === g), whyB = qs.length < 8 ? `${qs.length} questions` : '';
      for (const q of qs) {
        const ch = q.choices || [], oks = ch.filter(c => c.ok === true), ms = ch.filter(c => !c.ok).map(c => c.m);
        const shape = ch.length === 4 && oks.length === 1 && ms.length === 3 && same([...ms].sort(), [...MS[g]].sort()) && new Set(ch.map(c => c.label)).size === 4 && new Set(ch.map(c => c.n)).size === 4;
        if (!shape) { okQ = false; whyB = `${q.id}: choices ${JSON.stringify(ch.map(c => [c.label, c.m || 'ok']))}`; }
        if (G && G[g] && !MS[g].every(m => G[g].ms && G[g].ms[m] && typeof G[g].ms[m].says === 'string' && G[g].ms[m].says.length > 5)) { okQ = false; whyB = 'a misunderstanding has no sentence'; }
      }
      out(okQ, `B ${g}: ${qs.length} questions, 4 choices each (1 right, 3 wrong rules, one each), distinct labels and numbers ${okQ ? '' : '- ' + whyB}`);
      // N
      let okN = true, whyN = '', nn = 0;
      for (const q of qs) {
        const r = recompute(g, q.given), gv2 = q.given, f = gv2.f;
        const pools = g === 'price' || g === 'bluff' ? POTS.includes(gv2.P) && FR[g].some(x => Math.abs(x - f) < 1e-9) && SIZES.some(([x]) => Math.abs(x - f) < 1e-9) && gv2.B === Math.round(gv2.P * f * 100) / 100
          : g === 'plan' ? POTS.includes(gv2.P) && gv2.S === 100 && FR.plan.some(x => Math.abs(x - f) < 1e-9) && r.facts.T <= 100
          : g === 'multiway' ? gv2.n >= 2 && gv2.n <= 4 && gv2.sims === MC_SIMS && Number.isInteger(gv2.seed) && gv2.hero.length === 2 && gv2.board.length === 3
          : g === 'outs' ? [3, 4].includes(r.facts.board) && r.facts.made < 4 && r.facts.U === (r.facts.board === 3 ? 47 : 46) && r.facts.F >= 8 && r.facts.S >= 4 && r.facts.both >= 1
          : gv2.hero.length === 2 && [3, 4].includes(gv2.board.length) && r.facts.distinct;
        if (!pools) { okN = false; whyN = `${q.id}: given inputs outside the pools ${JSON.stringify(gv2)}`; }
        const all = [...gv2.hero || [], ...gv2.board || []]; if (all.length && new Set(all).size !== all.length) { okN = false; whyN = `${q.id}: repeated card`; }
        for (const c of q.choices) {
          const want = c.ok ? r.right : r.wrong[c.m];
          if (want === undefined || c.n !== want || c.label !== fmtOf[g](want)) { okN = false; whyN = `${q.id}: ${c.ok ? 'right' : c.m} shows ${c.label}/${c.n}, recomputed ${want}`; }
          nn++;
        }
        for (const [what, t] of [['question', q.q], ...q.choices.map(c => ['option', c.label]), ['explanation', q.explain]]) for (const x of numsIn(t)) if (!r.allowed.some(a => near(a, x))) { okN = false; whyN = `${q.id}: the ${what} writes ${x}, which is no given input or recomputed value ("${t.slice(0, 60)}")`; }
        if (g === 'multiway' && !r.allowed.every(a => a >= 1 && a <= 99 || a <= 4)) { okN = false; whyN = `${q.id}: a number off the 1..99 percent range`; }
      }
      {
        let okA = true, whyA = '', nA = 0, okE = true, whyE = '';
        for (const q of qs) {
          const r = recompute(g, q.given), a = arith(g, q, r); nA += a.n;
          if (a.bad) { okA = false; whyA = `${q.id}: ${a.bad}`; }
          if (g !== 'multiway' && g !== 'range' && a.n === 0) { okA = false; whyA = `${q.id}: no arithmetic statement found to check`; }
          const printed = numsIn(q.q);
          for (const c of q.choices) if (!c.ok && c.m !== 'mw-same' && printed.some(x => Math.abs(x - c.n) < 1e-9)) { okE = false; whyE = `${q.id}: the wrong option ${c.label} (${c.m}) equals a number the question prints (${printed.join(', ')})`; }
        }
        out(okA, `A ${g}: every sum, product and quotient the ${qs.length} explanations show is true as shown (${nA} statements; terms add up to the total shown, the total rounds to the right option) ${okA ? '' : '- ' + whyA}`);
        out(okE, `E ${g}: no wrong option equals a number its question prints (only mw-same, the printed heads-up chance repeated by definition, is exempt) ${okE ? '' : '- ' + whyE}`);
        const capV = Math.ceil(qs.length / Math.min(pool[g].v, qs.length)), capS = Math.ceil(qs.length / Math.min(pool[g].s, qs.length)), mv = mult(qs.map(rightOf)), ms = mult(qs.map(setOf));
        out(mv <= capV && ms <= capS, `V ${g}: no right answer repeats more than ${capV} times (the pools give ${pool[g].v === Infinity ? 'many' : pool[g].v} different ones) and no number set more than ${capS} (most repeated: ${mv} and ${ms})`);
      }
      out(okN, `N ${g}: every right and wrong number recomputed from the given inputs by the checker's own rules (${nn} choices), every number in the text is a given input or a recomputed value ${okN ? '' : '- ' + whyN}`);
    }
    const src = fs.readFileSync(path.join(ROOT, 'js/concepts.js'), 'utf8');
    out(/const POTS = \[6, 12, 18, 24, 30, 36\]/.test(src), 'N the pot pool the checker uses is the Concepts card pool (POTS in js/concepts.js)');
  }
}

// ---------- P, G: diagnosis ----------
const picksOf = (gap, seed, rule, salt) => {
  const qs = D.questionsFor(gap, seed), rnd = mul(seed * 7919 + GAP_IDS.indexOf(gap) * 131 + salt);
  return qs.map((q) => {
    const ch = q.choices, rand = () => ch[Math.floor(rnd() * ch.length)];
    if (rule.t === 'unsure') return 'unsure';
    let c;
    if (rule.t === 'guess') c = rand();
    else if (rule.t === 'knower') c = ch.find(x => x.ok);
    else if (rnd() < SLIP) c = rand();
    else c = rule.t === 'knowerslip' ? ch.find(x => x.ok) : gap === rule.gap ? ch.find(x => x.m === rule.m) : ch.find(x => x.ok);
    return c.ok ? 'ok' : c.m;
  });
};
if (on('diag') && need('P', (d) => d.questionsFor && d.diagnose && d.GAPS && bank)) {
  const qsOk = GAP_IDS.every(g => [1, 2, 3, 4, 5].every(s => { const q = D.questionsFor(g, s); return q.length === Q_PER_GAP && new Set(q.map(x => x.id)).size === Q_PER_GAP; }));
  out(qsOk, 'P questionsFor gives 5 distinct questions for every gap and seed');
  const sets = GAP_IDS.map(g => new Set([1, 2, 3, 4, 5].map(s => D.questionsFor(g, s).map(x => x.id).sort().join())).size);
  out(sets.every(n => n >= 2), `P the served sets differ from seed to seed (distinct sets per gap over seeds 1-5: ${sets.join(', ')})`);
  out(JSON.stringify(D.questionsFor('price', 3)) === JSON.stringify(D.questionsFor('price', 3)), 'P questionsFor is deterministic for a gap and seed');
  for (const g of GAP_IDS) for (const [mi, m] of MS[g].entries()) {
    const run = (seed) => { const res = GAP_IDS.map(h => D.diagnose(h, picksOf(h, seed, { t: 'holder', gap: g, m }, mi))); return res.every((r, i) => GAP_IDS[i] === g ? !!r && r.gap === g && r.m === m : r === null); };
    let k5 = 0; for (let s = 1; s <= 5; s++) if (run(s)) k5++;
    let k400 = 0; for (let s = 1; s <= 400; s++) if (run(s)) k400++;
    out(k5 >= 4 && k400 / 400 >= 0.9, `P holder of ${m}: diagnosed with ${g}/${m} and no other gap in ${k5} of 5 seeds, ${k400} of 400 runs (${(k400 / 4).toFixed(1)}%)`);
  }
  let kn = true, un = true, ks = 0;
  for (let s = 1; s <= 5; s++) { for (const g of GAP_IDS) { if (D.diagnose(g, picksOf(g, s, { t: 'knower' }, 0)) !== null) kn = false; if (D.diagnose(g, picksOf(g, s, { t: 'unsure' }, 0)) !== null) un = false; } if (GAP_IDS.every(g => D.diagnose(g, picksOf(g, s, { t: 'knowerslip' }, 3)) === null)) ks++; }
  out(kn, 'P the player who answers everything right gets no diagnosis on any gap (5 of 5 seeds)');
  out(un, 'P the player who taps "Not sure" on everything gets no diagnosis');
  out(ks >= 4, `G the right-answerer with ${SLIP * 100}% slips gets no diagnosis on any gap in ${ks} of 5 seeds`);
  for (const g of GAP_IDS) {
    let k5 = 0, k2000 = 0; for (let s = 1; s <= 5; s++) if (D.diagnose(g, picksOf(g, s, { t: 'guess' }, 9)) === null) k5++;
    for (let s = 1; s <= 2000; s++) if (D.diagnose(g, picksOf(g, s, { t: 'guess' }, 9)) === null) k2000++;
    out(k5 >= 4 && k2000 / 2000 >= 0.93, `G guesser on ${g}: no diagnosis in ${k5} of 5 seeds, ${k2000} of 2000 runs (${(k2000 / 20).toFixed(1)}%)`);
  }
  for (const g of GAP_IDS) {
    const qs = bank.gaps[g], Vr = new Set(qs.map(rightOf)).size, Vs = new Set(qs.map(setOf)).size, capR = Math.ceil(Q_PER_GAP / Vr), capS = Math.ceil(Q_PER_GAP / Vs); let okS = true, worst = 0;
    for (let seed = 1; seed <= 400; seed++) { const sv = D.questionsFor(g, seed); const a = mult(sv.map(rightOf)), b = mult(sv.map(setOf)); worst = Math.max(worst, a, b); if (a > capR || b > capS) okS = false; }
    out(okS, `V a served set of ${Q_PER_GAP} for ${g} repeats no right answer more than ${capR} times and no number set more than ${capS} (the bank has ${Vr} right answers and ${Vs} number sets; worst in 400 seeds ${worst})`);
  }
  const d5 = D.diagnose('price', ['ok', 'price-ratio', 'price-ratio', 'price-ratio', 'price-ratio']);
  out(!!d5 && d5.m === 'price-ratio' && d5.hits === 4 && D.diagnose('price', ['ok', 'ok', 'price-ratio', 'price-ratio', 'price-ratio']) === null && D.diagnose('price', ['price-ratio', 'price-ratio', 'price-ratio', 'price-ratio']) === null && D.diagnose('price', Array(6).fill('price-ratio')) === null, 'P the exact rule: 4 of 5 the same wrong rule diagnoses, 3 does not, fewer or more than 5 entries do not');
}

// ---------- S: the serve rule ----------
const T0 = 20000;
if (on('serve') && need('S', (d) => d.servable && d.symptomsOf && d.diagBlockHTML && d.GAPS)) {
  localStorage.clear();
  const sv = (leaks, habits = [], today = T0) => D.servable({ leaks, habits }, today);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  out(eq(sv([LC]), []) && eq(sv([OF]), []), 'S one open leak of a gap is not enough');
  out(eq(sv([LC, OF]), ['price', 'outs']), `S two open leaks of a gap serve it, ties in table order (${JSON.stringify(sv([LC, OF]))})`);
  out(eq(sv([LC], ['ft-draw']), []), 'S a habit under a leak already counted is the same symptom (no second count)');
  out(eq(sv([], ['ft-draw', 'ft-weak-pair']), ['price']), `S two habits whose parent leaks are not counted do count (${JSON.stringify(sv([], ['ft-draw', 'ft-weak-pair']))})`);
  out(eq(sv(['club-post-mw-cbet', 'club-post-pot-control']), ['multiway']), `S multiway (${JSON.stringify(sv(['club-post-mw-cbet', 'club-post-pot-control']))})`);
  out(eq(sv(['club-post-mw-cbet', 'club-post-pot-control', 'club-post-thin-value']), ['multiway', 'plan']), `S a leak counts in every gap that lists it, table order on a tie (${JSON.stringify(sv(['club-post-mw-cbet', 'club-post-pot-control', 'club-post-thin-value']))})`);
  out(eq(sv([LC, OF, 'club-post-no-bluff-station', 'club-post-mw-cbet'], ['ft-nothing']), ['bluff', 'price', 'outs']), `S the biggest count first (${JSON.stringify(sv([LC, OF, 'club-post-no-bluff-station', 'club-post-mw-cbet'], ['ft-nothing']))})`);
  out(eq(sv(['club-post-no-bluff-station'], ['station-flop']), []), 'S a station habit under its own leak is one symptom');
  C.saveDiag('price', { day: T0 - 13, kind: 'clear', right: 5 });
  out(sv([LC, OF], [], T0).every(g => g !== 'price') && sv([LC, OF], [], T0).includes('outs'), 'S an answered gap is skipped for 13 days and the next gap is still served');
  out(sv([LC, OF], [], T0 + 1).includes('price'), 'S an answered gap is served again at 14 days');
  localStorage.clear();
  const open = { leaks: [LC, OF], habits: [] }, none = { leaks: [LC], habits: [] }, html = D.diagBlockHTML(open, T0), htmlNone = D.diagBlockHTML(none, T0);
  out(htmlNone === '' && (html.match(/data-diag-start="/g) || []).length === 1 && /data-diag-start="price"/.test(html) && /data-diag\b/.test(html) && html.includes(D.GAPS.price.name), `S diagBlockHTML: '' when nothing is served, else one block with one button for the first gap and its name`);
  // the real recorder
  const m = await plantLeaks([LC, OF], { per: 45, seed: 1 }), CP = m.CP, sym = D.symptomsOf(CP), ids = CP.rankedLeaks().map(l => l.id);
  out(ids.includes(LC) && ids.includes(OF) && D.servable(sym, T0)[0] === 'price', `S real recorder: mistakes on light-call and over-fold open both leaks and serve price first (open ${ids.map(i => i.replace('club-post-', '')).join(', ')}; served ${JSON.stringify(D.servable(sym, T0))})`);
  const m1 = await plantLeaks([LC], { per: 90, seed: 2 }), sym1 = D.symptomsOf(m1.CP);
  out(m1.CP.rankedLeaks().some(l => l.id === LC) && !D.servable(sym1, T0).includes('price') && !D.servable(sym1, T0).includes('outs'), `S real recorder: light-call alone does not serve price or outs (served ${JSON.stringify(D.servable(sym1, T0))})`);
}

// ---------- W: words, R: result ----------
const JARGON = /\b(EV|GTO|MDF|SPR|NashConv|regret|equilibrium|solver|node|combos?|polari[sz]ed|ranges?|frequenc(y|ies)|exploit\w*|indifferent|equity|bluff-?catchers?|c-?bets?|barrels?|float\w*|value-?bets?|showdown value|pot odds|implied odds|outs|semi-?bluffs?|tilt\w*|variance|Balanced|vs this table)\b/i;
const VERDICT = /\b(cheat\w*|lazy|undisciplined|bad player|stupid|weak|emotional)\b/i;
const words = (s) => s.trim().split(/\s+/).length, sents = (t) => t.split(/(?<=[.!?])\s+/).filter(Boolean), plain = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const verdicts = (g) => ({ gap: D.verdict(g, ['ok', MS[g][1], MS[g][1], MS[g][1], MS[g][1]]), clear: D.verdict(g, ['ok', 'ok', 'ok', 'ok', MS[g][0]]), mixed: D.verdict(g, [MS[g][0], MS[g][1], MS[g][2], 'ok', 'unsure']) });
if (on('words') && need('W', (d) => d.GAPS && d.resultText && d.verdict && d.diagBlockHTML && bank)) {
  const T = []; const add = (tag, t, strict = false) => { if (t) T.push({ tag, t, strict }); };
  for (const g of GAP_IDS) {
    const G = D.GAPS[g]; add(g + ' name', G.name); add(g + ' line', G.line, true); add(g + ' intro', G.intro, true); add(g + ' link', G.link);
    for (const m of MS[g]) add(m, G.ms[m].says);
    for (const q of bank.gaps[g]) { add(q.id + ' q', q.q); add(q.id + ' explain', q.explain); for (const c of q.choices) add(q.id + ' option', c.label); }
    for (const [k, v] of Object.entries(verdicts(g))) { const r = D.resultText(g, v); add(`${g} result ${k} line`, r.line, true); add(`${g} result ${k} says`, r.says, true); add(`${g} result ${k} next`, r.next, true); }
    add(g + ' block', plain(D.diagBlockHTML({ leaks: LEAKS[g], habits: [] }, T0)), true);
  }
  let okW = true, why = '';
  for (const { tag, t, strict } of T) {
    for (const s of sents(t)) if (words(s) > 15) { okW = false; why = `${tag}: ${words(s)} words "${s}"`; }
    if (JARGON.test(t) || VERDICT.test(t) || /%/.test(t) || /\p{Extended_Pictographic}/u.test(t.replace(/[♠♥♦♣]/g, ''))) { okW = false; why = `${tag}: jargon, a verdict word, a % sign or an emoji in "${t}"`; }
    if (strict && /\b\d+ of \d+\b/.test(t)) { okW = false; why = `${tag}: "N of M" in "${t}"`; }
  }
  out(okW && T.length > 300, `W ${T.length} texts: at most 15 words a sentence, no jargon, no verdict word, no % sign, no emoji, reward wording counts up ${okW ? '' : '- ' + why}`);
  const says = GAP_IDS.flatMap(g => MS[g].map(m => D.GAPS[g].ms[m].says));
  out(new Set(says).size === 18, `W the 18 misunderstanding sentences are all different (${new Set(says).size})`);
}
if (on('result') && need('R', (d) => d.GAPS && d.resultText && d.resultHTML && d.verdict)) {
  let okR = true, why = '';
  for (const g of GAP_IDS) for (const [k, v] of Object.entries(verdicts(g))) {
    const r = D.resultText(g, v), html = D.resultHTML(g, v), links = html.match(/data-concept="[^"]+"/g) || [];
    if (v.kind !== k) { okR = false; why = `${g}/${k}: verdict kind ${v.kind}`; }
    if (!/^Next: /.test(r.next || '')) { okR = false; why = `${g}/${k}: next step "${r.next}"`; }
    if (!r.line || sents(r.line).length !== 1) { okR = false; why = `${g}/${k}: line is not one sentence "${r.line}"`; }
    if (k === 'gap' && (r.line !== D.GAPS[g].line || r.says !== D.GAPS[g].ms[v.m].says)) { okR = false; why = `${g}: the diagnosed result must name the gap and the rule`; }
    if (links.length !== 1 || links[0] !== `data-concept="${CONCEPT[g]}"` || !C.byId[CONCEPT[g]] || D.GAPS[g].concept !== CONCEPT[g]) { okR = false; why = `${g}/${k}: concept link ${JSON.stringify(links)}`; }
  }
  out(okR, `R every gap, three kinds (named, clear, mixed): one gap sentence, one "Next: " step, one [data-concept] button to its Concept card ${okR ? '' : '- ' + why}`);
  out(GAP_IDS.every(g => D.GAPS[g].intro && D.GAPS[g].link && LEAKS[g].every(x => (D.GAPS[g].leaks || []).includes(x)) && HABITS[g].every(x => (D.GAPS[g].habits || []).includes(x)) && D.GAPS[g].leaks.length === LEAKS[g].length && D.GAPS[g].habits.length === HABITS[g].length), 'R the surface leaks and habits of every gap are the table in claims.md');
}

// ---------- X: nothing else moves ----------
if (on('x') && need('X', (d) => d.GAPS)) {
  const BK = await import('../../../js/backup.js'); localStorage.clear();
  C.record('potodds', 'what', true, {}, 20000); const before = JSON.stringify(C.items()), mt = C.meter('potodds', 20001), ml = C.menuLine(20001);
  C.saveDiag('price', { day: 20001, kind: 'gap', m: 'price-ratio', right: 1 });
  out(JSON.stringify(C.items()) === before && C.meter('potodds', 20001) === mt && C.menuLine(20001) === ml && !!C.diagStore().price && C.diagStore().price.m === 'price-ratio', 'X saving a diagnosis leaves the memory items, meters and menu line as they were, and keeps the result');
  out(BK.storeHasPlay('pc-concepts-v1', JSON.stringify({ v: 1, items: {}, diag: { price: { day: 5 } } })) === true && BK.storeHasPlay('pc-concepts-v1', JSON.stringify({ v: 1, items: {} })) === false, 'X Back up: a Concepts store with only a diag key counts as play');
  const diff = (f) => { try { return execFileSync('git', ['diff', '--stat', 'origin/main', '--', f], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return 'git failed'; } };
  for (const f of ['js/exams.js', 'js/club-post.js', 'js/club-post-leaks.js', 'js/leakstate.js']) out(diff(f) === '', `X ${f} has no diff against origin/main`);
  { const d = (() => { try { return execFileSync('git', ['diff', 'origin/main', '--', 'sw.js'], { cwd: ROOT, encoding: 'utf8' }); } catch { return 'git failed'; } })().split('\n').filter(l => /^[-+][^-+]/.test(l)).map(l => l.replace(/'poker-coach-v\d+'/, "'V'").replace(/'js\/diag\.js', /g, '').replace(/'data\/diag-bank\.json', /g, ''));
    const minus = d.filter(l => l[0] === '-').map(l => l.slice(1)), plus = d.filter(l => l[0] === '+').map(l => l.slice(1));
    out(minus.length === plus.length && minus.every((l, i) => l === plus[i]), 'X sw.js has no diff, or only the CACHE bump and js/diag.js / data/diag-bank.json added to FILES (the overseer ship step)'); }
}

// ---------- U (and the whole-set half of X): the browser ----------
if (on('ui')) {
  try { const o = execFileSync('node', ['tools/score/v12-diag/shots.mjs'], { cwd: ROOT, encoding: 'utf8', timeout: 900000, stdio: 'pipe' }); console.log(o.split('\n').filter(x => /^  |^tools/.test(x)).join('\n')); out(true, 'U phone shots of the question and the result in two looks pass the reading rules; the whole set through the real card screen leaves the memory items alone; the result links open the Concept card; Back returns to the leaks screen'); }
  catch (e) { console.log(String(e.stdout || '').split('\n').slice(-30).join('\n')); out(false, 'U shots: ' + String(e.stdout || e.message).split('\n').filter(x => /BREAK|Error|error/.test(x)).slice(0, 4).join(' | ')); }
}
console.log(bad ? `\n${bad} claim line(s) FAILED` : '\nall claim lines passed'); process.exit(bad ? 1 : 0);

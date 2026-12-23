// HEAL W2-DECIDER gate: the Decider's reason / next-time / verdict lines (js/decider.js + js/reason.js), over every baked drill spot
// (data/postflop-club-drills.json, data/club-post-items.json, data/postflop-drills.json) and >= 300 seeded ClubWPT table decisions.
//   1. the reason names his hand class, never names an archetype other than the read, and its action word agrees with the pick
//   2. no banned phrase: "the green option", "bet thinner", "calls too much and rarely bluffs" over a fold, the BANNED_RE words,
//      "Both answers agree" when the sizes differ
//   3. every BB in the line equals its row (edge = pick - rival; verdict = pick - his row)
//   4. every next-time line agrees with the pick and its flip factor; an engine flip, re-asked with the flip applied (same seed),
//      changes the answer
// usage: node tools/heal/reason-test.js [--n 300] [--samples 48]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { reasonFor, diffLine, classNoun, actPhrase } from '../../js/reason.js';
import { famOf, actOf, NAMES } from '../../js/decider.js';
const realDraw = (h) => !!(h && (h.flushDraw || h.combo || /open-ended|double gutshot/.test(String(h.straightDraw || '') + ' ' + (h.draws || []).join(' ')))); // own copy: the gate must not trust the filter
// own copy of decider.js typeTrue (heal/W2-DECIDER/dropped-sample.md): a type the read did not consider, taught only in the direction
// that type is known for. vs a maniac: bet->check, raise->call, fold->call with a pair or real draw, call->raise with two pair+.
// vs a calling station / big fish: call->fold, call->raise with top pair+, raise->call, a bluff raise->fold, check->bet with one decent pair+.
const SK = ['nothing', 'draw', 'weak', 'medium', 'strong', 'veryStrong', 'monster'];
function typeTrueCopy(f, D) {
  const pf = famOf(D.pick.key), tf = famOf(f.toKey || f.to), si = SK.indexOf(D.hand.strength), pair = si >= 2;
  if (f.arch === 'maniac') return pf === 'r' ? tf === 'c' : pf === 'f' ? tf === 'c' && (pair || realDraw(D.hand)) : D.facing && tf === 'r' && si >= 5;
  if (f.arch === 'fish' || f.arch === 'bigfish') return pf === 'c' && D.facing ? tf === 'f' || (tf === 'r' && si >= 4) : pf === 'r' && D.facing ? tf === 'c' || (tf === 'f' && !pair) : pf === 'c' && tf === 'r' && si >= 3;
  return false;
}
import { loadRules } from '../../js/rules.js';
await loadRules();
import { whyDiff } from '../../js/answers.js';
import { brAnswer, BANNED_RE, READ_SHIFT, flipBar } from '../../js/postflop/poolbr.js';
import { seededDecision, spotFromGame } from '../run8-br-lib.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : d; };
const N = arg('--n', 300), SAMPLES = arg('--samples', 48);
const J = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
let checks = 0, bad = 0, filtered = 0; const fails = {};
const ok = (c, kind, msg) => { checks++; if (!c) { bad++; (fails[kind] ||= []).push(msg); } };
const r1 = (x) => Math.round(Math.abs(x) * 10) / 10;
const ARCH_RE = /\b(calling station|big fish|casual player|maniac|regular|passive player|loose player|very loose player)s?\b/gi;
const BAN = [/the green option/i, /bet thinner/i];

// ---- one reason, all checks. sd = Decider input, ctx = label for failures
function checkReason(sd, label, { chosenAll = true } = {}) {
  const r = reasonFor(sd), D = r.decider, line = r.line, first = line.split(/(?<=\.)\s(?=[A-Z])/)[0];
  // 1a hand class
  const st = D.hand.strength;
  const danger = (st === 'monster' || st === 'veryStrong') && /\((?:four|three) \w+s on board: |\(the paired board makes full houses|\(four to a straight on board: |\(strong on most boards, but here |\((?:any [\w ]+|[\dAKQJ, -]+) makes? a straight|\((?:\w+ of one suit on the board|a paired board|four to a straight on the board|a straight is possible)/.test(line); // L4: a weak monster names its board danger
  const named = danger || (st === 'nothing' ? /^No pair/.test(line) : st === 'draw' ? /draw|gutshot|ender/i.test(first) : (line.includes(`(${classNoun(st)})`) || line.includes(`(plays like ${classNoun(st)})`))); // a board-paired two pair says how it plays
  ok(named, 'hand-class', `${label}: ${st}: ${line}`);
  ok(!/the board plays/.test(line), 'hand-class', `${label}: "the board plays" while his high card counts: ${line}`);
  // 1b archetypes: only the read's own words
  const allowed = new Set();
  if (D.read) for (const w of [D.read.noun, D.read.words, NAMES[D.read.arch], NAMES[D.read.arch2]]) for (const m of String(w || '').matchAll(ARCH_RE)) allowed.add(m[1].toLowerCase());
  // Reasons v2 (L4): with the engine's facts, the read row's counterfactual type is named as a change ("if UTG is a maniac"), never as the read
  if (D.facts && D.readRow && D.readRow.cf) for (const m of String(D.readRow.cf).matchAll(ARCH_RE)) allowed.add(m[1].toLowerCase());
  if (D.facts && D.facts.real && D.facts.tipped && D.facts.tipped.id === 'reg') { allowed.add('regular'); allowed.add('loose player'); } // the table-of-regulars change, against this loose table
  if (D.facts && D.facts.close) for (const x of D.facts.inputs) if (x.real) { /* a close spot's tip names its stored change */
    if (x.id === 'reg') { allowed.add('regular'); allowed.add('loose player'); }
    if (x.id === 'read') for (const m of String(x.cf || '').matchAll(ARCH_RE)) allowed.add(m[1].toLowerCase());
  }
  for (const m of line.matchAll(ARCH_RE)) ok(allowed.has(m[1].toLowerCase()), 'archetype', `${label}: names "${m[1]}" but the read is ${D.read ? D.read.arch : 'none'}: ${line}`);
  // 1c action word agrees with the pick
  const act = /:\s([^:]+)\.$/.exec(first); const want = actPhrase(D, D.pick);
  ok(act && act[1] === want, 'action', `${label}: line says "${act && act[1]}", pick ${D.pick.key} -> "${want}": ${first}`);
  // 2 banned phrases
  for (const t of [line, r.next, r.verdict]) { for (const b of BAN) ok(!b.test(t), 'banned', `${label}: ${b}: ${t}`); ok(!BANNED_RE.test(t), 'banned', `${label}: ${BANNED_RE.exec(t)}: ${t}`); }
  ok(!(famOf(D.pick.key) === 'f' && /calls too much and rarely bluffs/i.test(line)), 'banned', `${label}: station line over a fold: ${line}`);
  // 3 BB in the line equals its row
  const opts = sd.options || sd.opts || [], row = (k) => opts.find(o => (o.key || o.k) === k);
  const m = /worth about ([\d.]+) BB more than/.exec(line);
  if (m) ok(D.rival && Math.abs(+m[1] - Math.abs(row(D.pick.key).bb - row(D.rival.key).bb)) < 0.06, 'bb', `${label}: line says ${m[1]} BB, rows ${row(D.pick.key).bb} - ${D.rival && row(D.rival.key).bb}: ${line}`);
  ok((line.replace(/[\d.]+ BB (deep|to call|still behind)/g, '').match(/\d BB/g) || []).length <= 1 || /raising to [\d.]+ BB|raise to [\d.]+ BB/.test(line), 'bb', `${label}: more than one BB number: ${line}`);
  if (chosenAll) for (const o of opts) { // the verdict for every choice he could make
    const k = o.key || o.k, v = reasonFor(sd, { chosen: k }).verdict;
    const loss = row(D.pick.key).bb - o.bb, vm = /about ([\d.]+) BB/.exec(v);
    if (k === D.pick.key) ok(/^Right/.test(v), 'verdict', `${label}: pick chosen but "${v}"`);
    else if (vm) ok(Math.abs(+vm[1] - Math.abs(loss)) < 0.06, 'bb', `${label}: verdict ${vm[1]} BB vs row loss ${loss.toFixed(2)} (${k}): ${v}`);
    if (k !== D.pick.key && !/^Fine|^Right/.test(v)) ok(v.toLowerCase().includes(actPhrase(D, { key: k, label: o.label }).split(' ')[0].replace(/^go$/, 'going').replace(/^bet$/, 'betting').replace(/^raise$/, 'raising').replace(/^call$/, 'calling').replace(/^fold$/, 'folding').replace(/^check$/, 'checking')), 'verdict', `${label}: verdict does not name his move ${k}: ${v}`);
    for (const b of BAN) ok(!b.test(v), 'banned', `${label}: ${v}`);
  }
  // 4 next-time line: pick, then the flip with a different action
  const nx = /→ ([^,.]+)(?:, unless (.+) \(then (\w[\w -]*)\)|, else (\w+))?\.$/.exec(r.next);
  const cond = /only if you have seen him fold, else check\.$/.test(r.next); // B-238: a bluff into a station carries its condition instead of a flip
  if (D.facts && D.facts.close) ok(/^Close: .+ and .+ are about even here/.test(r.next) && !/→| unless /.test(r.next), 'next', `${label}: close spot with a rule: ${r.next}`); /* SPEC 4: no DO, no BUT IF */
  else ok(nx && (nx[1].split(' ')[0] === actOf(D.pick.key, D.facing) || (nx[1] === 'go all-in' && /all-in/i.test(D.pick.label || '') && /^(bet|raise)$/.test(actOf(D.pick.key, D.facing)))), 'next', `${label}: next "${r.next}" vs pick ${D.pick.key}`);
  // a no-pair rule names the high card, board pair or not, so it never reads as "any no-pair hand"
  if (D.kind !== 'pre' && !(D.facts && D.facts.close) && D.hand && D.hand.strength === 'nothing' && /^\w+ high/i.test(D.hand.name || '')) ok(/ high,/.test(r.next), 'next', `${label}: no-pair rule without the high card: ${r.next}`);
  // the river has no later street; a multiway check's "then bet" boundary is a strong hand (rule multiway.strong-only)
  if (D.kind !== 'pre' && D.street === 'river') ok(!/pay you later|later bets/.test(line), 'river', `${label}: river reason talks about later streets: ${line}`);
  if (D.kind !== 'pre' && !D.facts && !D.facing && D.players >= 3 && famOf(D.pick.key) === 'c' && D.flip && D.flip.cue === 'hand') ok( /* with facts the engine's own hand flip is checked as backed below (a semi-bluff draw can be its flip) */ /top pair with a good kicker|two pair|straight|stronger hand/.test(D.flip.when) || ['strong', 'veryStrong', 'monster'].includes(D.flip.cls), 'next', `${label}: multiway check boundary below a strong hand: ${r.next}`);
  // the boundary must be true as a rule (overseer 2026-12-09; decider.js teachableFlip). cls = the hand the boundary talks about.
  if (D.kind !== 'pre') {
    // Reasons v2 (B-264/B-274): no BUT IF is right when no boundary survives the filter (a boundary that argues with the hand held,
    // e.g. a monster told "unless top pair or stronger (then bet)", is worse than none). Only then: D.flip is null.
    ok(cond || / unless .+ \(then /.test(r.next) || (!D.flip && !/ unless /.test(r.next)), 'boundary', `${label}: next-time rule without a boundary: ${r.next}`);
    // Reasons v2 (SPEC 3, L4): with facts the BUT IF is the engine's own flip on any input, so it is checked as BACKED (a stored row
    // that flips, to the family it names) instead of by the HEAL rule-of-thumb filters, which only apply to guessed boundaries
    if (D.flip && !cond && D.facts) {
      const fr = D.facts.inputs.find(x => x.id === D.flip.cue);
      ok(!!(fr && fr.flips && famOf(fr.pickCF) === famOf(D.flip.toKey || D.flip.to)), 'boundary', `${label}: BUT IF not backed by a stored flip: ${r.next}`);
    } else if (D.flip && !cond) {
      const cls = D.flip.cls || D.hand.strength, toR = /^(bet|raise)/.test(D.flip.to), pl = D.flip.cue === 'players' ? 3 : D.players;
      ok(!(toR && pl >= 3 && (cls === 'nothing' || (cls === 'draw' && !realDraw(D.hand)))), 'boundary', `${label}: no pair / small draw told to bet with 3+ players: ${r.next}`);
      ok(!(famOf(D.pick.key) === 'r' && /^(check|call)$/.test(D.flip.to) && (cls === 'veryStrong' || cls === 'monster')), 'boundary', `${label}: two pair / set or better told to check or call: ${r.next}`);
      ok(!(D.street === 'river' && /draw/.test(D.flip.when)), 'boundary', `${label}: draw boundary on the river: ${r.next}`);
      ok(!(D.flip.to === 'check' && pl >= 3 && ['strong', 'veryStrong', 'monster'].includes(cls)), 'boundary', `${label}: strong hand told to check multiway: ${r.next}`);
      if (D.flip.cue === 'read') ok(D.read && (D.read.arch === D.flip.arch || (D.read.arch2 === D.flip.arch && D.read.p2 >= 0.25) || typeTrueCopy(D.flip, D)), 'boundary', `${label}: flip to a type the read never considered (${D.read && D.read.arch} ${D.read && D.read.p}, 2nd ${D.read && D.read.arch2}): ${r.next}`);
      if (D.flip.cue === 'reg') ok((sd.reads || []).some(x => x.arch === 'reg' || (x.arch2 === 'reg' && x.p2 >= 0.25)), 'boundary', `${label}: "thinking regulars" with no regular in any read: ${r.next}`);
    }
    if (D.flipFiltered) filtered++;
  }
  if (cond) ok(D.decidedBy === 'bluff', 'next', `${label}: station condition on a non-bluff: ${r.next}`);
  else if (D.flip) {
    ok(nx && nx[3] && nx[3].split(' ')[0] !== actOf(D.pick.key, D.facing), 'next', `${label}: flip keeps the same action: ${r.next}`);
    ok(famOf(D.flip.toKey || D.flip.to) !== famOf(D.pick.key), 'next', `${label}: flip family = pick family: ${JSON.stringify(D.flip)}`);
  }
  return r;
}

// ---- baked drills and items
const drills = J('data/postflop-club-drills.json').spots, items = J('data/club-post-items.json').spots, six = J('data/postflop-drills.json').spots;
let nBaked = 0;
for (const s of drills) { checkReason({ ...s, answer: 'table' }, `drill ${s.seed ?? s.id ?? nBaked}`); nBaked++; }
for (const s of items) { checkReason({ ...s, answer: 'table' }, `item ${s.id}`); nBaked++; }
const keyOfOpt = (o, F) => { const t = String(o).toLowerCase(); if (t.startsWith('fold')) return 'fold'; if (t.startsWith('check')) return 'check'; if (t.startsWith('call')) return 'call'; const m = /([\d.]+)/.exec(t); return `${F ? 'raise' : 'bet'}:${m ? +m[1] : 'allin'}`; };
for (const s of six) {
  if (!Array.isArray(s.ev)) continue;
  const options = s.opts.map((o, i) => ({ key: keyOfOpt(o, s.facing), label: o, bb: s.ev[i] })), best = s.ev.indexOf(Math.max(...s.ev));
  checkReason({ street: s.street, hero: s.hand, board: s.board, pot: s.pot, toCall: s.facing || 0, nPlayers: 2, options, pick: options[best].key, answer: 'balanced', provenance: 'solved' }, `6max ${s.id}`); nBaked++;
}
console.log(`baked: ${nBaked} spots (${drills.length} drills, ${items.length} items, ${six.length} 6-max)`);

// ---- seeded table decisions (the live engine, flips on), engine flips re-asked
let nSeed = 0, engineFlips = 0, engineHeld = 0, ruleFlips = 0, noFlip = 0; const t0 = Date.now(), cue = {};
const O = { seed: 7, samples: SAMPLES, timeBudgetMs: 60000 };
for (let seed = 70000; nSeed < N && seed < 80000; seed++) {
  const d = seededDecision(seed, { seats: [2, 3, 4, 6, 8][seed % 5], street: ['flop', 'turn', 'river'][seed % 3] }); if (!d) continue;
  const sp = spotFromGame(d.game, d.hero);
  let res; try { res = brAnswer(sp, O); } catch (e) { continue; }
  nSeed++;
  const bb = sp.bb, H = (sp.history || []).filter(a => a.street === sp.street && a.type === 'raise' && a.seat !== sp.heroSeat);
  const sd = { street: sp.street, hero: sp.hero, board: sp.board, pot: sp.pot / bb, toCall: sp.toCall / bb, nPlayers: sp.live.length, options: res.options, pick: res.pick,
    reads: res.reads, bettor: H.length ? H[H.length - 1].seat : null, win: res.win, price: res.price, flips: res.flips, readSensitive: res.readSensitive, provenance: res.provenance, answer: 'table' };
  const r = checkReason(sd, `seed ${seed}`);
  ok(res.reason && res.reason.text === r.line, 'engine', `seed ${seed}: poolbr res.reason.text differs from reasonFor`);
  const F = r.decider.flip; cue[F ? F.cue : 'none'] = (cue[F ? F.cue : 'none'] || 0) + 1;
  if (!F) { noFlip++; continue; }
  if (F.source !== 'engine' || F.cue === 'reg') { ruleFlips++; continue; }
  // re-ask with the flip applied: the read swapped, or folds shifted; same seed and sample count as poolbr's own re-ask
  engineFlips++;
  const flipSamples = sp.street === 'river' ? SAMPLES : Math.max(64, Math.min(SAMPLES, 256));
  const base = { ...O, samples: flipSamples, robust: false, sensitivity: false, flips: false };
  let re;
  if (F.cue === 'read') re = brAnswer({ ...sp, reads: { ...(sp.reads || {}), [F.seat]: { archetype: F.arch, conf: 1 } } }, base);
  else re = brAnswer(sp, { ...base, foldShift: F.cue === 'foldMore' ? READ_SHIFT : -READ_SHIFT });
  const at = re.options.find(o => o.key === res.pick), top = re.options.reduce((a, o) => (o.bb > a.bb ? o : a));
  const changed = famOf(top.key) !== famOf(res.pick) && top.bb > (at ? at.bb : -Infinity) + flipBar(sp.pot / bb) - 1e-9;
  if (changed) engineHeld++;
  ok(changed, 'engine-flip', `seed ${seed}: ${F.cue} flip "${F.when}" -> ${F.to}, re-ask picks ${top.key} (${top.bb.toFixed(2)}) vs pick ${res.pick} (${at && at.bb.toFixed(2)})`);
}
console.log(`seeded: ${nSeed} decisions in ${Math.round((Date.now() - t0) / 1000)} s; flips: engine ${engineFlips} (${engineHeld} re-asked and changed), rule ${ruleFlips}, none ${noFlip}; by cue ${JSON.stringify(cue)}`);
ok(nSeed >= Math.min(N, 300), 'count', `only ${nSeed} seeded decisions`);
console.log(`boundaries changed by the teachable filter (or added where there was none): ${filtered} of ${nBaked + nSeed} postflop lines`);

// ---- "Both answers agree" only when the action AND the size agree (B-204)
{
  const A = (t, label, freq, to) => ({ t, label, freq, ...(to != null ? { to } : {}) });
  const cases = [
    [[A('r', 'Raise 2.5', 0.9, 2.5), A('f', 'Fold', 0.1)], [A('r', 'Raise 3', 0.9, 3), A('f', 'Fold', 0.1)], false],
    [[A('r', 'Raise 2.5', 0.9, 2.5), A('f', 'Fold', 0.1)], [A('r', 'Raise 2.5', 0.88, 2.5), A('f', 'Fold', 0.12)], true],
    [[A('c', 'Call', 1)], [A('c', 'Call', 0.6), A('f', 'Fold', 0.4)], false],
    [[A('f', 'Fold', 1)], [A('f', 'Fold', 0.95), A('c', 'Call', 0.05)], true],
  ];
  for (const [t, b, same] of cases) {
    const L = diffLine(t, b), W = whyDiff(t, b);
    ok(/Both answers agree/.test(L.text) === same && /Both answers agree/.test(W.text) === same, 'agree', `diffLine/whyDiff "${L.text}" / "${W.text}" (sizes/mix ${same ? 'agree' : 'differ'})`);
  }
}
// ---- B-257 hand recap and B-161 the orbit's worst priced decision
{
  const { handRecap, worstStep, withheldNote } = await import('../../js/reason.js');
  const rc = handRecap([{ street: 'flop', act: 'call', tier: 'mistake', lossBB: 14.6 }, { street: 'turn', act: 'call', tier: 'fine', lossBB: 0.4 }, { street: 'river', act: 'call', tier: 'mistake', lossBB: 34 }], -100);
  ok(/^Mistake: flop call −14\.6 BB avg \+1$/.test(rc.short) && /first mistake was the flop call/.test(rc.long) && /about 48\.6 BB on average/.test(rc.long), 'recap', `recap: ${JSON.stringify(rc)}`);
  const fine = handRecap([{ street: 'flop', act: 'call', tier: 'best', lossBB: 0 }], -100);
  ok(/cards/.test(fine.long), 'recap', `all-fine recap blames the cards: ${JSON.stringify(fine)}`);
  const w = worstStep([{ d: { br: { lossBB: 2 } } }, { d: { br: { lossBB: 7.5 } } }, { d: {} }], (d) => (d.br ? d.br.lossBB : null));
  ok(w && w.loss === 7.5, 'recap', 'worstStep picks the biggest BB loss');
  // B-205: a withheld answer says what to do by the price, never a bet when facing one
  ok(withheldNote({ toCall: 5, price: { eq: 0.1, need: 0.3 } }).act === 'fold' && withheldNote({ toCall: 5, price: { eq: 0.5, need: 0.3 } }).act === 'call' && withheldNote({ toCall: 0 }).act === 'check', 'withheld', 'withheldNote acts');
}
// ---- no banned phrase anywhere in the shipped text sources (the reveal fallbacks included)
for (const f of ['js/app.js', 'js/br-view.js', 'js/answers.js', 'js/explain.js', 'js/club-lessons-ui.js', 'js/club-post-ui.js', 'js/drill-coach.js', 'js/calib-coach.js', 'js/reason.js', 'js/decider.js', 'data/rules.json']) {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  ok(!/the green option/i.test(src) && !/bet thinner/i.test(src.replace(/\/\/[^\n]*/g, '')), 'banned', `${f} still carries a banned phrase`);
}

for (const [k, v] of Object.entries(fails)) { console.log(`FAIL ${k}: ${v.length}`); for (const x of v.slice(0, 6)) console.log('   ' + x); }
console.log(`reason-test: ${checks - bad}/${checks} checks passed`);
if (bad) process.exit(1);
console.log('PASS');

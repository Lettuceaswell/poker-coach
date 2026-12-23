// Reasons v2 lane L2 gate (research/reasons-v2/SPEC.md "What fixed means" 1-6, triage B-262..B-275): the drill reveal's words from
// the engine's stored facts. Pure node, ~5 s. Facts come from --facts <file> (L1's sample: {spots:[{id, facts}]} or a drills file
// with facts on its spots), else tools/reasons-v2/fixtures.json (hand-made to the contract).
// usage: node tools/reasons-v2/reveal-test.mjs [--facts research/reasons-v2/sample-facts.json]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { loadRules } from '../../js/rules.js';
await loadRules();
const { reasonFor, headHTML, ledgerHTML, lookAtHTML, ruleParts, decidesOf, rowWords } = await import('../../js/reason.js');
const { famOf, potBeforeBet, fracWords, handBackwards, hasDraw, condOf, prettyCards } = await import('../../js/decider.js');
const { readsLines, readsChipsHTML, bettorPos, bettorOf } = await import('../../js/drill-reads.js');
const { habitLine } = await import('../../js/club-post-leaks.js');
const PD = await import('../../js/club-post-drills.js');
const U = await import('../../js/club-lessons-ui.js');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (f) => JSON.parse(fs.readFileSync(path.isAbsolute(f) ? f : path.join(root, f), 'utf8'));
const ai = process.argv.indexOf('--facts'), factsFile = ai > 0 ? process.argv[ai + 1] : 'tools/reasons-v2/fixtures.json';
let n = 0, bad = 0; const fails = {};
const ok = (c, k, m) => { n++; if (!c) { bad++; (fails[k] ||= []).push(m); } };
const strip = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const pc = (x) => Math.round(x * 100);
const drills = J('data/postflop-club-drills.json').spots;
const byId = new Map(drills.map(s => [s.id, s]));
const FX = J(factsFile), fxSpots = (FX.spots || []).map(x => (x.facts && x.opts ? x : { ...byId.get(x.id), ...(x.spot || {}), facts: x.facts })).filter(s => s && s.opts && s.facts);
ok(fxSpots.length >= 6, 'input', `${factsFile}: ${fxSpots.length} spots with facts`);

// ---- 1-6 on every spot with facts
for (const sp of fxSpots) {
  const L = `#${sp.id}`, F = sp.facts;
  const r = reasonFor({ ...sp, answer: 'table' }, { chosen: sp.opts[sp.opts.length - 1].key }), D = r.decider;
  const head = strip(headHTML(r, { g: { label: 'Mistake', cls: 'r' }, follow: false })), led = strip(ledgerHTML(r)), all = `${r.line} ${r.next} ${head} ${led}`;
  // 1 the numbers that matter (B-262)
  if (sp.toCall > 0 && F.win != null && F.need != null) {
    const p1 = (x) => [`${pc(x)}%`, `${(Math.round(x * 1000) / 10).toFixed(1)}%`];
    ok((F.win < 0.005 ? r.line.includes('you win 0% (under 1 in 100)') : p1(F.win).some(w => r.line.includes(`you win about ${w}`))) && p1(F.need).some(w => r.line.includes(`you need ${w}`)), 'numbers', `${L}: win/need not both in the line: ${r.line}`);
    ok(/data-meter/.test(headHTML(r, {})) && p1(F.win).some(w => head.includes(w) || F.win < 0.005) && p1(F.need).some(w => head.includes(w)), 'numbers', `${L}: the meter misses win or need`);
  }
  if (!(sp.toCall > 0) && F.vsCall) ok(r.line.includes(`you beat ${pc(F.vsCall.worse)}%`) && (head.includes(`${pc(F.vsCall.better)}%`) || head.includes(`${pc(F.vsCall.worse)}%`)), 'numbers', `${L}: vsCall not shown: ${r.line}`);
  // every percent printed in the line is a stored fact
  const factText = (F.inputs || []).map(x => `${x.now} ${x.cf}`).join(' ');
  for (const m of r.line.matchAll(/(\d+(?:\.\d)?)%/g)) ok([F.win, F.need, F.vsCall && F.vsCall.worse, F.vsCall && F.vsCall.better, F.vsRaise && F.vsRaise.worse, F.vsRaise && F.vsRaise.better].filter(x => x != null).flatMap(x => [pc(x), Math.round(x * 1000) / 10]).concat([F.vsCall, F.vsRaise].filter(V => V && V.worse != null).map(V => 100 - pc(V.worse))).includes(+m[1]) /* L4 (s41): the better share prints as 100 minus the worse */ || factText.includes(`${m[1]}%`) || +m[1] === 1, 'numbers', `${L}: ${m[1]}% is not a stored fact: ${r.line}`);
  // 2/3 what decided it, and BUT IF only from the real flip
  const t = F.close ? null : (F.inputs || []).find(x => x.id === F.tipped), P = ruleParts(r.next);
  const realFlip = t && t.flips && famOf(t.pickCF) !== famOf(sp.pick) && D.flip;
  if (F.close) {
    ok(!P, 'close', `${L}: a close spot prints a DO rule: ${r.next}`);
    ok(/^Close:/.test(r.next) && / are about even \([\d.]+ BB\)/.test(r.line) && !/unless/.test(r.next), 'close', `${L}: close words missing: ${r.line} | ${r.next}`);
    ok(!/BUT IF|UNLESS|\bDO\b/.test(strip(headHTML(r, { g: { label: 'Best', cls: 'g' } }))), 'close', `${L}: close card shows DO/BUT IF`);
    ok(!/worth about [\d.]+ BB more/.test(r.line), 'close', `${L}: close line repeats the edge: ${r.line}`);
  } else if (realFlip) {
    ok(/It flips if/.test(r.line) && !/turns on|biggest factor/.test(r.line) && r.line.includes(rowWords(D, D.facts.tipped).cfW.replace(/^the stacks were [\d.]+ BB, (.*) deep$/, "the stacks were $1 deep")) && /data-tipped[^>]*data-input="|data-input="[^"]*"[^>]*data-tipped/.test(headHTML(r, {})) && /data-but-if[^>]*data-input="|data-input="[^"]*"[^>]*data-but-if/.test(headHTML(r, { g: { label: 'Best', cls: 'g' } })), 'tipped', `${L}: decides line misses the counterfactual: ${r.line}`);
    ok(P && P.unless === condOf(t) && famOf(P.then) === famOf(t.pickCF), 'tipped', `${L}: BUT IF is not the tipped flip: ${r.next}`);
  } else {
    ok(/Nothing nearby changes this/.test(r.line) && (!P || !P.unless), 'tipped', `${L}: no real flip but: ${r.line} | ${r.next}`);
  }
  // BUT IF never from an input that did not flip
  if (P && P.unless) ok((F.inputs || []).some(x => x.flips && condOf(x) === P.unless), 'tipped', `${L}: BUT IF "${P.unless}" is backed by no flip row`);
  // 5 the ledger: every input, an arrow each, the decider marked
  const shown = D.facts.inputs || [];
  for (const x of shown) ok(ledgerHTML(r).includes(`data-input="${x.id}"`) && led.includes(rowWords(D, x).nowW.slice(1)), 'ledger', `${L}: ledger misses ${x.id}`); /* L4: one plain line per input (its now words) */
  ok(realFlip ? (ledgerHTML(r).match(/data-decider/g) || []).length === 1 : !/data-decider/.test(ledgerHTML(r)), 'ledger', `${L}: decider mark`);
  ok(!/decides? it|decided it|tipped it/i.test(`${r.line} ${led} ${habitLine(sp.leak, { pick: 'x', decides: 'y' })}`), 'hooks', `${L}: an unhooked "decides it" phrase`);
  ok((ledgerHTML(r).match(/data-ledger-row data-input=/g) || []).length === shown.length, 'hooks', `${L}: ledger row hooks`);
  // 6 no template clause on a facts reveal
  ok(!/worse hands (rarely|still) (call|pay)|someone usually has you beat|gets called by stronger hands too|loose and passive\)|someone often has it/.test(all), 'template', `${L}: a template sentence survived: ${all.slice(0, 300)}`);
  // B-273 the bettor named is the engine's
  if (F.bettor && sp.toCall > 0) ok(bettorPos(sp) === F.bettor.pos && (r.line.includes(`${F.bettor.pos}'s`) || D.readDecides), 'bettor', `${L}: bettor ${bettorPos(sp)} vs facts ${F.bettor.pos}`);
  // B-269 amber only from a real read/fold flip
  for (const o of sp.opts) { const row = U.depFlipOf(F, sp.pick, o.key); if (row) ok(row.flips && famOf(row.pickCF) === famOf(o.key) && ['read', 'fold', 'reg'].includes(row.id), 'dep', `${L}: amber without a flip`); }
}

// ---- engine rows that argue with the hand are never a BUT IF (B-274), close and garbage facts never crash
const base = byId.get(0), flushDraw = drills.find(s => s.toCall > 0 && s.pick === 'call' && /flush draw/.test(s.reason || ''));
{
  const mk = (sp, inputs, tipped, extra = {}) => reasonFor({ ...sp, answer: 'table', facts: { v: 1, win: 0.3, need: 0.2, edgeBB: 3, close: false, inputs, tipped, bettor: null, ...extra } });
  const back = mk(base, [{ id: 'hand', now: 'two pair', cf: 'a weak pair', pickCF: 'call', flips: true, swingBB: 2, dir: 'pick' }], 'hand');
  ok(!ruleParts(back.next) || !ruleParts(back.next).unless, 'B-274', `weaker-hand flip to a more aggressive play became a BUT IF: ${back.next}`);
  if (flushDraw) { const nd = mk(flushDraw, [{ id: 'hand', now: 'a flush draw', cf: 'nothing', pickCF: 'fold', flips: true, swingBB: 2, dir: 'pick' }], 'hand'); ok(!/unless/.test(nd.next), 'B-274', `"nothing" BUT IF on a draw: ${nd.next}`); }
  for (const f of [{ v: 1 }, { v: 1, inputs: null, tipped: 'players' }, { v: 1, inputs: [{ id: 'bogus' }, null], tipped: 'bogus', win: 'x' }, { v: 1, close: true, inputs: [] }]) {
    let e = null; try { const r = reasonFor({ ...base, answer: 'table', facts: f }); headHTML(r, {}); ledgerHTML(r); } catch (x) { e = x; }
    ok(!e, 'crash', `facts ${JSON.stringify(f)} threw ${e && e.message}`);
  }
}

// ---- no facts (old records, the live table): every baked spot renders; AUTO bugs gone
let sizeChecked = 0;
for (const sp of drills) {
  const L = `#${sp.id}`; let r = null;
  try { r = reasonFor({ ...sp, answer: 'table' }); headHTML(r, { g: { label: 'Best', cls: 'g' } }); } catch (e) { ok(false, 'crash', `${L}: ${e.message}`); continue; }
  const D = r.decider, P = ruleParts(r.next), f = D.flip;
  // B-274: no BUT IF weaker than the hand held for a more aggressive play, no "nothing" on a draw
  if (f) ok(!handBackwards(f, D), 'B-274', `${L}: ${D.hand.strength} ${sp.pick}: ${r.next}`);
  ok(!(hasDraw(D.hand) && /unless you hold nothing/.test(r.next)), 'B-274', `${L}: "nothing" on a draw: ${r.next}`);
  // B-271 / B-272: the question and the reason name the same size, measured on the pot before the bet
  if (sp.toCall > 0) {
    const q = U.neutralPrompt(sp), m = /^A (bet of .+?|pot-size bet): (\d+)% of the pot before the bet/.exec(q);
    const w = m && (m[1] === 'pot-size bet' ? 'pot-size' : m[1]);
    if (m) { sizeChecked++; ok(r.line.includes(w) && (D.facts && D.facts.close ? !/→/.test(r.next) : r.next.includes(w)), 'B-272', `${L}: question "${m[1]}" vs reason: ${r.line} | ${r.next}`); ok(Math.abs(+m[2] - Math.round(100 * D.faceFrac)) <= 1, 'B-271', `${L}: question ${m[2]}% vs decider ${Math.round(100 * D.faceFrac)}%`); }
    const H = (sp._spot && sp._spot.history || []).filter(a => a.street === sp.street), li = H.map(a => a.type).lastIndexOf('raise');
    if (li >= 0 && H.slice(li + 1).some(a => a.type === 'call') && H.slice(0, li).every(a => a.type !== 'raise')) {
      const before = sp.pot - sp.toCall * (1 + H.slice(li + 1).filter(a => a.type === 'call').length);
      ok(Math.abs(potBeforeBet(sp) - before) < 0.06, 'B-271', `${L}: pot before ${potBeforeBet(sp)} vs ${before}`);
    }
  }
  // one scale: the NEXT TIME DO says the reason's own size
  if (P && /^bet /.test(P.act) && !/all-in/.test(P.act)) ok(r.line.includes(P.act.replace(/^bet /, '').replace(/ only if .*$/, '')), 'B-272', `${L}: DO "${P.act}" vs line ${r.line}`);
  // B-275: the LOOK AT chips make no claim
  ok(!/someone often has it/.test(lookAtHTML(sp)), 'B-275', `${L}: players chip claims`);
  // B-270: the unsure read is the read's own split, never "loose and passive" over a typed read
  const rl = readsLines(sp.reads || [], { compact: true, bettor: bettorPos(sp) }).join(' ') + strip(readsChipsHTML(sp.reads || [], (x) => x, { bettor: bettorPos(sp) }));
  ok(!/table average \(loose and passive\)/.test(rl), 'B-270', `${L}: ${rl}`);
  // B-273: a checked-to spot has no bettor; a facing spot's bettor bet on this street
  if (!(sp.toCall > 0)) ok(bettorPos(sp) == null && !/the bettor/.test(rl), 'B-273', `${L}: "(the bettor)" on a checked-to spot: ${rl}`);
  else { const b = bettorPos(sp), last = String(sp.line).split(/(?:Preflop|Flop|Turn|River):/).pop(); ok(!b || new RegExp(`\\b${b.replace('+', '\\+')} (bet|raised)`).test(last), 'B-273', `${L}: bettor ${b} did not bet this street: ${last}`); }
  // B-266: the habit line has no pool claim
  ok(!/loose players|call with worse|rarely bluff|has it most of the time|weak hands|real hand/i.test(habitLine(sp.leak, { pick: 'fold' })), 'B-266', `${L}: habit claim`);
}
ok(sizeChecked > 100, 'B-272', `only ${sizeChecked} facing spots had a sized question`);
ok(bettorOf('Preflop: UTG raised to 3 BB, you (BTN) called. Flop: UTG checked.') === null, 'B-273', 'a preflop raiser is not the flop bettor');
for (const [id, h] of Object.entries(PD.HINTS)) ok(!/loose players|calling stations do not|maniac bets with many weak|most river bets are real|these players call/i.test([h.idea, ...h.steps].join(' ')), 'B-266', `HINT ${id} keeps a pool slogan`);

for (const [k, v] of Object.entries(fails)) { console.log(`FAIL ${k} (${v.length})`); for (const m of v.slice(0, 6)) console.log('   ' + m); }
console.log(`reasons-v2 reveal-test: ${n - bad}/${n} pass (${fxSpots.length} facts spots from ${factsFile}, ${drills.length} stored spots)`);
process.exit(bad ? 1 : 0);

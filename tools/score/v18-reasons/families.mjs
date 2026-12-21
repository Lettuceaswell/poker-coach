// v18-reasons families A-D and G: mechanical checks over the EXPORTED SCREEN TEXT (export.mjs) plus stored facts
// (spot.facts, spot-truth.json, the option table). Nothing here calls the Decider or reads a reason's intermediate values.
//   import { scoreFamilies } from './families.mjs'  -> { rows, detail }
// Every regex below is part of the frozen gauge (README.md "What the checks read").
import { fam, VARIANTS } from './lib.mjs';
import { priceTruth, CLASS_ORDER } from './truth.mjs';

const POS = '(UTG\\+\\d|UTG|LJ|MP|HJ|CO|BTN|SB|BB)';
const pct = (x) => Math.round(100 * x);
const uniq = (a) => [...new Set(a)];
const vis = (g, key) => (g && g.hooks ? g.hooks.filter(h => h.vis && key in h.data) : []);

// ---- reading the screen ---------------------------------------------------------------------------------------------------
// the input a phrase names (an explicit data-input hook wins; else these keywords, in this order)
const INPUT_WORDS = [
  ['reg', /\bregulars?\b|\btable of regs?\b|\bregs\b/i],
  ['fold', /\bfolds? (more|less)\b|\bfold(ing)? (rate|more often|less often)\b|\bhow often (they|the table) folds?\b/i],
  ['read', /\b(calling station|station|maniac|nit|fish|casual|regular player|read (as|him)|re-?read|if (he|she|they)('s| is| are) (a|an)\b)/i],
  ['players', /\bplayers?\b|\bheads-up\b|\bcaller\b|\bcallers\b|\bovercall|\bmultiway\b|\bbehind you\b|\b\d-way\b/i],
  ['stack', /\bstacks?\b|\bSPR\b|\bchips behind\b|\bdeeper\b|\bshorter\b|\beffective\b/i],
  ['size', /\bbet size\b|\bsizing\b|\b(bigger|smaller|larger) bet\b|\bhalf the size\b|\b(bet|raise) (were|was) (bigger|smaller)\b|% of the pot\b/i],
  ['board', /\bflush card\b|\bstraight card\b|\bfour[- ]flush\b|\bfourth (heart|spade|club|diamond)\b|\bboard\b|\b(scary|blank) card\b|\bthe (turn|river) card\b/i],
  ['street', /\b(river|turn|flop)\b|\bcards? to come\b|\bno more cards\b/i],
  ['hand', /\byou hold\b|\byour hand\b|\bstronger\b|\bweaker\b|\bpair\b|\bkicker\b|\bflush\b|\bstraight\b|\bset\b|\btrips\b|\bnothing\b|\bdraw\b/i],
];
export function inputOf(text, hookInput) {
  if (hookInput) return hookInput;
  const t = String(text || '');
  if (/^\s*(if )?you (hold|have)\b/i.test(t)) return 'hand';
  for (const [id, re] of INPUT_WORDS) if (re.test(t)) return id;
  return null;
}
// BUT IF / UNLESS / OR IF clauses on the screen: { text, then, input }
export function butIfs(g) {
  const out = [], t = g.text || '';
  for (const m of t.matchAll(/(?:^|\n)\s*(BUT IF|UNLESS|OR IF)\s*\n?\s*([^\n]+)/g)) {
    const [cl, then] = m[2].split(/\s*→\s*/); out.push({ text: cl.trim(), then: (then || '').trim().toLowerCase() });
  }
  for (const m of t.matchAll(/\bunless ([^()\n]+?) \(then (\w+(?: \w+)?)\)/gi)) out.push({ text: m[1].trim(), then: m[2].toLowerCase() });
  const hooks = vis(g, 'butIf');
  return uniq(out.map(JSON.stringify)).map(JSON.parse).map(o => { const h = hooks.find(x => x.text.includes(o.text)); return { ...o, input: inputOf(o.text, h && h.data.input) }; });
}
// the "what decides it" line(s) and the "nothing nearby changes this" line
export function decides(g) {
  const lines = [], t = g.reveal || '';
  for (const h of vis(g, 'tipped')) lines.push({ text: h.text, input: inputOf(h.text, h.data.input), hook: true });
  for (const m of t.matchAll(/[^\n]*\b(decides? it|decided it|tipped it|what tips it)\b[^\n]*/gi)) if (!lines.some(l => l.text.includes(m[0].trim()) || m[0].includes(l.text))) lines.push({ text: m[0].trim(), input: inputOf(m[0].replace(/^.*?\b(decides? it|decided it|tipped it|what tips it)\b[:\s]*/i, '')) });
  return { lines, nothing: /nothing nearby changes (this|it)/i.test(t) };
}
const ACT_FAM = (w) => (/^(fold)/.test(w) ? 'f' : /^(check|call)/.test(w) ? 'c' : /^(bet|raise|re-?raise|go all-in|all-in|jam|shove)/.test(w) ? 'r' : null);
const hardRule = (g) => /\bDO\b/.test(g.reveal || '') || /\b(BUT IF|UNLESS|OR IF)\b/.test(g.reveal || '') || /Next time:[^\n]*→/.test(g.reveal || '');

// hand-class words in a BUT IF ("you hold top pair with a good kicker or stronger")
const CLASS_WORDS = [
  [/\ba monster\b/i, 'monster'], [/\ba straight\b|\ba flush\b|\bfull house\b/i, 'monster'], [/\ba very strong hand\b|\btwo pair\b|\ba set\b|\btrips\b/i, 'veryStrong'],
  [/\ba strong hand\b|\btop pair with a good kicker\b|\btop pair, good kicker\b|\boverpair\b/i, 'strong'], [/\bone decent pair\b|\ba decent pair\b|\btop pair\b/i, 'medium'],
  [/\ba weak pair\b|\ba pair\b/i, 'weak'], [/\ba draw\b|\bdraw\b/i, 'draw'], [/\bnothing\b|\bno pair\b|\bair\b/i, 'nothing'],
];
const classIn = (t) => { for (const [re, k] of CLASS_WORDS) if (re.test(t)) return k; return null; };

// habit / idea sentences: which action family they argue for. First match wins; unmatched sentences argue nothing (logged).
const HABIT_ARG = [
  ['big', /\btoo big\b|\bkeep the pot small\b|\bnot worth a big pot\b/i], // against a big bet or raise: contradicts only a big (>= 60% pot) bet/raise pick
  ['r', /\bbet them\b|\bshould bet\b|\bwhere a bet works\b|\bworth a bet\b|\bleave money on the table\b|\bbet for value\b|\bvalue-?bet (it|them|more)\b/i],
  ['c', /\bchecking (is better|wins more)\b|\blet them bet\b|\bcheck more\b|\byou bluff when\b|\bbluff(s|ing)? too (often|much)\b|\bbet .* too often\b/i],
  ['c', /\bgood enough to call\b|\bcan call\b|,? call\.|\bfold (to [^.]*?)?too (often|much)\b|\bfold too much\b|\bfold one pair to\b|\bfold medium hands\b/i],
  ['f', /\bfold when\b|\btoo weak for the price\b|\bwith too little\b|\bbeat one pair\b|\bloses to them\b|\bvalue most of the time\b|\bhas it most of the time\b|\bcall [^.]*too often\b/i],
];
export function habitArg(text) {
  const t = String(text || '').replace(/^The habit this spot tests:\s*/i, '');
  for (const [a, re] of HABIT_ARG) if (re.test(t)) return a;
  return null;
}

// size words for the bet he faces, and the scale each word belongs to
const FACE_WORD_RE = /\b(small|medium|half-pot|big|huge|overbet|pot-size)\b(?:[- ](?:flop|turn|river))? bet\b/gi;
const SW = (f) => (f <= 0.4 ? 'small' : f <= 0.75 ? 'half-pot' : f <= 1.1 ? 'big' : 'huge'); // the reason's own scale (decider sizeWord)
const PROMPT_W = (f) => (f >= 0.6 ? 'big' : f >= 0.4 ? 'medium' : 'small');           // the question's scale

// a claim is backed when the spot's stored facts hold a counterfactual for that input that flips the pick (SPEC A); a BUT IF
// must also name the action the counterfactual flips to; a decides line must name facts.tipped
export function claimBacked(s, cl) {
  const f = s.facts && s.facts.v ? s.facts : null, r = f && Array.isArray(f.inputs) ? f.inputs.find(x => x.id === cl.input) : null;
  if (!f || !r || r.flips !== true) return false;
  if (cl.kind === 'decides') return f.tipped === cl.input;
  return !!(ACT_FAM(cl.then || '') && ACT_FAM(cl.then) === fam(r.pickCF || ''));
}

// ---- the families ---------------------------------------------------------------------------------------------------------
export function scoreFamilies({ exp, data, truth, picksBase, pickLog = null }) {
  const byId = new Map(data.spots.map(s => [String(s.id), s]));
  const ids = Object.keys(exp.spots).filter(id => byId.has(id) && !(exp.notServed || []).includes(id)); // what the app serves
  const detail = { A: [], B: {}, C: {}, D: {}, G: {} };
  const F = (s) => (s.facts && s.facts.v ? s.facts : null);
  const gs = (id) => VARIANTS.map(v => exp.spots[id][v]).filter(g => g && !g.error);

  // ---- A faithful
  let claims = 0, backed = 0, nums = 0, numsOk = 0, factRows = 0, factOk = 0, withFacts = 0;
  const PRIO = ['players', 'board', 'stack', 'size', 'read', 'fold', 'hand'];
  for (const id of ids) {
    const s = byId.get(id), f = F(s), P = priceTruth(s), G = gs(id); if (f) withFacts++;
    const row = (inp) => (f && Array.isArray(f.inputs) ? f.inputs.find(r => r.id === inp) : null);
    const seen = new Set();
    for (const g of G) {
      const d = decides(g);
      for (const l of d.lines) { const k = 'D' + l.text; if (seen.has(k)) continue; seen.add(k); claims++; const ok = claimBacked(s, { kind: 'decides', input: l.input }); if (ok) backed++; else detail.A.push({ id, claim: 'decides', text: l.text, input: l.input }); }
      if (d.nothing && !seen.has('N')) { seen.add('N'); claims++; const ok = !!(f && Array.isArray(f.inputs) && !f.close && f.inputs.every(r => !r.flips)); if (ok) backed++; else detail.A.push({ id, claim: 'nothing-nearby', input: null }); }
      for (const b of butIfs(g)) { const k = 'B' + b.text; if (seen.has(k)) continue; seen.add(k); claims++; const ok = claimBacked(s, { kind: 'but-if', input: b.input, then: b.then }); if (ok) backed++; else detail.A.push({ id, claim: 'but-if', text: b.text, then: b.then, input: b.input }); }
      // numbers printed in the reveal
      const R = g.reveal || '';
      const check = (kind, v, truthV, tol) => { const k = kind + v; if (seen.has(k)) return; seen.add(k); nums++; const ok = truthV != null && Math.abs(v - truthV) <= tol; if (ok) numsOk++; else detail.A.push({ id, claim: 'number', kind, printed: v, stored: truthV }); };
      for (const m of R.matchAll(/(?<!need to )\b(?:you )?win(?:s)? (?:about |only |roughly )?(\d+)%|\byou have (?:about )?(\d+)%/gi)) check('win', +(m[1] || m[2]), f && f.win != null ? pct(f.win) : null, 1);
      for (const m of R.matchAll(/\bneed (?:to win )?(?:about )?(\d+)%/gi)) check('need', +m[1], f && f.need != null ? pct(f.need) : P.need != null ? pct(P.need) : null, 1);
      for (const m of R.matchAll(/\bworth about (\d+(?:\.\d+)?) BB more than\b/gi)) check('edge', +m[1], f && f.edgeBB != null ? Math.abs(f.edgeBB) : P.edge != null ? Math.abs(P.edge) : null, 0.051);
      for (const m of R.matchAll(/either is fine[^\n]*?\((\d+(?:\.\d+)?) BB\)/gi)) check('close-edge', +m[1], f && f.edgeBB != null ? Math.abs(f.edgeBB) : P.edge != null ? Math.abs(P.edge) : null, 0.051);
      for (const h of vis(g, 'ledgerRow')) { const m = /([+−-]?\d+(?:\.\d+)?) BB/.exec(h.text); const r = row(h.data.input); if (m) check('swing:' + (h.data.input || '?'), Math.abs(+m[1].replace('−', '-')), r && r.swingBB != null ? Math.abs(r.swingBB) : null, 0.051); }
    }
    // the stored facts themselves must agree with the option table and SPEC's rules (so the facts can't be bent to fit a reveal)
    if (f) {
      const t = [];
      t.push(['close', f.close === P.close]);
      t.push(['need', P.need == null ? f.need == null : f.need != null && Math.abs(f.need - P.need) < 0.005]);
      t.push(['edgeBB', f.edgeBB != null && P.edge != null && Math.abs(f.edgeBB - P.edge) < 0.05]);
      const rows = Array.isArray(f.inputs) ? f.inputs : [];
      for (const r of rows) t.push(['flips:' + r.id, r.id === 'street' ? r.flips === false : r.flips === (fam(r.pickCF || s.pick) !== fam(s.pick))]);
      const flipping = rows.filter(r => r.flips), want = f.close ? null : flipping.length ? PRIO.find(p => flipping.some(r => r.id === p)) || flipping[0].id
        : (rows.filter(r => r.id !== 'street').sort((a, b) => Math.abs(b.swingBB || 0) - Math.abs(a.swingBB || 0))[0] || {}).id || null;
      t.push(['tipped', (f.tipped || null) === (want || null)]);
      const ledger = gs(id).map(g => vis(g, 'ledgerRow').length);
      t.push(['ledger-rows', ledger.every(n => n === rows.length)]);
      for (const [k, ok] of t) { factRows++; if (ok) factOk++; else detail.A.push({ id, claim: 'facts', check: k }); }
    }
  }

  // ---- B contradictions (a spot counts once per class; the union of both variants' screens)
  const B = { b1: [], b2: [], b2self: [], b2draw: [], b3: [], b3face: [], b3mixed: [], b3own: [], b4: [], b4guess: [], b4rule: [], b5: [], b6: [], b7: [], b7face: [], b7check: [], b8: [], b8narrow: [] };
  const habitUnclassified = new Map(); let readWhys = 0;
  for (const id of ids) {
    const s = byId.get(id), T = truth[id] || {}, P = priceTruth(s), G = gs(id), pf = P.pickFam;
    const all = G.map(g => g.text || '').join('\n'), cls = T.cls, ci = CLASS_ORDER.indexOf(cls);
    const archOf = (pos) => ((s.reads || []).find(r => r.pos === pos) || {}).arch;
    // B1: "worse hands rarely call" (or the same claim in other words) on a spot with a calling-station / big-fish read
    if (/\b(worse hands|they|he) (rarely|seldom|won't|will not|don't|do not|almost never|never) (call|pay)\b/i.test(all) && (s.reads || []).some(r => r.arch === 'fish' || r.arch === 'bigfish')) B.b1.push(id);
    // B2: a BUT IF hand threshold the hand already meets ("or stronger" at or below the class held), or "nothing" while holding a draw
    let self = false, drawN = false;
    for (const g of G) for (const b of butIfs(g)) {
      if (!/\byou (hold|have)\b/i.test(b.text)) continue;
      const k = classIn(b.text), ki = CLASS_ORDER.indexOf(k);
      if (k === 'nothing' && T.draws && T.draws.length && T.street !== 'river') drawN = true;
      else if (k && cls && cls !== 'draw' && ki >= 0 && ci >= 0) {
        if (/\bor (stronger|better|more)\b/i.test(b.text) && ci >= ki) self = true;
        else if (/\bor (weaker|worse|less)\b/i.test(b.text) && ci <= ki) self = true;
        else if (!/\bor (stronger|better|more|weaker|worse|less)\b/i.test(b.text) && ci === ki) self = true;
      }
    }
    if (self) B.b2self.push(id); if (drawN) B.b2draw.push(id); if (self || drawN) B.b2.push(id);
    // B3: the faced bet's size word is wrong for its true size (the reason's own scale), or two size scales on one screen;
    //     own bet: the rule's "bet big/small" disagrees with the bet's size
    if (T.facing && T.trueFrac != null) {
      let wrong = false; const words = new Set();
      for (const g of G) {
        let t = (g.text || '').replace(/\s+/g, ' '); for (const h of vis(g, 'rule')) if (h.text) t = t.split(h.text).join(' '); // a rule card's general words ("facing a big river bet ...") are not about this bet
        const pm = /\bA (small|medium|big) bet: (\d+)% of the pot/i.exec(t); if (pm) words.add('q:' + pm[1].toLowerCase());
        for (const m of t.matchAll(FACE_WORD_RE)) {
          const w = m[1].toLowerCase(); if (pm && m.index >= pm.index && m.index < pm.index + pm[0].length) continue;
          words.add('r:' + w);
          if (w === 'medium' ? PROMPT_W(T.trueFrac) !== 'medium' : w !== 'pot-size' && w !== 'overbet' && SW(T.trueFrac) !== w) wrong = true;
        }
        for (const m of (g.reveal || '').matchAll(/\b(\d+)% of the pot\b/g)) if (Math.abs(+m[1] - pct(T.trueFrac)) > 1 && /bet/.test((g.reveal || '').slice(Math.max(0, m.index - 60), m.index))) wrong = true;
      }
      const ws = [...words].map(w => w.slice(2)), mixed = new Set(ws).size > 1;
      if (wrong) B.b3face.push(id); if (mixed) B.b3mixed.push(id);
      if (wrong || mixed) B.b3.push(id);
    }
    if (pf === 'r' && P.pickFrac != null) {
      let own = false;
      for (const g of G) {
        const rule = vis(g, 'next').map(h => h.text).join(' ') || ((/NEXT TIME[\s\S]*?(?=More:|$)/i.exec(g.reveal || '') || [''])[0]);
        const m = /\bbet (big|small)\b/i.exec(rule);
        if (m && ((m[1].toLowerCase() === 'small' && P.pickFrac > 0.4) || (m[1].toLowerCase() === 'big' && P.pickFrac <= 0.75))) own = true;
      }
      if (own) { B.b3own.push(id); if (!B.b3.includes(id)) B.b3.push(id); }
    }
    // B4: the "table average (loose and passive)" fallback over a seat read as a maniac, a regular or a nit
    if (/\btable average\b|\bguess\b[^.\n]*\bloose and passive\b/i.test(all)) { // the fallback sentence, not a read's group name
      const tagged = uniq([...all.matchAll(new RegExp(POS + '\\s*\\(the bettor\\)', 'g'))].map(m => m[1]));
      const seats = tagged.length ? tagged : (s.reads || []).filter(r => r.p < 0.45).map(r => r.pos);
      if (seats.some(p => ['maniac', 'reg', 'nit'].includes(archOf(p)))) { B.b4.push(id); (/\bA guess: play him as the table average\b/.test(all) ? B.b4guess : B.b4rule).push(id); }
    }
    // B5: the habit (or its idea line) argues for another action family than the pick
    {
      let hit = false;
      for (const g of G) for (const h of vis(g, 'leakAfter').concat(vis(g, 'habit'))) {
        const a = habitArg(h.text);
        if (!a) { if (h.text) habitUnclassified.set(h.text, (habitUnclassified.get(h.text) || 0) + 1); continue; }
        if (a === 'big' ? pf === 'r' && P.pickFrac != null && P.pickFrac >= 0.6 : a !== pf) hit = true;
      }
      if (hit) B.b5.push(id);
    }
    // B6: "someone often has it" / "someone usually has you beat" on a bet or raise pick
    if (pf === 'r' && /\bsomeone (often|usually|probably) has (it|you beat|a piece)\b/i.test(all)) B.b6.push(id);
    // B7: "(the bettor)" on a seat that did not make the bet he is answering (checked to him: nobody bet this street)
    {
      const tags = uniq([...all.matchAll(new RegExp(POS + '\\s*\\(the bettor\\)', 'g'))].map(m => m[1]));
      const bad = T.facing ? tags.filter(p => p !== T.bettorPos) : tags;
      if (bad.length) { B.b7.push(id); (T.facing ? B.b7face : B.b7check).push(id); }
    }
    // B8: read evidence ("mostly from ...") that cites an action on the current street; narrow: the bettor's own bet this street
    {
      const why = new Map();
      for (const m of all.matchAll(new RegExp('Why we read ' + POS + ' that way: mostly from ([^\\n]+?)\\.(?=\\s|$)', 'g'))) why.set(m[1], m[2]);
      for (const m of all.matchAll(new RegExp(POS + '(?: \\(the bettor\\))? is most likely [^\\n]*?, mostly from ([^\\n]+?)\\.(?=\\s|$)', 'g'))) if (!why.has(m[1])) why.set(m[1], m[2]);
      const stRe = new RegExp('\\b' + s.street + '\\b', 'i');
      for (const [pos, w] of why) { readWhys++; if (stRe.test(w)) { B.b8.push(id + ':' + pos); if (pos === T.bettorPos && /\b(bet|betting|bets|raise|raising|raised|lead|leading)\b/i.test(w)) B.b8narrow.push(id + ':' + pos); } }
    }
  }
  detail.B = { ...Object.fromEntries(Object.entries(B).map(([k, v]) => [k, v])), readWhys, habitUnclassified: [...habitUnclassified].map(([t, n]) => ({ n, t })) };

  // ---- C coverage
  const C = { facing: 0, facingOk: 0, nonClose: 0, tippedOk: 0, close: 0, closeHard: 0, closeHardOld: 0, ledgerOk: 0, n: ids.length, miss: { win: [], tipped: [], hard: [], ledger: [] } };
  for (const id of ids) {
    const s = byId.get(id), f = F(s), P = priceTruth(s), G = gs(id), close = f ? !!f.close : P.close;
    if (s.toCall > 0) { C.facing++; const ok = G.length && G.every(g => /(?<!need to )\b(?:you )?win(?:s)? (?:about |only |roughly )?\d+%|\byou have (?:about )?\d+%/i.test(g.reveal || '') && /\bneed (?:to win )?(?:about )?\d+%/i.test(g.reveal || '')); if (ok) C.facingOk++; else C.miss.win.push(id); }
    if (!close) { C.nonClose++; const ok = G.length && G.every(g => { const d = decides(g); return d.lines.length > 0 || d.nothing; }); if (ok) C.tippedOk++; else C.miss.tipped.push(id); }
    else { C.close++; if (G.some(hardRule)) { C.closeHard++; C.miss.hard.push(id); } }
    if (s.close && G.some(hardRule)) C.closeHardOld++;
    const led = G.length && G.every(g => vis(g, 'ledger').some(h => h.text) && vis(g, 'ledgerRow').length >= 1); if (led) C.ledgerOk++; else C.miss.ledger.push(id);
  }
  detail.C = C;

  // ---- D twin separation
  const sizeB = (f) => (f == null ? null : SW(f)), sprB = (x) => (x == null ? null : x <= 1.5 ? 'low' : x <= 4 ? 'mid' : 'deep');
  const val = (id, inp) => {
    const s = byId.get(id), T = truth[id] || {};
    switch (inp) {
      case 'players': return s.nPlayers;
      case 'stack': return sprB(T.spr);
      case 'size': return T.facing ? sizeB(T.trueFrac) : null;
      case 'board': return `${T.flushy ? 'F' : ''}${T.fourFlush ? '4' : ''}${T.fourStraight ? 'S' : ''}`;
      case 'read': return T.facing ? ((s.reads || []).find(r => r.pos === T.bettorPos) || {}).arch || null : (s.reads || []).map(r => r.arch).sort().join(',');
      case 'hand': return T.cls;
      case 'street': return s.street;
      default: return 'same'; // fold, reg: the pool, the same for every spot
    }
  };
  // the claims each spot's reveals make: decides lines and BUT IF clauses, with their input
  const named = new Map(ids.map(id => { const n = []; for (const g of gs(id)) { for (const l of decides(g).lines) if (l.input) n.push({ kind: 'decides', input: l.input, text: l.text }); for (const b of butIfs(g)) if (b.input) n.push({ kind: 'but-if', input: b.input, text: b.text, then: b.then }); } return [id, n.map(c => ({ ...c, backed: claimBacked(byId.get(id), c) }))]; }));
  // a claim from spot x separates (x, y) when its input's value differs between them. A hand-class threshold ("you hold X or
  // stronger -> call") must also put y on its far side with y's pick in the "then" family: a ladder line that doesn't explain the
  // twin doesn't separate it (nearest faithful reading of "names an input whose value differs").
  const separates = (cl, x, y) => {
    if (val(x, cl.input) === val(y, cl.input)) return false;
    if (cl.input !== 'hand' || !/\byou (hold|have)\b/i.test(cl.text)) return true;
    const k = CLASS_ORDER.indexOf(classIn(cl.text)), cy = CLASS_ORDER.indexOf((truth[y] || {}).cls); if (k < 0 || cy < 0) return false;
    const side = /\bor (weaker|worse|less)\b/i.test(cl.text) ? cy <= k : /\bor (stronger|better|more)\b/i.test(cl.text) ? cy >= k : cy === k;
    return side && (!cl.then || ACT_FAM(cl.then) === fam(byId.get(y).pick));
  };
  const fam7 = (c) => CLASS_ORDER.indexOf(c);
  let pairs = 0, sep = 0, sepText = 0; const unsep = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = byId.get(ids[i]), b = byId.get(ids[j]), Ta = truth[ids[i]] || {}, Tb = truth[ids[j]] || {};
    if (a.street !== b.street || (a.toCall > 0) !== (b.toCall > 0) || fam(a.pick) === fam(b.pick)) continue;
    const ca = fam7(Ta.cls), cb = fam7(Tb.cls); if (ca < 0 || cb < 0 || Math.abs(ca - cb) > 1) continue;
    pairs++;
    const by = (only) => named.get(ids[i]).some(cl => (!only || cl.backed) && separates(cl, ids[i], ids[j])) || named.get(ids[j]).some(cl => (!only || cl.backed) && separates(cl, ids[j], ids[i]));
    if (by(false)) sepText++;
    if (by(true)) sep++; else if (unsep.length < 2000) unsep.push([ids[i], ids[j]]);
  }
  detail.D = { pairs, sep, sepText, namedCounts: Object.fromEntries(['players', 'stack', 'size', 'board', 'read', 'fold', 'hand', 'street', 'reg'].map(k => [k, [...named.values()].filter(n => n.some(c => c.input === k)).length])), unsepSample: unsep.slice(0, 50) };

  // ---- G regression (mechanical part): picks unchanged, or changed and logged
  const changed = ids.filter(id => picksBase[id] != null && picksBase[id] !== byId.get(id).pick);
  const logged = new Set((pickLog || []).map(x => String(x.id ?? x)));
  detail.G = { changed, unlogged: changed.filter(id => !logged.has(id)), missing: Object.keys(picksBase).filter(id => !byId.has(id)) };

  const P100 = (a, b) => (b ? +(100 * a / b).toFixed(1) : 100);
  const rows = [
    { fam: 'A', key: 'A1', name: 'decides / BUT IF / nothing-nearby lines backed by a stored flip', value: P100(backed, claims), unit: '%', bar: 100, ok: backed === claims, n: `${backed}/${claims}` },
    { fam: 'A', key: 'A2', name: 'numbers printed = stored facts (win, need, edge, close edge, ledger swings)', value: P100(numsOk, nums), unit: '%', bar: 100, ok: numsOk === nums, n: `${numsOk}/${nums}` },
    { fam: 'A', key: 'A3', name: 'stored facts agree with the option table and SPEC rules', value: withFacts ? P100(factOk, factRows) : 0, unit: '%', bar: 100, ok: withFacts === ids.length && factOk === factRows, n: `${factOk}/${factRows} rows on ${withFacts}/${ids.length} spots with facts` },
    { fam: 'B', key: 'B1', name: 'station/fish read + "worse hands rarely call"', value: B.b1.length, bar: 0, ok: !B.b1.length, base: 36 },
    { fam: 'B', key: 'B2', name: 'BUT IF at/below the hand held, or "nothing" on a draw', value: B.b2.length, bar: 0, ok: !B.b2.length, base: 40, n: `self ${B.b2self.length} + draw ${B.b2draw.length}` },
    { fam: 'B', key: 'B3', name: 'faced-bet size word wrong / two size scales / own-bet word off', value: B.b3.length, bar: 0, ok: !B.b3.length, base: '35+', n: `wrong ${B.b3face.length}, mixed ${B.b3mixed.length}, own ${B.b3own.length}` },
    { fam: 'B', key: 'B4', name: '"loose and passive" fallback over a maniac/regular/nit read', value: B.b4.length, bar: 0, ok: !B.b4.length, base: 228, n: `the read line's "A guess" ${B.b4guess.length}, only in the opened rule card ${B.b4rule.length}` },
    { fam: 'B', key: 'B5', name: 'habit line argues for the other action', value: B.b5.length, bar: 0, ok: !B.b5.length, base: '~250', n: `${habitUnclassified.size} habit texts unclassified` },
    { fam: 'B', key: 'B6', name: '"someone often has it" on a bet/raise pick', value: B.b6.length, bar: 0, ok: !B.b6.length, base: 87 },
    { fam: 'B', key: 'B7', name: '"(the bettor)" on a seat that did not make the bet answered', value: B.b7.length, bar: 0, ok: !B.b7.length, base: '?', n: `facing ${B.b7face.length}, checked-to ${B.b7check.length}` },
    { fam: 'B', key: 'B8', name: 'read evidence citing the bet being answered (the bettor\'s own bet/raise this street)', value: B.b8narrow.length, bar: 0, ok: !B.b8narrow.length, base: '520 broad', n: `info only: ${B.b8.length} of ${readWhys} whys cite anything on the current street` },
    { fam: 'C', key: 'C1', name: 'win % and need % on every facing spot', value: P100(C.facingOk, C.facing), unit: '%', bar: 100, ok: C.facingOk === C.facing, n: `${C.facingOk}/${C.facing}` },
    { fam: 'C', key: 'C2', name: 'tipped line (or "nothing nearby changes this") on every non-close spot', value: P100(C.tippedOk, C.nonClose), unit: '%', bar: 100, ok: C.tippedOk === C.nonClose, n: `${C.tippedOk}/${C.nonClose}` },
    { fam: 'C', key: 'C3', name: 'close spots that still print a DO / BUT IF rule', value: C.closeHard, bar: 0, ok: !C.closeHard, n: `of ${C.close} close (SPEC rule); old close flag: ${C.closeHardOld}` },
    { fam: 'C', key: 'C4', name: 'input ledger (data-ledger + rows) in the reveal on every spot', value: P100(C.ledgerOk, C.n), unit: '%', bar: 100, ok: C.ledgerOk === C.n, n: `${C.ledgerOk}/${C.n}` },
    { fam: 'D', key: 'D', name: 'twin pairs where a reveal names a (backed) input that differs', value: P100(sep, pairs), unit: '%', bar: 90, ok: pairs ? sep / pairs >= 0.9 : false, n: `${sep}/${pairs} pairs by backed claims; by any claim on screen ${P100(sepText, pairs)}%` },
    { fam: 'G', key: 'G1', name: 'picks changed without a log entry', value: detail.G.unlogged.length + detail.G.missing.length, bar: 0, ok: !detail.G.unlogged.length && !detail.G.missing.length, n: `changed ${changed.length}, missing spots ${detail.G.missing.length}` },
  ];
  return { rows, detail };
}

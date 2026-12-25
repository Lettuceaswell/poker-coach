// ClubWPT postflop answer blocks built from the pool best-response result (run 8). Pure: no DOM, node-importable.
// result = poolbr.brAnswer(...) (see HOOKS.md). Green only on the table pick row (.mixrow.pick / b.picked); Balanced stays white.
// Text rules: plain poker words; table-answer text never says exact/solved/best/better/clearly; it is labelled as a model.

import { whyDiffHTML } from './answers.js';
import { readsHTML } from './drill-reads.js';
import * as G from './grade.js';
import { withheldNote } from './reason.js'; // HEAL W2-DECIDER: B-205 a withheld answer says what to do instead
export const MODEL_LABEL = 'vs this table (our model of the pool)';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const bbText = (x) => `${x >= 0 ? '+' : '-'}${Math.abs(x).toFixed(1)} BB`;
const sgn = (x) => `${x >= 0 ? '+' : '-'}${Math.abs(x).toFixed(1)}`;
export const shortLabel = (label) => String(label).replace(/ BB \(\d+% pot\)$/, '').replace(/ BB$/, '');

// option key -> the action the table understands: {t:'f'|'c'|'r', to: BB (raise-to total) | 0}
export function keyAction(key) {
  if (key === 'fold') return { t: 'f', to: 0 };
  if (key === 'check' || key === 'call') return { t: 'c', to: 0 };
  const m = /^(?:bet|raise):([\d.]+)$/.exec(key);
  return m ? { t: 'r', to: +m[1] } : { t: 'c', to: 0 };
}
// B-006: the pick was swapped to a safer, slightly cheaper option (poolbr softenPick)
export const softened = (br) => !!(br && br.robust && br.robust.softened);
export const pickOption = (br) => br.options.find(o => o.key === br.pick) || br.options[0];
// the one-hot mix the buttons/highlight read when the table answer is ready
export function brMix(br) {
  const o = pickOption(br), a = keyAction(o.key);
  return [{ t: a.t, to: a.to, freq: 1, label: shortLabel(o.label) }];
}
// which option did he choose? type 'fold'|'check'|'call'|'raise', to = BB raise-to. The nearest priced size (kept for old callers;
// gradeBr prices an off-menu size properly with chosenValue, B-101).
export function chosenOption(br, type, toBB) {
  if (type === 'fold') return br.options.find(o => o.key === 'fold') || null;
  if (type === 'check' || type === 'call') return br.options.find(o => o.key === 'check' || o.key === 'call') || null;
  const rs = br.options.filter(o => keyAction(o.key).t === 'r');
  if (!rs.length) return null;
  return rs.reduce((b, o) => (Math.abs(Math.log(Math.max(0.01, toBB) / keyAction(o.key).to)) < Math.abs(Math.log(Math.max(0.01, toBB) / keyAction(b.key).to)) ? o : b));
}
// B-101: what his bet/raise is worth. On the menu (within ~20% of a priced size, G.OFFTREE_TOL): that option. Off it: linear in the
// raise-to between the two neighbouring priced sizes, the check/call as the bottom anchor (a min-bet sits between check and the
// smallest bet, never snapped to all-in), marked est. -> {key, label, bb, lo, hi, est, offTree} | null
export function chosenValue(br, type, toBB) {
  if (type !== 'raise' && type !== 'bet') { const o = chosenOption(br, type, toBB); return o && { ...o, est: false, offTree: false }; }
  const rs = br.options.filter(o => keyAction(o.key).t === 'r');
  if (!rs.length) return null;
  const to = +toBB || 0;
  const pts = rs.map(o => ({ to: keyAction(o.key).to, bb: o.bb, o }));
  const passive = br.options.find(o => o.key === 'check' || o.key === 'call');
  if (passive) {
    const m = /([\d.]+)/.exec(passive.key === 'call' ? passive.label : '');
    pts.push({ to: passive.key === 'check' ? 0 : (m ? +m[1] : 0), bb: passive.bb, o: passive, anchor: true });
  }
  const iv = G.interpolateValue(pts, to);
  if (!iv) return null;
  if (iv.exact && !iv.lo.anchor) return { ...iv.lo.o, est: false, offTree: false };
  const nearest = chosenOption(br, 'raise', to);
  const word = br.options.some(o => o.key === 'check') ? 'bet' : 'raise';
  const fmt = (x) => String(Math.round(x * 10) / 10);
  return { key: `${word}:${fmt(to)}`, label: `${word === 'bet' ? 'Bet' : 'Raise to'} ${fmt(to)} BB (between the sizes we price)`, bb: iv.bb,
    lo: Math.min(iv.lo.o.lo, iv.hi.o.lo), hi: Math.max(iv.lo.o.hi, iv.hi.o.hi), est: true, offTree: true, near: nearest && nearest.key,
    between: [iv.lo.o.key, iv.hi.o.key] };
}
// THE grade rule, one scale for every surface (HEAL W1-GRADE, js/grade.js): only the CHOSEN option against the pick, never the spot.
// Callers: table chip (gradeBr), leak record (club-post-leaks isMistake -> tierOf), Ladder/warm-up judge and drills (gradeOptions),
// review chips (grade.js recordGrade). Tier: 'best' | 'fine' | 'close' (D24) | 'mistake' (| 'none' from grade.js). Band overlap decides only Mistake vs Too close to call
// (B-109); it is still reported as `close` for old readers.
// Old constants kept for importers; MISTAKE_MIN_BB/CLOSE_COST_BB now both mean the Fine floor (1 BB), MISTAKE_GAP_BB the ceiling.
export const MISTAKE_MIN_BB = G.FINE_FLOOR_BB, CLOSE_COST_BB = G.FINE_FLOOR_BB, MISTAKE_GAP_BB = G.FINE_CEIL_BB;
// overlap is ignored (kept in the signature for old callers); pot (BB) sets the Fine bar, without it the bar is 1 BB
// Legacy tier keys (kept so callers outside this lane keep working): 'best' | 'good' (= Fine) | 'close' (D24, Too close to call) | 'mistake'.
export const legacyTier = (t) => (t === 'fine' ? 'good' : t);
export function tierOf(same, lossBB, overlap, pot) {
  return legacyTier(G.gradeLoss({ same, lossBB, pot, overlap: !!overlap }).tier);
}
// how any screen shows a tier: [label, grade class]. Old tiers ('good', 'close') are mapped onto the new scale by their loss.
export function tierLabel(tier, lossBB, sizeOnly = false, pot) {
  if (tier === 'none') return [G.WORDS.none, 'n'];
  if (tier === 'close') return [G.gradeLoss({ same: false, lossBB: typeof lossBB === 'number' ? lossBB : 99, pot: 0, overlap: true }).label, 'y'];
  const t = tier === 'best' || tier === 'fine' || tier === 'mistake' ? tier : tier === 'good' ? 'fine' : G.tierFromOld(tier, lossBB, pot);
  if (t !== 'mistake') return [G.WORDS[t], G.CLS[t]];
  const w = sizeOnly ? 'Mistake: size' : 'Mistake', bb = G.r1(lossBB);
  return [typeof lossBB === 'number' && bb > 0 ? `${w} −${bb.toFixed(1)} BB` : w, 'r'];
}
// grade two option rows {key, bb, lo, hi}: the pick and the chosen one. pot (BB) optional.
export function gradeOptions(pk, ch, pot, { street, facts = null } = {}) {
  if (!pk || !ch) return null;
  const same = pk.key === ch.key, lossBB = same ? 0 : Math.max(0, pk.bb - ch.bb);
  let overlap = !same && typeof ch.hi === 'number' && typeof pk.lo === 'number' && ch.hi >= pk.lo;
  // L4 (lead s22): with the engine's stored facts, a play of another kind is "too close to call" exactly when the stored margin is
  // close (SPEC: edge under 1 BB, or the bands overlap and under 2), so the header, the Decides row and the rating say the same thing
  const fm = (k) => { const t = String(k).split(':')[0]; return t === 'check' || t === 'call' ? 'c' : t === 'fold' ? 'f' : 'r'; };
  if (!same && facts && typeof facts.close === 'boolean' && fm(ch.key) !== fm(pk.key)) overlap = facts.close;
  const sizeOnly = !same && keyAction(pk.key).t === 'r' && keyAction(ch.key).t === 'r';
  const lossLo = overlap ? Math.max(0, pk.lo - ch.hi) : null, lossHi = overlap && typeof ch.lo === 'number' && typeof pk.hi === 'number' ? Math.max(0, pk.hi - ch.lo) : null;
  const g = G.gradeLoss({ same, lossBB, pot, sizeOnly, est: !!ch.est, overlap, lossLo, lossHi, atLeast: G.atLeastStreet(street) });
  return { tier: legacyTier(g.tier), lossBB: g.bb ?? +lossBB.toFixed(2), close: overlap, mistake: g.tier === 'mistake', word: g.word, label: g.label, cls: g.cls, sizeOnly: g.sizeOnly, est: g.est, ...(g.range ? { range: g.range, costLo: G.r1(lossLo), costHi: lossHi == null ? null : G.r1(lossHi) } : {}) };
}
// the table chip's [label, class] for a gradeBr result (one BB number per verdict: the loss vs the pick, in the label)
export function gradeWord(g) {
  if (!g) return [G.WORDS.none, 'n'];
  if (g.label && g.cls) return [g.label, g.cls];
  const sizeOnly = keyAction(g.pick).t === 'r' && keyAction(g.chosen).t === 'r' && g.chosen !== g.pick;
  return tierLabel(g.tier, g.lossBB, sizeOnly, g.pot);
}
// opts.pot: the pot in BB at the decision (the Fine bar follows it). The result carries the grade.js fields (word, label, cls).
export function gradeBr(br, type, toBB, opts = {}) {
  const pk = pickOption(br), ch = chosenValue(br, type, toBB);
  if (!ch) return null;
  const pot = opts.pot ?? br.pot;
  const g = gradeOptions(pk, ch, pot, { street: opts.street ?? br.street });
  return { pick: pk.key, chosen: ch.key, chosenBB: +ch.bb.toFixed(2), bestBB: +pk.bb.toFixed(2), lossBB: g.lossBB, close: g.close, tier: g.tier, mistake: g.mistake, ...(g.costHi != null ? { costLo: g.costLo, costHi: g.costHi } : {}),
    pickLo: +pk.lo.toFixed(3), chosenHi: +ch.hi.toFixed(3), word: g.word, label: g.label, cls: g.cls, sizeOnly: g.sizeOnly, est: !!ch.est, offTree: !!ch.offTree,
    ...(ch.offTree ? { chosenLabel: ch.label, between: ch.between } : {}), ...(pot != null ? { pot: +(+pot).toFixed(1) } : {}) };
}

// While the table answer is still being worked out, the pick shown is the coach's first read (labelled "for now").
function provisional(sp) {
  const m = (sp.mix || sp.bal || []).filter(x => x.freq > 0);
  return m.length ? m.reduce((a, x) => (x.freq > a.freq ? x : a), m[0]) : null;
}

// ---- status line (one compact line per answer; fits the 96 px pot row)
export function tableStatusHTML(sp) {
  const st = sp.brState || 'working';
  if (st === 'ready' && sp.br) {
    const o = pickOption(sp.br);
    return `<span data-answer="table" data-br-state="ready"${sp.br.close ? ' data-close="1"' : ''} class="ans-line"><em class="alab">vs this table (our model)</em><span class="mixline"><span class="mx"><b class="picked" style="color:var(--go)">${esc(shortLabel(o.label))}</b></span>${softened(sp.br) ? '<span class="mx"><em class="safetag" data-safer>safer pick</em></span>' : ''}${sp.br.close ? '<span class="mx"><em class="closetag" title="the likely ranges of the top options overlap, so the model is not certain which is best">ranges overlap</em></span>' : ''}</span></span>`;
  }
  if (st === 'estimate') {
    const top = sp.bal && sp.bal.length ? [...sp.bal].sort((a, b) => b.freq - a.freq)[0] : null;
    // B-037: a plain estimate keeps the coach's green (green = the coach's pick) with the note "estimate, rough"; B-068: a withheld or
    // failed answer is no pick at all, so it stays white
    const off = !!(sp.brWithheld || sp.brInsane);
    // HEAL W2-DECIDER B-205: a withheld answer facing a bet never shows a bet; it shows what the price says instead
    if (sp.brWithheld && (sp.toCallBB || 0) > 0) {
      const w = withheldNote({ toCall: sp.toCallBB, price: sp.brPrice, nPlayers: sp.way || 2 });
      const say = { fold: 'Fold (by the price)', call: 'Call (by the price)', close: 'Call or fold: close to the price', price: 'Use the price' }[w.act];
      return `<span data-answer="table" data-br-state="estimate" data-estimate="1" data-withheld="1" data-price-act="${w.act}" class="ans-line"><em class="alab">vs this table (our model): not trusted here yet</em><span class="mixline"><span class="mx"><b>${esc(say)}</b></span></span></span>`;
    }
    return `<span data-answer="table" data-br-state="estimate" data-estimate="1"${sp.brWithheld ? ' data-withheld="1"' : ''}${sp.brInsane ? ' data-insane="1"' : ''} class="ans-line"><em class="alab">vs this table (our model): ${sp.brWithheld ? 'not trusted here yet' : sp.brInsane ? 'numbers failed a check, not shown' : 'estimate'}</em>${top ? `<span class="mixline"><span class="mx">${off ? `<b>${esc(top.label)}</b>` : `<b class="picked" style="color:var(--go)">${esc(top.label)}</b>`}</span>${off ? '' : '<span class="mx dim" data-rough>estimate, rough</span>'}</span>` : ''}</span>`;
  }
  const pc = Math.round(Math.max(0, Math.min(1, sp.brProgress || 0)) * 100);
  const pv = provisional(sp);
  return `<span data-answer="table" data-br-state="working" class="ans-line"><em class="alab">vs this table (our model)</em><span class="mixline">${pv ? `<span class="mx" data-provisional><b class="picked" style="color:var(--go)">${esc(pv.label)}</b></span>` : ''}<span class="mx dim" data-br-progress>${pv ? 'rough, ' : ''}working ${pc}%</span></span></span>`;
}
// Balanced beside it, white. Heads-up: the live Balanced mix. 3+ players: not solved, no number.
export function balancedStatusHTML(sp, pctFn) {
  if (sp.way > 2) return `<span data-answer="balanced" data-not-solved="${sp.way}" class="ans-line"><em class="alab">Balanced: not solved for ${sp.way} players</em></span>`;
  const bal = (sp.bal || sp.mix).filter(m => m.freq >= 0.005).sort((a, b) => b.freq - a.freq);
  const top = bal[0];
  const parts = bal.map(m => `<span class="mx">${m === top ? `<b data-pick>${pctFn(m)}</b>` : pctFn(m)}</span>`).join('');
  const pv = G.balancedProvenance(sp);
  return `<span data-answer="balanced" class="ans-line" data-prov="${pv.kind}"><em class="alab">${pv.label}</em><span class="mixline">${parts}</span></span>`;
}

// ---- Why panel
// READING gap 3 (GTO Wizard's EV bars): each option's value as a bar on one shared scale, its likely range as a faint band
function evBar(o, sc) {
  if (!sc || !(sc.hi > sc.lo)) return '';
  const at = (x) => Math.max(0, Math.min(100, (100 * (x - sc.lo)) / (sc.hi - sc.lo)));
  const l = at(Math.min(o.lo, o.hi)), r = at(Math.max(o.lo, o.hi));
  return `<i class="ev-bar" aria-hidden="true"><u style="left:${l.toFixed(1)}%;width:${Math.max(0, r - l).toFixed(1)}%"></u><b style="width:${Math.max(2, at(o.bb)).toFixed(1)}%"></b></i>`;
}
function optRow(o, pick, sc) {
  const act = keyAction(o.key);
  return `<div class="mixrow optrow${o.key === pick ? ' pick' : ''}" data-opt="${esc(o.key)}" data-bb="${o.bb.toFixed(2)}" data-lo="${o.lo.toFixed(2)}" data-hi="${o.hi.toFixed(2)}" data-act="${act.t}"><span>${esc(shortLabel(o.label))}</span><em>${bbText(o.bb)}</em>${evBar(o, sc)}<small>${Math.abs(o.hi - o.lo) < 0.05 ? '' : `between ${sgn(o.lo)} and ${sgn(o.hi)}`}</small></div>`; // HEAL B-075: no zero-width "-24.5 to -24.5" range
}
// B-216: no "close" / "either is fine" wording. Names the other options that are Fine on the one scale (grade.js), nothing else.
function closeNote(br, pot) {
  const pk = pickOption(br), bar = G.fineBar(pot);
  const fine = br.options.filter(o => o.key !== pk.key && G.gradeLoss({ same: false, lossBB: pk.bb - o.bb, pot }).tier !== 'mistake');
  if (!fine.length) return '';
  const w = fine.map(o => esc(shortLabel(o.label)));
  const names = w.length < 2 ? w.join('') : w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1];
  return ` ${names} ${fine.length > 1 ? 'are' : 'is'} within ${r1s(bar)} BB of ${esc(shortLabel(pk.label))}, so ${fine.length > 1 ? 'they grade' : 'it grades'} Fine.`;
}
const r1s = (x) => String(G.r1(x));
// B-117: the pick's row first, then by value, so a "safer pick" never sits below a row it is shown over
const rowOrder = (br) => [...br.options].sort((a, b) => (b.key === br.pick) - (a.key === br.pick) || b.bb - a.bb);
// show.reason=false: the Why sheet's head already shows the reason line (HEAL W2-DECIDER B-234), so the block does not repeat it
export function tablePanelHTML(sp, show = {}) {
  const st = sp.brState || 'working';
  if (st === 'ready' && sp.br) {
    const br = sp.br;
    const ro = rowOrder(br), sc = { lo: Math.min(...ro.map(o => Math.min(o.lo, o.bb))), hi: Math.max(...ro.map(o => Math.max(o.hi, o.bb))) };
    const opts = ro.map(o => optRow(o, br.pick, sc)).join('');
    return `<div data-answer="table" data-br-state="ready"${br.close ? ' data-close="1"' : ''} class="ans-block"><h5 class="ans-lab">${MODEL_LABEL}<span class="ans-sub"> · what each play is worth from here</span>${softened(br) ? ' <em class="safetag" data-safer>safer pick</em>' : ''}${br.close ? ' <em class="closetag" title="the likely ranges of the top options overlap, so the model is not certain which is best">ranges overlap</em>' : ''}</h5>`
      + `<div class="mixrows optrows">${opts}</div>`
      + (sp.way > 2 ? '' : `<p class="dim small">This table's answer, as a plan:</p><div class="mixrows" data-tmix><div class="mixrow"><span>${esc(shortLabel(pickOption(br).label))}</span><i><b style="width:100%;background:${BARC[keyAction(br.pick).t]}"></b></i><em>100%</em></div></div>`)
      + (br.reads && br.reads.length ? `<p class="small" data-read>${readsHTML(br.reads, esc)}</p>` : '')
      + (show.reason === false || !br.reason ? '' : `<p data-reason>${esc(br.reason.text)}</p>`)
      // READING-GAUGE A swing 3: the method paragraphs fold behind one line (Chess.com keeps its engine notes one tap away)
      + `<details class="sc-extra br-how" data-br-how><summary>How these numbers are worked out</summary>`
      + `<p class="dim small">What each option is worth to you from here, in big blinds, on average; the small numbers are the lowest and highest it is likely to be worth.${closeNote(br, sp.potBB ?? br.pot)}</p>`
      + `<p class="dim small" data-continuation>${esc(br.continuation)}</p></details>`
      + (br.robust && br.robust.softened ? `<p class="small" data-robust>${esc(br.robust.note || 'Shown with a safer option if the table plays differently than we model.')}</p>` : '')
      + '</div>';
  }
  if (st === 'estimate') {
    return `<div data-answer="table" data-br-state="estimate" data-estimate="1" class="ans-block"><h5 class="ans-lab">${MODEL_LABEL}: estimate</h5>`
      + (sp.brInsane ? `<p class="dim small" data-insane>Not shown here: one of the table model's values is impossible from this spot (${esc(sp.brInsane)}), so this answer is withheld and the spot falls back to ${sp.way > 2 ? 'a rough estimate' : 'the Balanced answer'}. It does not count toward your record.</p></div>` : '')
      + (sp.brInsane ? '' : sp.brWithheld ? `<p class="dim small" data-withheld>${esc(withheldNote({ toCall: sp.toCallBB || 0, price: sp.brPrice, nPlayers: sp.way || 2, why: sp.brWithheld }).text)} It does not count toward your record.</p></div>` : '<p class="dim small">The table answer did not finish on this phone, so what you see is a rough estimate. It does not count toward your record.</p></div>');
  }
  const pc = Math.round(Math.max(0, Math.min(1, sp.brProgress || 0)) * 100);
  const pv = provisional(sp);
  return `<div data-answer="table" data-br-state="working" class="ans-block"><h5 class="ans-lab">${MODEL_LABEL}</h5>${pv ? `<div class="mixrows"><div class="mixrow pick" data-provisional><span>${esc(pv.label)}</span><em>for now</em></div></div>` : ''}<p class="dim small" data-br-progress>Working out the answer ${pc}%. You can act now: it will be marked as an estimate.</p></div>`;
}
export function balancedPanelHTML(sp, rowsFn) {
  if (sp.way > 2) return `<div data-answer="balanced" data-not-solved="${sp.way}" class="ans-block"><h5 class="ans-lab">Balanced: not solved for ${sp.way} players</h5><p class="dim small">Balanced play is only worked out for heads-up pots, so there is no Balanced number here.</p></div>`;
  const bal = sp.bal || sp.mix;
  const pv = G.balancedProvenance(sp);
  return `<div data-answer="balanced" class="ans-block" data-prov="${pv.kind}"><h5 class="ans-lab">${pv.label}</h5>${rowsFn(bal)}${pv.kind === 'early' && pv.iter ? `<p class="dim small" data-early-solve>Early solve: ${pv.iter} rounds${pv.exploit != null ? `, still off by about ${G.r1(pv.exploit)}% of the pot` : ''}${pv.depthLimited ? ', later streets guessed' : ''}. The mix can still move.</p>` : ''}${pv.kind === 'reply' ? '<p class="dim small" data-reply>The balanced player never holds your hand here, so this is the best play for your exact hand against how it plays.</p>' : ''}</div>`;
}
const BARC = { r: '#b48cff', c: '#6aa8ff', f: '#8a8a92' }; // HEAL W2-DECIDER B-224: red only for Mistake, bets/raises violet
// Why the two answers differ, heads-up only (3+ players has no Balanced number to compare with)
function diffHTML(sp) {
  if (sp.way > 2) return ""; // the Balanced block above already says "not solved for N players" (READING R10: say it once)
  if ((sp.brState || 'working') !== 'ready' || !sp.br) return '';
  return whyDiffHTML(brMix(sp.br), sp.bal || sp.mix);
}
export const answersPanelHTML = (sp, rowsFn) => `<div data-br-host>${tablePanelHTML(sp, { reason: !sp.headReason })}${balancedPanelHTML(sp, rowsFn)}${diffHTML(sp)}</div>`;

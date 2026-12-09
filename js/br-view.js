// ClubWPT postflop answer blocks built from the pool best-response result (run 8). Pure: no DOM, node-importable.
// result = poolbr.brAnswer(...) (see HOOKS.md). Green only on the table pick row (.mixrow.pick / b.picked); Balanced stays white.
// Text rules: plain poker words; table-answer text never says exact/solved/best/better/clearly; it is labelled as a model.

import { whyDiffHTML } from './answers.js';
import { readsHTML } from './drill-reads.js';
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
// which option did he choose? type 'fold'|'check'|'call'|'raise', to = BB raise-to (nearest size)
export function chosenOption(br, type, toBB) {
  if (type === 'fold') return br.options.find(o => o.key === 'fold') || null;
  if (type === 'check' || type === 'call') return br.options.find(o => o.key === 'check' || o.key === 'call') || null;
  const rs = br.options.filter(o => keyAction(o.key).t === 'r');
  if (!rs.length) return null;
  return rs.reduce((b, o) => (Math.abs(keyAction(o.key).to - toBB) < Math.abs(keyAction(b.key).to - toBB) ? o : b));
}
// THE grade rule (B-003): only the CHOSEN option against the pick, never the spot. Every caller uses it (table chip gradeBr,
// leak record club-post-leaks isMistake, Ladder/warm-up judge, review chips through the stored word), so they never disagree.
//   same    chosen is the pick
//   lossBB  pick.bb - chosen.bb (>= 0)
//   overlap the chosen option's 95% band reaches the pick's (chosen.hi >= pick.lo); unknown counts as no overlap
// tier (B-004, Levi approved option a):
//   'best'    the pick
//   'mistake' the loss is >= MISTAKE_GAP_BB (3 BB) whatever the bands, or the bands do not overlap and the loss is over MISTAKE_MIN_BB
//   'close'   the bands overlap but the loss is >= CLOSE_COST_BB (1 BB): amber "Close, costs ~N BB", never green, not a mistake
//   'good'    the rest (overlapping and under 1 BB, or clear of the pick by at most 0.5 BB)
// "close" / "either is fine" wording is only for a chosen option that overlaps the pick.
export const MISTAKE_MIN_BB = 0.5, CLOSE_COST_BB = 1, MISTAKE_GAP_BB = 3;
export function tierOf(same, lossBB, overlap) {
  if (same) return 'best';
  const l = Math.max(0, +lossBB || 0);
  if (l >= MISTAKE_GAP_BB) return 'mistake';
  if (overlap) return l >= CLOSE_COST_BB ? 'close' : 'good';
  return l > MISTAKE_MIN_BB ? 'mistake' : 'good';
}
// how any screen shows a tier: word + grade class (g green, y amber, r red). Other screens (drills, review) render the tier with this.
export function tierLabel(tier, lossBB, sizeOnly = false) {
  const n = `~${Math.max(0, +lossBB || 0).toFixed(1)} BB`;
  if (tier === 'best') return ['Best', 'g'];
  if (tier === 'mistake') return [sizeOnly ? 'Wrong size' : 'Mistake', 'r'];
  if (tier === 'close') return [`${sizeOnly ? 'Size' : 'Close'}, costs ${n}`, 'y'];
  if (sizeOnly && lossBB > MISTAKE_MIN_BB) return ['Size', 'y'];
  return ['Good', 'g'];
}
// grade two option rows {key, bb, lo, hi}: the pick and the chosen one
export function gradeOptions(pk, ch) {
  if (!pk || !ch) return null;
  const same = pk.key === ch.key, lossBB = same ? 0 : Math.max(0, pk.bb - ch.bb);
  const overlap = !same && typeof ch.hi === 'number' && typeof pk.lo === 'number' && ch.hi >= pk.lo;
  const tier = tierOf(same, lossBB, overlap);
  return { tier, lossBB: +lossBB.toFixed(2), close: overlap, mistake: tier === 'mistake' };
}
// the table chip's word and colour for a gradeBr result (one BB number per verdict: the loss vs the pick)
export function gradeWord(g) {
  if (!g) return ['Estimate', 'n'];
  const sizeOnly = keyAction(g.pick).t === 'r' && keyAction(g.chosen).t === 'r' && g.chosen !== g.pick;
  return tierLabel(g.tier, g.lossBB, sizeOnly);
}
export function gradeBr(br, type, toBB) {
  const pk = pickOption(br), ch = chosenOption(br, type, toBB);
  if (!ch) return null;
  const g = gradeOptions(pk, ch);
  return { pick: pk.key, chosen: ch.key, chosenBB: +ch.bb.toFixed(2), bestBB: +pk.bb.toFixed(2), lossBB: g.lossBB, close: g.close, tier: g.tier, mistake: g.mistake, pickLo: +pk.lo.toFixed(3), chosenHi: +ch.hi.toFixed(3) };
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
    return `<span data-answer="table" data-br-state="ready"${sp.br.close ? ' data-close="1"' : ''} class="ans-line"><em class="alab">vs this table (our model)</em><span class="mixline"><span class="mx"><b class="picked" style="color:var(--go)">${esc(shortLabel(o.label))}</b></span>${softened(sp.br) ? '<span class="mx"><em class="safetag" data-safer>safer pick</em></span>' : ''}${sp.br.close ? '<span class="mx"><em class="closetag">close</em></span>' : ''}</span></span>`;
  }
  if (st === 'estimate') {
    const top = sp.bal && sp.bal.length ? [...sp.bal].sort((a, b) => b.freq - a.freq)[0] : null;
    // B-037: a plain estimate keeps the coach's green (green = the coach's pick) with the note "estimate, rough"; B-068: a withheld or
    // failed answer is no pick at all, so it stays white
    const off = !!(sp.brWithheld || sp.brInsane);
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
  const busy = sp.live && sp.live.pending ? ' (solving)' : '';
  return `<span data-answer="balanced" class="ans-line"><em class="alab">Balanced${busy}</em><span class="mixline">${parts}</span></span>`;
}

// ---- Why panel
function optRow(o, pick) {
  const act = keyAction(o.key);
  return `<div class="mixrow optrow${o.key === pick ? ' pick' : ''}" data-opt="${esc(o.key)}" data-bb="${o.bb.toFixed(2)}" data-lo="${o.lo.toFixed(2)}" data-hi="${o.hi.toFixed(2)}" data-act="${act.t}"><span>${esc(shortLabel(o.label))}</span><em>${bbText(o.bb)}</em><small>${sgn(o.lo)} to ${sgn(o.hi)}</small></div>`;
}
// close wording names only the options whose band reaches the pick's (B-003): the others are graded on their own
function closeNote(br) {
  const pk = pickOption(br), near = br.options.filter(o => o.key !== pk.key && o.hi >= pk.lo);
  if (!near.length) return '';
  const fine = near.filter(o => tierOf(false, pk.bb - o.bb, true) === 'good'), costly = near.filter(o => !fine.includes(o));
  const names = (a) => { const w = a.map(o => esc(shortLabel(o.label))); return w.length < 2 ? w.join('') : w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1]; };
  return (fine.length ? ` Close: ${names(fine)} ${fine.length > 1 ? 'overlap' : 'overlaps'} ${esc(shortLabel(pk.label))}, so either is fine.` : '')
    + (costly.length ? ` ${names(costly)} ${costly.length > 1 ? 'overlap' : 'overlaps'} it too but ${costly.length > 1 ? 'cost' : 'costs'} ${CLOSE_COST_BB} BB or more, so ${costly.length > 1 ? 'they are' : 'it is'} graded close, not fine.` : '')
    + ' Options that do not overlap are graded on their own.';
}
export function tablePanelHTML(sp) {
  const st = sp.brState || 'working';
  if (st === 'ready' && sp.br) {
    const br = sp.br;
    const opts = br.options.map(o => optRow(o, br.pick)).join('');
    return `<div data-answer="table" data-br-state="ready"${br.close ? ' data-close="1"' : ''} class="ans-block"><h5 class="ans-lab">${MODEL_LABEL}${softened(br) ? ' <em class="safetag" data-safer>safer pick</em>' : ''}${br.close ? ' <em class="closetag">close</em>' : ''}</h5>`
      + `<div class="mixrows optrows">${opts}</div>`
      + (sp.way > 2 ? '' : `<p class="dim small">This table's answer, as a plan:</p><div class="mixrows" data-tmix><div class="mixrow"><span>${esc(shortLabel(pickOption(br).label))}</span><i><b style="width:100%;background:${BARC[keyAction(br.pick).t]}"></b></i><em>100%</em></div></div>`)
      + `<p class="dim small">What each option is worth to you from here, in big blinds, with the lowest and highest it is likely to be worth (95% sure).${closeNote(br)}</p>`
      + (br.reads && br.reads.length ? `<p class="small" data-read>${readsHTML(br.reads, esc)}</p>` : '')
      + `<p data-reason>${esc(br.reason.text)}</p>`
      + `<p class="dim small" data-continuation>${esc(br.continuation)}</p>`
      + (br.robust && br.robust.softened ? `<p class="small" data-robust>${esc(br.robust.note || 'Shown with a safer option if the table plays differently than we model.')}</p>` : '')
      + '</div>';
  }
  if (st === 'estimate') {
    return `<div data-answer="table" data-br-state="estimate" data-estimate="1" class="ans-block"><h5 class="ans-lab">${MODEL_LABEL}: estimate</h5>`
      + (sp.brInsane ? `<p class="dim small" data-insane>Not shown here: one of the table model's values is impossible from this spot (${esc(sp.brInsane)}), so this answer is withheld and the spot falls back to ${sp.way > 2 ? 'a rough estimate' : 'the Balanced answer'}. It does not count toward your record.</p></div>` : '')
      + (sp.brInsane ? '' : sp.brWithheld ? `<p class="dim small" data-withheld>Not shown here yet. Our table model suggests ${esc(sp.brWithheld)}, which goes against what is known about loose players, so until the model agrees with the research this spot falls back to ${sp.way > 2 ? 'a rough estimate' : 'the Balanced answer'}. It does not count toward your record.</p></div>` : '<p class="dim small">The table answer did not finish on this phone, so what you see is a rough estimate. It does not count toward your record.</p></div>');
  }
  const pc = Math.round(Math.max(0, Math.min(1, sp.brProgress || 0)) * 100);
  const pv = provisional(sp);
  return `<div data-answer="table" data-br-state="working" class="ans-block"><h5 class="ans-lab">${MODEL_LABEL}</h5>${pv ? `<div class="mixrows"><div class="mixrow pick" data-provisional><span>${esc(pv.label)}</span><em>for now</em></div></div>` : ''}<p class="dim small" data-br-progress>Working out the answer ${pc}%. You can act now: it will be marked as an estimate.</p></div>`;
}
export function balancedPanelHTML(sp, rowsFn) {
  if (sp.way > 2) return `<div data-answer="balanced" data-not-solved="${sp.way}" class="ans-block"><h5 class="ans-lab">Balanced: not solved for ${sp.way} players</h5><p class="dim small">Balanced play is only worked out for heads-up pots, so there is no Balanced number here.</p></div>`;
  const bal = sp.bal || sp.mix;
  return `<div data-answer="balanced" class="ans-block"><h5 class="ans-lab">Balanced${sp.live && sp.live.pending ? ' (solving)' : ''}</h5>${rowsFn(bal)}</div>`;
}
const BARC = { r: '#ff7a5c', c: '#6aa8ff', f: '#8a8a92' };
// Why the two answers differ, heads-up only (3+ players has no Balanced number to compare with)
function diffHTML(sp) {
  if (sp.way > 2) return `<p class="why-diff" data-why-diff data-dir="same">Balanced is not solved for ${sp.way} players, so there is nothing to compare this table answer with.</p>`;
  if ((sp.brState || 'working') !== 'ready' || !sp.br) return '';
  return whyDiffHTML(brMix(sp.br), sp.bal || sp.mix);
}
export const answersPanelHTML = (sp, rowsFn) => `<div data-br-host>${tablePanelHTML(sp)}${balancedPanelHTML(sp, rowsFn)}${diffHTML(sp)}</div>`;

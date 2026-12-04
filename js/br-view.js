// ClubWPT postflop answer blocks built from the pool best-response result (run 8). Pure: no DOM, node-importable.
// result = poolbr.brAnswer(...) (see HOOKS.md). Green only on the table pick row (.mixrow.pick / b.picked); Balanced stays white.
// Text rules: plain poker words; table-answer text never says exact/solved/best/better/clearly; it is labelled as a model.

import { whyDiffHTML } from './answers.js';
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
// Mistake iff chosen.hi < pick.lo and the pick is worth more than 0.5 BB over it (close spots are never mistakes).
export function gradeBr(br, type, toBB) {
  const pk = pickOption(br), ch = chosenOption(br, type, toBB);
  if (!ch) return null;
  const lossBB = Math.max(0, pk.bb - ch.bb);
  const mistake = ch.hi < pk.lo && pk.bb - ch.bb > 0.5;
  return { pick: pk.key, chosen: ch.key, chosenBB: +ch.bb.toFixed(2), bestBB: +pk.bb.toFixed(2), lossBB: +lossBB.toFixed(2), close: !!br.close, mistake };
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
    return `<span data-answer="table" data-br-state="ready"${sp.br.close ? ' data-close="1"' : ''} class="ans-line"><em class="alab">vs this table (our model)</em><span class="mixline"><span class="mx"><b class="picked" style="color:var(--go)">${esc(shortLabel(o.label))}</b></span>${sp.br.close ? '<span class="mx"><em class="closetag">close</em></span>' : ''}</span></span>`;
  }
  if (st === 'estimate') {
    const top = sp.bal && sp.bal.length ? [...sp.bal].sort((a, b) => b.freq - a.freq)[0] : null;
    return `<span data-answer="table" data-br-state="estimate" data-estimate="1"${sp.brWithheld ? ' data-withheld="1"' : ''} class="ans-line"><em class="alab">vs this table (our model): ${sp.brWithheld ? 'not trusted here yet' : 'estimate'}</em>${top ? `<span class="mixline"><span class="mx"><b>${esc(top.label)}</b></span></span>` : ''}</span>`;
  }
  const pc = Math.round(Math.max(0, Math.min(1, sp.brProgress || 0)) * 100);
  const pv = provisional(sp);
  return `<span data-answer="table" data-br-state="working" class="ans-line"><em class="alab">vs this table (our model)</em><span class="mixline">${pv ? `<span class="mx" data-provisional><b class="picked" style="color:var(--go)">${esc(pv.label)}</b></span>` : ''}<span class="mx dim" data-br-progress>${pv ? 'for now, ' : ''}working ${pc}%</span></span></span>`;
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
export function tablePanelHTML(sp) {
  const st = sp.brState || 'working';
  if (st === 'ready' && sp.br) {
    const br = sp.br;
    const opts = br.options.map(o => optRow(o, br.pick)).join('');
    return `<div data-answer="table" data-br-state="ready"${br.close ? ' data-close="1"' : ''} class="ans-block"><h5 class="ans-lab">${MODEL_LABEL}${br.close ? ' <em class="closetag">close</em>' : ''}</h5>`
      + `<div class="mixrows optrows">${opts}</div>`
      + (sp.way > 2 ? '' : `<p class="dim small">This table's answer, as a plan:</p><div class="mixrows" data-tmix><div class="mixrow"><span>${esc(shortLabel(pickOption(br).label))}</span><i><b style="width:100%;background:${BARC[keyAction(br.pick).t]}"></b></i><em>100%</em></div></div>`)
      + `<p class="dim small">What each option is worth to you from here, in big blinds, with the lowest and highest it is likely to be worth (95% sure).${br.close ? ' Close means the top choices overlap, so either is fine.' : ''}</p>`
      + `<p data-reason>${esc(br.reason.text)}</p>`
      + `<p class="dim small" data-continuation>${esc(br.continuation)}</p>`
      + (br.robust && br.robust.softened ? `<p class="small" data-robust>${esc(br.robust.note || 'Shown with a safer option if the table plays differently than we model.')}</p>` : '')
      + '</div>';
  }
  if (st === 'estimate') {
    return `<div data-answer="table" data-br-state="estimate" data-estimate="1" class="ans-block"><h5 class="ans-lab">${MODEL_LABEL}: estimate</h5>`
      + (sp.brWithheld ? `<p class="dim small" data-withheld>Not shown here yet. Our table model suggests ${esc(sp.brWithheld)}, which goes against what is known about loose players, so until the model agrees with the research this spot falls back to ${sp.way > 2 ? 'a rough estimate' : 'the Balanced answer'}. It does not count toward your record.</p></div>` : '<p class="dim small">The table answer did not finish on this phone, so what you see is a rough estimate. It does not count toward your record.</p></div>');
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

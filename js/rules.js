// rules.js: the rules registry (data/rules.json) for screens and builders (HEAL W2-DECIDER, PLAN R4). One copy of every rule:
// reasons, next-time lines, Ladder rungs, Concepts and leak lines quote rules by id; a rule is never shown without its stopsWhen
// one tap away (ruleBodyHTML). Browser: loadRules() fetches once at boot; node: the file is read at import (tests, builders).
// Sync readers return null until loaded. HEAL W2-WIRE: this is also the Ladder/lesson/Concepts reader (ruleBoxHTML, nextWords,
// hasBoundary; was W2-CURRICULUM's js/rulebook.js over data/rules-curriculum.json, which is now only a build step folded in here).
let REG = null, pending = null;
(() => { // node: read now (no network)
  try {
    if (typeof window !== 'undefined' || typeof WorkerGlobalScope !== 'undefined') return;
    const fs = globalThis.process && process.getBuiltinModule ? process.getBuiltinModule('fs') : null;
    if (fs) REG = JSON.parse(fs.readFileSync(new URL('../data/rules.json', import.meta.url), 'utf8'));
  } catch { REG = null; }
})();
export async function loadRules() {
  if (REG) return REG;
  if (pending) return pending;
  const url = new URL('../data/rules.json', import.meta.url);
  pending = (async () => {
    if (typeof window !== 'undefined' || typeof WorkerGlobalScope !== 'undefined') REG = await (await fetch(url)).json();
    else { const fs = await import('fs'); REG = JSON.parse(fs.readFileSync(url, 'utf8')); }
    return REG;
  })().catch(() => { pending = null; return null; });
  return pending;
}
export const setRules = (obj) => { REG = obj; };
export const registry = () => REG;
export const loaded = () => !!REG;
export const allRules = () => (REG ? REG.rules : []);
export const rule = (id) => (REG ? REG.rules.find(r => r.id === id) || null : null);
export const glossary = () => (REG ? REG.glossary : null);
export const define = (word) => (REG && REG.glossary ? REG.glossary[word] || null : null);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Why -> Concepts (HEAL W2-WIRE): js/concepts.js hands its card names here when it loads (it imports this file, so no cycle);
// a link is a button with data-concept, opened by app.js on top of the current sheet. No names loaded (node): no link.
let CARD_NAMES = {};
export const setCardNames = (m) => { CARD_NAMES = m || {}; };
export const cardLinkHTML = (id) => CARD_NAMES[id] ? `<button class="concept-link" type="button" data-concept="${esc(id)}">${esc(CARD_NAMES[id])}</button>` : '';
const nextCardHTML = (r) => { const n = r.nextLayer || '', l = n.startsWith('card:') ? cardLinkHTML(n.slice(5)) : ''; return l ? `<p class="small" data-learn>Learn the idea: ${l}</p>` : ''; };
// the tap-open body under a stated rule: what it says, where it works, where it stops, and what proves it
// L4 (lead E6): with a spot, a Works/Stops line shows only when its condition can hold here
export function lineFits(t, ctx) {
  if (!ctx || !ctx.street) return true;
  const river = ctx.street === 'river', s = String(t || '');
  if (/^On the river, or with a hand that does not improve/i.test(s) && !river && ctx.draw) return false;
  if (/^On the river, or when no more big bets/i.test(s) && !river) return false;
  if (/^On the river\b/i.test(s) && !river && !/\bor\b/i.test(s)) return false;
  if (/big draw|draws can call/i.test(s) && (river || !ctx.draw) && !/weak pairs/i.test(s)) return false;
  if (/more streets to come|cards to come|On the flop and turn/i.test(s) && river) return false;
  return true;
}
// L4 (s33, E06): off the river, a line that opens "On the river, or ..." keeps only the part that applies to this street
export function lineFor(t, ctx) {
  const s = String(t || ''); if (!ctx || !ctx.street || ctx.street === 'river') return s;
  const m = /^On the river, or (with|when) (.*)$/i.exec(s); if (m) return `${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}`;
  /* L4 (s36, H01): a weak-pair cushion line on a call that has the cushion says so, so it does not argue against the pick */
  if (/weak pairs need a cushion above it/.test(s) && ctx.pick === 'c' && ctx.win != null && ctx.need != null && ctx.win - ctx.need >= 0.1) return s.replace(/\.$/, '') + ` (here ${Math.round(ctx.win * 100)}% against ${Math.round(ctx.need * 100)}%: a clear cushion).`;
  return s;
}
export function ruleBodyHTML(ids, ctx = null) {
  const list = (ids || []).map(rule).filter(Boolean);
  if (!list.length) return '';
  return list.map(r => `<div class="rule-body" data-rule="${esc(r.id)}"><p><b>${esc(r.says)}</b></p>${lineFits(r.worksWhen, ctx) ? `<p class="small">Works when: ${esc(lineFor(r.worksWhen, ctx))}</p>` : ''}${lineFits(r.stopsWhen, ctx) ? `<p class="small">Stops when: ${esc(lineFor(r.stopsWhen, ctx))}</p>` : ''}${r.proof && r.proof.value != null ? `<p class="small dim">Tested: about ${Math.round(r.proof.value)} BB per 100 spots like this${r.proof.ci95 != null ? `, give or take ${Math.round(r.proof.ci95)}` : ''}${r.proof.proven ? '' : ' (not proven yet)'}.</p>` : ''}${nextCardHTML(r)}</div>`).join('');
}
// a rule "has a boundary" when it says where it holds, where it stops, what comes next, and how we know
export const hasBoundary = (r) => !!(r && r.says && r.worksWhen && r.stopsWhen && r.nextLayer && r.proof && r.proof.kind && r.proof.basis);
// the next layer in words: a rule id -> its 'says'; 'card:<id>' -> the Concepts card name (names passed in by the caller)
export function nextWords(r, cardName = () => null) {
  const n = r && r.nextLayer; if (!n) return '';
  if (n.startsWith('card:')) return cardName(n.slice(5)) ? `Concepts card: ${cardName(n.slice(5))}` : '';
  const x = rule(n); return x ? x.says : '';
}
// the rule box shown under a rung, a lesson or a card: the rule, where it works, where it stops (one tap away: <details>), next layer
export function ruleBoxHTML(id, { cardName = () => null, open = false } = {}) {
  const r = rule(id); if (!r) return '';
  const nx = nextWords(r, cardName);
  return `<div class="rule-box" data-rule-id="${esc(id)}"><p class="rule-says"><b>The rule:</b> ${esc(r.says)}</p>
    <details class="rule-more"${open ? ' open' : ''}><summary>Where it works, where it stops</summary>
      <p class="small"><b>Works:</b> ${esc(r.worksWhen)}</p><p class="small"><b>Stops:</b> ${esc(r.stopsWhen)}</p>
      ${nx ? `<p class="small dim" data-next-layer="${esc(r.nextLayer)}"><b>Next layer:</b> ${esc(nx)}</p>` : ''}
      <p class="small dim">How we know: ${esc(r.proof.basis)}${r.proof.proven === false ? ' Not proven yet.' : ''}</p></details></div>`;
}

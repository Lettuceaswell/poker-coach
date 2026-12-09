// rulebook.js (HEAL W2-CURRICULUM, PLAN R4): the one place a Ladder rung, a lesson or a Concepts card gets the words of a rule.
// Screens quote rules by id; the text (says, worksWhen, stopsWhen, nextLayer, proof, stage) lives only in the registry:
//   data/rules.json             W2-DECIDER's registry (owns the schema)
//   data/rules-curriculum.json  this lane's rules (rung.*, card.*) plus copies of the DECIDER rules the curriculum quotes
// When both hold an id, data/rules.json wins (tools/heal/rebuild-all-data.js folds the curriculum file into it on merge).
// In node the files are read synchronously at import (tests, builders); in the browser call loadRules() once before rendering.
const FILES = ['rules-curriculum.json', 'rules.json']; // later files win
let BY = null;
function index(lists) { const by = {}; for (const l of lists) for (const r of (l && l.rules) || []) by[r.id] = r; return by; }
(() => { // node: read now (no network); the browser fetches in loadRules()
  try {
    const fs = globalThis.process && process.getBuiltinModule ? process.getBuiltinModule('fs') : null;
    if (!fs) return;
    const base = new URL('../data/', import.meta.url);
    BY = index(FILES.map(f => { try { return JSON.parse(fs.readFileSync(new URL(f, base), 'utf8')); } catch { return null; } }));
  } catch { /* browser */ }
})();
let loading = null;
export function loadRules() {
  if (BY) return Promise.resolve(BY);
  if (loading) return loading;
  const get = async (f) => { try { const r = await fetch(new URL('../data/' + f, import.meta.url)); return r.ok ? await r.json() : null; } catch { return null; } };
  loading = Promise.all(FILES.map(get)).then(ls => { BY = index(ls); return BY; });
  return loading;
}
export const loaded = () => !!BY;
export const rule = (id) => (BY && BY[id]) || null;
export const allRules = () => (BY ? Object.values(BY) : []);
// a rule "has a boundary" when it says where it holds, where it stops, what comes next, and how we know
export const hasBoundary = (r) => !!(r && r.says && r.worksWhen && r.stopsWhen && r.nextLayer && r.proof && r.proof.kind && r.proof.basis);
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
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

// rules.js: the rules registry (data/rules.json) for screens and builders (HEAL W2-DECIDER, PLAN R4). One copy of every rule:
// reasons, next-time lines, Ladder rungs, Concepts and leak lines quote rules by id; a rule is never shown without its stopsWhen
// one tap away (ruleBodyHTML). Browser: loadRules() fetches once at boot; node: loadRules() reads the file. Sync readers return null
// until loaded.
let REG = null, pending = null;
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
export const rule = (id) => (REG ? REG.rules.find(r => r.id === id) || null : null);
export const glossary = () => (REG ? REG.glossary : null);
export const define = (word) => (REG && REG.glossary ? REG.glossary[word] || null : null);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// the tap-open body under a stated rule: what it says, where it works, where it stops, and what proves it
export function ruleBodyHTML(ids) {
  const list = (ids || []).map(rule).filter(Boolean);
  if (!list.length) return '';
  return list.map(r => `<div class="rule-body" data-rule="${esc(r.id)}"><p><b>${esc(r.says)}</b></p><p class="small">Works when: ${esc(r.worksWhen)}</p><p class="small">Stops when: ${esc(r.stopsWhen)}</p>${r.proof && r.proof.value != null ? `<p class="small dim">Tested: about ${Math.round(r.proof.value)} BB per 100 spots like this${r.proof.ci95 != null ? `, give or take ${Math.round(r.proof.ci95)}` : ''}${r.proof.proven ? '' : ' (not proven yet)'}.</p>` : ''}</div>`).join('');
}

// The ClubWPT pool model's one stamp (DECISIONS D16 + D17, 2026-12-18). MODEL names everything that decides a baked
// "vs this table" number: the archetypes (CLUB_PERSONAS), the seat mix (CLUB_WEIGHTS), the open sizes (CLUB_OPEN_SIZES),
// the bots' formula version (CLUB_MODEL_VERSION) and the pricing code's version (PRICE_VERSION below). No more, no less: a
// comment or a test edit in bots.js moves nothing, so it changes nothing here.
//   Every baked file carries `model` (= MODEL). At load, a file whose stamp differs is not graded and says so (STALE_WORDS).
//   The flop library (tools/solve9/accept.js) pins paramsHashOf() (it reads only the archetypes' preflop play through the pool
//   tree, never the postflop model or the pricing code) plus decide()'s source.
// I-341 part 1: STAMP (model + app version) is written on every ledger row from now on (js/ledger.js stampRow).
import * as BOTS from './bots.js';

// Bump when js/postflop/poolbr.js or tools/multiseed-price.js changes a baked number without a bots.js change. Commits before
// this constant existed price as 1.
// 2 (2026-12-25, gauge v24-onepair): flop and turn rollouts play his later streets one step ahead (poolbr.js heroLook).
// 3 (2026-12-26, gauge v26-turncards): a flop answer deals every turn card, not ten drawn ones. Turn and river prices are the same as 2.
// 4 (2026-12-27, gauge v31-exactturn): a heads-up turn is worked out in full, his later play the best there is. Everything else is priced as in 3.
export const PRICE_VERSION = 4;
// = sw.js CACHE ('poker-coach-v<APP_VERSION>'): bump both together; tools/heal/data-invariant-test.js fails when they differ.
export const APP_VERSION = 189;

export function hash64(str) { // pure-JS 64-bit FNV-1a style, two 32-bit lanes -> 16 hex (the old poolbr PERSONA_HASH function)
  let h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0xdeadbeef;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0; h2 = (h2 ^ (h2 >>> 13)) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}
// m: a bots.js module (this one, or one loaded from an older commit). Missing PRICE_VERSION = 1 (see above).
export const paramsHashOf = (m) => hash64(JSON.stringify(m.CLUB_PERSONAS) + JSON.stringify(m.CLUB_WEIGHTS) + JSON.stringify(m.CLUB_OPEN_SIZES ?? null));
export const modelHashOf = (m, priceVersion = 1) => hash64(JSON.stringify(m.CLUB_PERSONAS) + JSON.stringify(m.CLUB_WEIGHTS) + JSON.stringify(m.CLUB_OPEN_SIZES ?? null)
  + 'v' + m.CLUB_MODEL_VERSION + 'p' + priceVersion);
export const MODEL_HASH = modelHashOf(BOTS, PRICE_VERSION);
export const MODEL = 'clubwpt-' + MODEL_HASH;
export const MODEL_VERSION = BOTS.CLUB_MODEL_VERSION;
// decide()'s source between its signature and the next top-level declaration (what the library pins beside paramsHashOf)
export function decideSource(src) {
  const i = src.indexOf('export function decide(');
  if (i < 0) return null;
  const j = src.indexOf('\n}\n', i);
  return src.slice(i, j < 0 ? undefined : j + 2);
}

// ---- D16: the load check ----
export const STALE_WORDS = 'priced on an older table model';
export const STALE_NOTE = 'Some of these answers were priced on an older table model, so they are not graded until they are re-priced.';
const stale = new Set();
/** true when a baked file was priced on the model this app runs. file: a short name for the note ('drills', 'check-up', ...). */
export function checkModel(doc, file) {
  const ok = !!doc && doc.model === MODEL;
  if (!ok && file) stale.add(file);
  return ok;
}
export const staleFiles = () => [...stale];
export const staleNoteHTML = (files = staleFiles()) => (files.length ? `<p class="small dim" data-stale-model="${files.join(',')}">${STALE_NOTE}</p>` : '');

// ---- I-341 part 1: the version stamp on every ledger row ----
// One short tag per row: 'a<app version>:<model hash>' (the model hash names the bots' model version too). Rows written before
// 2026-12-18 carry none; they are never re-tagged.
export const STAMP_TAG = 'a' + APP_VERSION + ':' + MODEL_HASH;
export const tagOf = (tag) => { const m = /^a(\d+):([0-9a-f]{16})$/.exec(String(tag || '')); return m ? { app: +m[1], model: m[2] } : null; };

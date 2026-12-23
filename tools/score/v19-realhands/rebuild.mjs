// Rebuild the poolbr spot of every stored ClubWPT postflop decision from the hand record (see claims.md R1-R3).
// The record keeps no action log: each decision's `line` holds the street so far; what happened after his last action on a street
// follows from who is still there on the next one. Amounts are rounded to half a BB in the record.
import fs from 'fs'; import os from 'os';
import { rebuild } from '../../../js/rebuild-spot.js';
export { rebuild };
export const PROFILE = process.env.PC_PROFILE || os.homedir() + '/.local/share/poker-sync/profiles/lettuceaswell/current.json';
export const loadHands = () => { const c = JSON.parse(JSON.parse(fs.readFileSync(PROFILE)).stores['pc-club-v1']); const seen = new Set(); return [...c.hands, ...c.pinned].filter(h => !seen.has(h.no + ':' + h.t) && seen.add(h.no + ':' + h.t)); };
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  let tot = 0, ok = 0; const why = {};
  for (const h of loadHands()) { const N = h.decisions.filter(d => d.street !== 'preflop').length; if (!N) continue; tot += N; const r = rebuild(h); if (r.err) why[r.err] = (why[r.err] || 0) + N; for (const s of r.spots) { if (s.ok) ok++; else console.log(h.no, s.d.street, s.why, '|', s.d.line); } }
  console.log({ tot, ok, why });
}

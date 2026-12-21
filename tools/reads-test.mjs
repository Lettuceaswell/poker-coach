// Reads vs reasons (Levi, 2026-12-08: a reason may only lean on a read the screen shows). Exit 1 on any failure.
//  * drills: every type a reason names without "probably" is that spot's read at READ_SURE or more; type and trait agree;
//    every spot has reads; display reads never land in _spot.reads (that is his read-the-table answer, used by the posterior)
//  * ladder items: every type word in a table-model reason is in the item's line
//  * readsLines formats: full (1 opponent), compact (one line), why lines
import fs from 'fs';
import { READ_NAMES, readsLines, readsWhyHTML } from '../js/drill-reads.js';
import { READ_SURE } from '../js/postflop/poolbr.js';
const ROOT = new URL('..', import.meta.url).pathname;
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const D = JSON.parse(fs.readFileSync(ROOT + 'data/postflop-club-drills.json'));
const TRAIT = { reg: 'mixes in some bluffs', casual: 'plays passively', fish: 'calls too much', bigfish: 'calls too much', maniac: 'bets and raises a lot' };
const bad = [], mism = [];
for (const s of D.spots) {
  const r = s.reason.toLowerCase();
  for (const [a, n] of Object.entries(READ_NAMES)) if (new RegExp('\\b' + n + '\\b').test(r)) {
    // Reasons v2 (L4): a type named only as the engine's counterfactual ("if UTG is a maniac", "against a table of regulars") is a change, not the read
    const cfTypes = ((s.facts && s.facts.inputs) || []).filter(x => (x.id === 'read' || x.id === 'reg') && x.flips).map(x => String(x.cf).toLowerCase()).join(' ');
    if (new RegExp('\\b' + n + 's?\\b').test(cfTypes)) continue;
    if (!(s.reads || []).some(x => x.arch === a && x.p >= READ_SURE)) bad.push(s.id);
    const m = new RegExp(n + ',? who (probably )?([a-z ]+)').exec(r); if (m && !m[2].startsWith(TRAIT[a])) mism.push(s.id);
  }
}
ok(D.spots.every(s => Array.isArray(s.reads) && s.reads.length === s.nPlayers - 1), `all ${D.spots.length} drills carry one read per opponent`);
ok(!bad.length, `no reason names a type its read does not show at ${READ_SURE * 10} in 10 or more (${bad.length} bad: ${bad.slice(0, 8)})`);
ok(!mism.length, `type and trait agree in every reason (${mism.length} bad: ${mism.slice(0, 8)})`);
ok(D.spots.every(s => !s._spot.reads || !Object.values(s._spot.reads).some(x => x && x.arch)), 'display reads never written into _spot.reads');
const I = JSON.parse(fs.readFileSync(ROOT + 'data/club-post-items.json'));
const W = ['a regular', 'a casual player', 'a loose player', 'a very loose player', 'a maniac', 'a calling station', 'a big fish'];
const ib = I.spots.filter(s => s.src !== 'equity' && W.some(n => new RegExp('\\b' + n + '\\b').test(s.reason.toLowerCase()) && !new RegExp('\\b' + n + '\\b').test(s.line.toLowerCase())));
ok(!ib.length, `ladder items: every type word in a reason is in the line (${ib.length} bad: ${ib.slice(0, 5).map(s => s.id)})`);
const one = [{ pos: 'SB', arch: 'maniac', p: 0.7, why: 'betting the turn' }], two = [...one, { pos: 'UTG', arch: 'fish', p: 0.4, group: { name: 'loose and passive', p: 0.7 } }];
ok(readsLines(one)[0] === 'Our read: SB is most likely a maniac (about 7 in 10), mostly from betting the turn.', 'full read, one opponent');
ok(readsLines(two, { compact: true }).length === 1 && /SB maniac 7 in 10 · UTG calling station 4 in 10 \(loose and passive 7 in 10\)/.test(readsLines(two, { compact: true })[0]), 'compact read is one line');
ok(readsWhyHTML(two, x => x) === 'Why we read SB that way: mostly from betting the turn.', 'why line only for reads with a key action');
console.log(fail ? `FAILED ${fail}` : 'OK'); process.exit(fail ? 1 : 0);

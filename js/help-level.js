// GD-66: how much help he sees BEFORE he answers a drill. One rule, used by the ClubWPT drills and Today (club-post-drills.js), the
// ClubWPT Ladder (club-post-ladder.js), the 6-max Ladder (ladder.js) and the 6-max trainer's level (drill-coach.js fadeLevel).
// Pure: no DOM, no storage. The level follows his record on THIS kind of spot (how often he is right AND how sure we are), never how
// many drills he has seen.
//   'full' the whole worked method is on the screen     nothing known yet, or not sure enough
//   'mid'  one line                                     sure he does better than guessing
//   'min'  nothing before the answer                    sure he plays it well without the method
// Help lifts beginners (d = +0.51) and slows people who already know it (d = -0.43): Tetzlaff et al., 60 experiments (PROPOSALS GD-66).
// The two mistakes are not equal, so when the record is thin the answer is always more help.
//
// A record ("rec") is small and additive:  {from: {n, ok, un: {n, ok}}, seq: 'abdc...'}
//   from  the counts an older store already had when seq started (un = the answers given without the method). Nothing is migrated:
//         start() reads old counts as they are. They stop counting once TAIL new answers are in.
//   seq   one letter per answer, oldest first: letter - 'a' = right (1) + the method was on screen (2) + a repeat (4)
// A repeat = a spot he saw in the last week. It may be memory, so it never moves the right rate; it only counts for the two runs below.
import { wilson } from './noise.js';
import { ABS_Z, ABS_LO } from './leakstate.js';

export const TAIL = 40;       // the latest answers that count: long enough to be sure at 35 of 40, short enough that old misses leave
export const KEEP = 80;       // letters kept (the repeats sit between the ones that count)
export const Z = ABS_Z;       // the same 95% lower bound (Wilson) that closing a leak uses
export const MID_LO = 0.55;   // one line: even the low end beats a coin flip, and no single button is right on more than about half of a set.
                              // 5 of 5, 8 of 9, 10 of 12 or 15 of 19 clear it; 7 of 10 (the old rule) does not
export const MIN_LO = ABS_LO; // nothing: the low end is at least 71%, the bar a closed leak clears. 10 of 10, 20 of 22 or 35 of 40
export const MISS_RUN = 2;    // two misses in a row bring back one level of help
export const RIGHT_RUN = 3;   // three right in a row take that extra level away again
export const LEVELS = ['full', 'mid', 'min'];

const zero = () => ({ n: 0, ok: 0, un: { n: 0, ok: 0 } });
// a record from the counts an older store holds: {n, ok, un?: {n, ok}} (no un = we don't know if he had help, so it can't earn 'min')
export function start(old) {
  const o = old || {}, u = o.un || {}, n = +o.n || 0, un = Math.min(+u.n || 0, n);
  return { from: { n, ok: Math.min(+o.ok || 0, n), un: { n: un, ok: Math.min(+u.ok || 0, un) } }, seq: '' };
}
const dec = (c) => { const x = c.charCodeAt(0) - 97; return { ok: !!(x & 1), helped: !!(x & 2), repeat: !!(x & 4) }; };
// one more answer -> a new record (the old one is left alone)
export function add(rec, { ok, helped = false, repeat = false }) {
  const r = rec || start(), seq = (r.seq + String.fromCharCode(97 + (ok ? 1 : 0) + (helped ? 2 : 0) + (repeat ? 4 : 0))).slice(-KEEP);
  const full = [...seq].filter(c => !dec(c).repeat).length >= TAIL;
  return { from: full ? zero() : r.from || zero(), seq };
}
// levels of help the runs have brought back: +1 for every MISS_RUN misses in a row, -1 for every RIGHT_RUN right in a row
export function stepsBack(rec) {
  let back = 0, miss = 0, right = 0;
  for (const c of (rec && rec.seq) || '') {
    if (dec(c).ok) { miss = 0; if (++right === RIGHT_RUN) { right = 0; back = Math.max(0, back - 1); } }
    else { right = 0; if (++miss === MISS_RUN) { miss = 0; back = Math.min(LEVELS.length - 1, back + 1); } }
  }
  return back;
}
// what counts: {all: {n, ok}, un: {n, ok}}: the latest TAIL first sights (plus the older counts while there are fewer)
export function evidence(rec) {
  const f = (rec && rec.from) || zero(), xs = [...((rec && rec.seq) || '')].map(dec).filter(x => !x.repeat).slice(-TAIL), un = xs.filter(x => !x.helped);
  const k = (a) => a.filter(x => x.ok).length;
  return { all: { n: f.n + xs.length, ok: f.ok + k(xs) }, un: { n: f.un.n + un.length, ok: f.un.ok + k(un) } };
}
// THE RULE. rec = his record here; also = other records of the same kind of spot (the Ladder rung of a leak he also drills): their
// answers are pooled, the runs are read from rec only (the place he is in now).
export function helpLevel(rec, ...also) {
  const ev = [rec, ...also].filter(Boolean).map(evidence), sum = (w) => ev.reduce((a, e) => ({ n: a.n + e[w].n, ok: a.ok + e[w].ok }), { n: 0, ok: 0 });
  const all = sum('all'), un = sum('un'), lo = (x) => (x.n ? wilson(x.ok, x.n, Z).lo : 0);
  const base = lo(un) >= MIN_LO ? 2 : lo(all) >= MID_LO ? 1 : 0;
  return LEVELS[Math.max(0, base - stepsBack(rec))];
}

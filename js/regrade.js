// Old marks, checked again (gauge tools/score/v21-regrade). Until v169 the live table answer was one random draw, and 18 of the 42
// flop and turn mistakes it had put on Levi's record were not mistakes. Each decision from before then is rebuilt from its
// hand record (js/rebuild-spot.js), priced once with the pooled answer in the background, and its grade, sentence, leak and cost
// are written back (club-post.js rebook). Balanced preflop grades are never touched.
//   rec.rg = 1  checked with the pooled answer    rec.rg = 2  can't be rebuilt, or the engine failed twice: the old mark stays
//   pc-regrade-v1 {v:1, n, off, on, bb, told}     n checked, off / on = Mistake marks taken off / put on, bb = BB of the ones taken off
// writeTable() is the one place a graded table answer is written on a decision (the late live grade in app.js uses it too).
import * as CLUB from './club-store.js';
import * as CP from './club-post.js';
import * as BRV from './br-view.js';
import * as R from './reason.js';
import { rebuild } from './rebuild-spot.js';
import { sanityGate, deciderInput, LIVE_DRAWS } from './postflop/poolbr.js';
import { untrustedPick, sideJudge } from './trust-gate.js';
import { handClassOf, isMistake } from './club-post-leaks.js';

export const KEY = 'pc-regrade-v1';
export const POOLED_AT = Date.parse('2026-12-22T07:40:52Z'); // v169, the first pooled live answer

// rec.br for a graded table answer (live, late and re-checked grades write the same shape)
export function brRecord(br, g) {
  const lab = (k) => { const o = br.options.find(x => x.key === k); return o ? BRV.shortLabel(o.label) : BRV.shortLabel(g.chosenLabel || k); };
  return { pick: g.pick, chosen: g.chosen, chosenBB: g.chosenBB, bestBB: g.bestBB, lossBB: g.lossBB, close: g.close, tier: g.tier, pot: g.pot, ...(g.costHi != null ? { costLo: g.costLo, costHi: g.costHi } : {}), ...(g.est ? { est: true, between: g.between } : {}), pickLabel: lab(g.pick), chosenLabel: lab(g.chosen), opts: br.options.map(o => ({ k: o.key, l: BRV.shortLabel(o.label), bb: +o.bb.toFixed(2) })) };
}
export function writeTable(rec, r, g, spot, ctx) {
  rec.grade = g.word; rec.gcls = g.cls; rec.answerKind = 'table'; rec.quality = 'table';
  rec.br = brRecord(r, g); rec.pick = rec.br.pickLabel;
  if (spot) { try { const sd = deciderInput(spot, r, r.flips); if (!r.options.some(o => o.key === g.chosen)) sd.chosenRow = { key: g.chosen, label: g.chosenLabel || g.chosen, bb: g.chosenBB };
    sd.lossBB = g.lossBB; const x = R.reasonFor(sd, { chosen: g.chosen, tier: g.tier === 'good' ? 'fine' : g.tier }); rec.rs = { line: x.line, next: x.next, verdict: x.verdict, rules: x.rules, prov: x.prov }; } catch (e) { /* best-effort */ } }
  CP.enrich(rec, r, ctx);
}

const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) return o; } catch { /* fresh */ } return { v: 1, n: 0, off: 0, on: 0, bb: 0, told: false }; };
const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* memory only */ } };
const needs = (h, d) => (h.t || 0) < POOLED_AT && !d.rg && d.street !== 'preflop' && d.answerKind === 'table' && !!(d.br && d.br.chosen && d.br.pick);
const stored = () => { const c = CLUB.load(); return [...(c.hands || []), ...(c.pinned || [])]; };
export const waiting = () => stored().reduce((n, h) => n + (h.decisions || []).filter(d => needs(h, d)).length, 0);
const kinds = (keys) => new Set(keys.map(k => k.split(':')[0]));

// the next old decision to price: {h, d, spot}. Mistakes first (they steer his leaks), then the rest. Ones that can't be rebuilt are settled on the way (rg 2).
export function next() {
  let touched = false; const done = (x) => { if (touched) CLUB.persist(); return x; };
  for (const red of [true, false]) for (const h of stored()) {
    const ds = (h.decisions || []).filter(d => needs(h, d) && isMistake(d) === red); if (!ds.length) continue;
    let rb = null; try { rb = rebuild(h); } catch { /* unreadable line */ }
    for (const d of ds) { const s = rb && rb.spots.find(x => x.d === d); if (s && s.ok) return done({ h, d, spot: s.spot }); d.rg = 2; touched = true; }
  }
  return done(null);
}
// his play priced on a fresh answer -> {g, type} | null when the menu does not match the stored one or a value is impossible
function gradeOf({ d, spot }, r) {
  const opts = (r && r.options) || [], have = kinds(opts.map(o => o.key)), [ct, cto] = d.br.chosen.split(':'), type = ct === 'bet' ? 'raise' : ct;
  if (!opts.length || ![...kinds((d.br.opts || []).map(o => o.k))].every(k => have.has(k)) || sanityGate(spot, r)) return null;
  const g = BRV.gradeBr(r, type, +cto || 0, { pot: d.pot, street: d.street });
  return g && { g, type };
}
// the live answer's budget first; when that would put a Mistake on or take one off, a deeper answer decides (a two-of-three vote was tried: no better)
export const QUICK = { pool: 'clubwpt', draws: LIVE_DRAWS }, DEEP = { pool: 'clubwpt', draws: 10, timeBudgetMs: 2500 };
// looks = the answers so far -> {ask: opts} (look again) | {use: answer}. River answers are counted out, not sampled: one look
export const decideLook = (job, looks) => (!looks.length ? { ask: QUICK } : looks.length === 1 && job.d.street !== 'river' && flips(job, looks[0]) ? { ask: DEEP } : { use: looks.at(-1) });
export const flips = (job, r) => { const x = gradeOf(job, r); return !!x && x.g.mistake !== isMistake(job.d); };
// write one answer back. -> 'same' | 'off' (a Mistake taken off) | 'on' (one put on) | 'withheld' | 'skip'
export function apply(job, r) {
  const { h, d, spot } = job, { g, type } = gradeOf(job, r) || {};
  if (!g) { d.rg = 2; CLUB.persist(); return 'skip'; }
  const why = untrustedPick({ street: d.street, toCall: spot.toCall, nPlayers: spot.live.length, pick: r.pick, answer: r, hclass: handClassOf(spot.hero, spot.board) });
  const was = isMistake(d), cost = was ? Math.max(0, d.br.lossBB) : 0, counted = !!d.cp;
  const agg = [...spot.history].reverse().find(x => x.street === spot.street && x.type === 'raise' && x.seat !== 0);
  CP.rebook(() => {
    d.rg = 1;
    if (why) { d.answerKind = 'estimate'; d.quality = 'estimate'; d.estimate = true; d.gate = why; d.grade = 'Not graded'; d.gcls = 'n'; if (r.price) d.wprice = r.price; const side = sideJudge({ street: d.street, toCall: spot.toCall, nPlayers: spot.live.length, answer: r, chosen: type, pot: d.pot, hclass: handClassOf(spot.hero, spot.board) }); if (side) d.side = side; for (const k of ['br', 'rs', 'cp', 'postLeak', 'pick']) delete d[k]; return; }
    writeTable(d, r, g, spot, { hero: spot.hero, players: spot.live.length, bettor: agg ? agg.seat : null, live: spot.live.filter(s => s !== 0) });
  });
  if (why && counted) CP.recordDecision(d, h.t); // a facing-bet choice is still read on its price (B-058, B-098), apart from the table record
  CLUB.persist();
  const now = !why && isMistake(d), out = was && !now ? 'off' : !was && now ? 'on' : why ? 'withheld' : 'same';
  if (counted) { const s = load(); s.n++; if (out === 'off') { s.off++; s.bb = +(s.bb + cost).toFixed(1); } if (out === 'on') s.on++; save(s); }
  return out;
}

let working = false;
export const busy = () => working; // sync.js setQuiet
// background runner: one answer at a time, only while free() says he is not in a hand and sync has settled. A failed job is tried twice.
export function run({ client, free, onDone = () => {}, everyMs = 400 }) {
  let job = null, tries = 0;
  const later = () => setTimeout(step, everyMs);
  function step() {
    working = false;
    if (!free()) return later();
    job = next(); if (!job) return onDone();
    working = true;
    const { h, d } = job, fail = () => { if (++tries >= 2) { d.rg = 2; CLUB.persist(); tries = 0; } later(); };
    const looks = [], look = () => { const x = decideLook(job, looks); return x.use ? settle(x.use) : client.start(job.spot, x.ask, { onResult: (r) => { tries = 0; looks.push(r); look(); }, onError: fail }); };
    const settle = (r) => { if (stored().some(x => x === h)) { try { apply(job, r); } catch (e) { d.rg = 2; CLUB.persist(); } } later(); };
    look();
  }
  later();
}
// one plain line for My leak, once, when every old mark is checked and at least one changed
export function news() {
  const s = load(); if (s.told || !(s.off + s.on) || waiting()) return '';
  s.told = true; save(s);
  const c = (n) => `${n} ${n === 1 ? 'mark was' : 'marks were'}`;
  return `The coach got sharper, so it checked your old hands again.${s.off ? ` ${c(s.off)} wrong and ${s.off === 1 ? 'is' : 'are'} gone from your record.` : ''}${s.on ? ` ${s.on} missed ${s.on === 1 ? 'mistake is' : 'mistakes are'} now on it.` : ''}`;
}

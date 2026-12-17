// ROADMAP F.2: js/road.js (Home = the Table Road, the after-session moment). Pure, no browser, ~0.1 s. node tools/road-test.js
import * as R from '../js/road.js';
import { EXAMS } from '../js/exams.js';
import { NAMES } from '../js/stage.js';
import fs from 'fs';
let bad = 0; const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) bad++; };
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

// rivals are the v9 climb gauge's simulated learners (honest by construction)
const v9 = JSON.parse(fs.readFileSync(new URL('./score/v9/proposal.json', import.meta.url))).learners;
const want = { bea: 'one-button bet', al: 'one-button call', sam: 'stagnant', carl: 'one-button passive', kim: 'improver' };
ok(R.RIVALS.every(x => Math.abs(x.r - v9[want[x.id]].rating) < 1), 'every rival rating = its v9 learner (within 1 point)');
ok(R.RIVALS.every((x, i, a) => !i || a[i - 1].r < x.r), 'rivals sorted by rating');
// arenas are the exam marks and the stage names
ok(R.ARENAS[0].mark === EXAMS[1].r && R.ARENAS[1].mark === EXAMS[2].r, 'arena marks = exam 2 and exam 3 rating bars');
ok(NAMES[R.ARENAS[0].stage] === 'Beating the loose table' && NAMES[R.ARENAS[1].stage] === 'Crushing it', 'arenas = the stages those exams open');

// the returning player (v13 fixture: 1271, exam 1 passed)
const m = R.roadModel({ r: 1271, examsAt: { 1: '2026-W50' } });
ok(m.arena.mark === 1450 && m.toArena === 179, 'arena = the loose table, 179 to go');
ok(m.nextRival.id === 'sam' && m.ahead.map(x => x.id).join() === 'sam', 'next rival Sam, the only stone ahead');
ok(m.passed.map(x => x.id).join() === 'al,bea', 'passed: Al then Bea (nearest first)');
ok(Math.abs(R.fillOf(m) - (1271 - 1235) / (1450 - 1235)) < 1e-9, 'ring fill runs from the last passed stone to the arena');
// fixed habits sit right under him
const mf = R.roadModel({ r: 1271, examsAt: { 1: 'w' }, fixed: [{ id: 'club-post-light-call', name: 'Call less light' }] });
ok(mf.passed[0].kind === 'fixed' && mf.passed.length === 2, 'a fixed habit is the first stone behind him');
// past the mark but exam 2 not passed: the arena stays, distance 0 (the test is what is left)
const m2 = R.roadModel({ r: 1460, examsAt: { 1: 'w' } });
ok(m2.arena.mark === 1450 && m2.toArena === 0, 'over 1450 without exam 2: still the loose table, 0 points to go');
ok(R.roadModel({ r: 1500, examsAt: { 1: 'a', 2: 'b' } }).arena.mark === 1575, 'exam 2 passed: next arena is Crushing it at 1575');
ok(R.roadModel({ r: 1700, examsAt: { 1: 'a', 2: 'b', 3: 'c' } }).arena.name === 'Climbing Kim', 'all exams: Climbing Kim is the last goal');
// fresh install: no number, the first rivals ahead, nothing behind
const f = R.roadModel({ r: null });
ok(f.r === null && f.passed.length === 0 && f.ahead.map(x => x.id).join() === 'sam,al', 'fresh: Sam and Al ahead, nothing passed');

// Home text: terms only inside [data-meaning], no "N of M", the one step marked
const h = R.homeHTML(m, { kind: 'today', label: 'call less light', min: 8 });
ok((h.match(/data-next-step=/g) || []).length === 1, 'exactly one [data-next-step]');
ok(!/\b\d+ of \d+\b/.test(text(h)), 'no "N of M" counts on Home');
ok(/data-meaning="[^"]*Table Rating[^"]*">Table Rating/.test(h), 'the words "Table Rating" carry their meaning');
ok(text(h).length < 330, `Home text short (${text(h).length} chars without the two doors)`);

// the moment: crossings, honest sign, no celebration colour on a drop
ok(R.crossed(1300, 1360).up.map(x => x.id).join() === 'sam', 'crossing 1347 going up passes Sam');
ok(R.crossed(1360, 1300).down.map(x => x.id).join() === 'sam', 'dropping under 1347 lets Sam back ahead');
const log = [{ track: 'table', id: 'a', r0: 1300, r1: 1322 }, { track: 'balanced', id: 'x', r0: 1, r1: 99 }, { track: 'table', id: 'b', r0: 1322, r1: 1351 }, { track: 'table', id: 'c', r0: 1351, r1: 1349 }];
const mv = R.sessionMoves(log, 0);
ok(mv.n === 3 && mv.best.id === 'b' && mv.worst.id === 'c' && Math.round(mv.delta) === 49, 'session moves: table track only, best +29, worst −2, total +49');
const up = R.momentHTML(mv, R.roadModel({ r: 1349, examsAt: { 1: 'w' } }), (id) => `spot ${id}`);
ok(/class="rd-moment up"/.test(up) && /data-passed-rival="sam"/.test(up) && /\+49/.test(text(up)), 'a gain: gold moment, +49, "You passed Stuck Sam"');
const dn = R.momentHTML(R.sessionMoves([{ track: 'table', id: 'z', r0: 1350, r1: 1335 }], 0), R.roadModel({ r: 1335, examsAt: {} }), () => 'spot z');
ok(!/rd-moment up/.test(dn) && /−15/.test(text(dn)) && /data-passed-back="sam"/.test(dn), 'a drop: plain moment, −15, Sam ahead again (never hidden)');
ok(R.momentHTML(null, m) === '', 'no rated decision: no moment');
const st = R.momentHTML({ n: 15, from: 1500, to: 1271, delta: -229 }, m, () => '', { start: true });
ok(/data-start="1271"/.test(st) && !/−229/.test(st) && /Already past Calling Cal/.test(text(st)), 'placement: his first number placed on the road, no meaningless drop from the 1500 seed');
// round 2 (critique F2-F7): plain step words + his leak's cost, what the rating measures, the ring's target, a drop leads with the fix
const h2 = R.homeHTML(R.roadModel({ r: 1271, examsAt: { 1: 'w' }, stage: 'Stage: Learning' }), { kind: 'today', label: 'call less light', min: 6, cost: 196.4 });
ok(/call less with weak hands/i.test(text(h2)) && !/light/.test(text(h2)), 'the step says "call less with weak hands", never "light"');
ok(/data-leak-cost="196" data-meaning="[^"]+">Top leak: −196 BB per 100 hands/.test(h2) && /about 6 min/.test(text(h2)), 'under the step: his top leak and its cost (with a one-tap meaning)');
ok(/Skill at loose tables/.test(text(h2)) && /data-stage data-meaning="[^"]+">Stage: Learning/.test(h2), 'the hero says what the rating measures and his stage');
ok(/data-ring-to="1450">to 1450/.test(h2), 'the ring is labelled with the mark it fills toward');
ok(/data-to-arena="179">Next goal · 179 to go/.test(h2) && (text(h2).match(/179/g) || []).length === 1, 'the distance to the arena is said once');
ok(!/Top leak/.test(text(R.homeHTML(m, { kind: 'checkup', cost: 196 }))), 'the weekly test shows no leak cost');
ok(text(h2).length < 300, `Home text stays short (${text(h2).length} chars from road.js; the gauge caps the whole screen at 350)`);
const dnf = R.momentHTML(R.sessionMoves([{ track: 'table', id: 'ck7', r0: 1350, r1: 1335 }], 0), R.roadModel({ r: 1335, examsAt: {} }), () => 'Q♣Q♥ on the river', { fix: true });
ok(/data-road-fix="7"/.test(dnf) && /See the fix/.test(text(dnf)) && /class="rdm-link" type="button" data-road-see/.test(dnf), 'a drop with misses: "See the fix" leads (his biggest miss), the road is a quiet link');
ok(!/data-road-fix/.test(R.momentHTML(mv, R.roadModel({ r: 1349, examsAt: { 1: 'w' } }), (id) => `spot ${id}`, { fix: true })), 'a gain keeps "See it on the road"');
ok(!/btn primary/.test(up + dnf), 'the moment buttons are Home\'s lavender (.rd-go), not the white pill');
console.log(bad ? `\n${bad} FAILED` : '\nall ok'); process.exit(bad ? 1 : 0);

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
// Kim's ghosts: her own simulated weeks (gauge v22), between Carl and Kim, never a stone or a seat
const kw = JSON.parse(fs.readFileSync(new URL('./score/v22-exams/results.json', import.meta.url))).kimWeeks;
ok(R.GHOSTS.every(g => Math.abs(kw[g.ghost - 1] - g.r) <= 20 && g.r > 1503 && g.r < 1683), `every ghost is a week of the simulated learner (${kw.slice(5, 7).join(' ')}, within 20)`);
{ const g = R.roadModel({ r: 1535, peak: 1535, examsAt: { 1: 'w' } }), hg = R.homeHTML(g, { kind: 'today', min: 6 });
  ok(g.nextRival.id === 'kim' && /18 to pass week-6 Kim/.test(text(hg)) && /Chase Kim/.test(text(hg)), 'past Carl: the next goal is week-6 Kim, 18 away; the rival is still Kim');
  ok(/data-chase="kim-w7"/.test(R.chaseHTML(1560)) && /data-chase="kim"/.test(R.chaseHTML(1660)) && /data-chase="carl"/.test(R.chaseHTML(1450)), 'the chase strip goes week 6, 7, then Kim herself; no ghost before Carl');
  const mo = R.momentHTML({ n: 3, from: 1545, to: 1555, delta: 10 }, g); ok(/You passed week-6 Kim/.test(mo) && !/rdm-beat/.test(mo), 'passing a ghost is said small; the big moment stays for a real rival'); }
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
ok(mf.passed[0].kind === 'fixed' && mf.passed.length === 3, 'a fixed habit is the first stone behind him');
ok(mf.passed.filter(x => x.kind === 'rival').map(x => x.id).join() === 'al,bea', 'a fixed habit never pushes a passed rival off the road (Bea stays)');
ok((R.homeHTML(mf, { kind: 'today', label: 'x' }).match(/data-stone="bea"/g) || []).length === 1, 'Bea is drawn on Home with a fixed habit');
// past the mark but exam 2 not passed: the arena stays, distance 0 (the test is what is left)
{ /* I-556 Tape On The Frame */
  const t4 = R.roadModel({ r: 1200, fixed: [1, 2, 3, 4].map(i => ({ id: 'x' + i, name: 'L' })), fixedOf: 7 });
  const h4 = R.homeHTML(t4, { kind: 'today' });
  ok(t4.tape.n === 4 && (h4.match(/class="rj-tp"/g) || []).length === 4 && /data-tape="4" data-of="7"/.test(h4), 'tape: 4 leaks fixed = 4 strips on the You frame');
  ok(/4 of 7 leaks closed[^"]*Tape comes off if one reopens/.test(h4), 'tape: the frame explains itself');
  const t0 = R.roadModel({ r: null, fixedOf: 7 }), h0 = R.homeHTML(t0, { kind: 'placement' });
  ok(t0.tape.n === 0 && !/class="rj-tp"/.test(h0), 'tape: none before a leak is fixed');
  ok(!/data-tape/.test(R.homeHTML(R.roadModel({ r: 1200, fixedOf: 0 }), { kind: 'today' })), 'tape: 6-max (no leak families) shows no frame'); }
const m2 = R.roadModel({ r: 1460, examsAt: { 1: 'w' } });
ok(m2.arena.mark === 1450 && m2.toArena === 0, 'over 1450 without exam 2: still the loose table, 0 points to go');
ok(R.roadModel({ r: 1500, examsAt: { 1: 'a', 2: 'b' } }).arena.mark === 1575, 'exam 2 passed: next arena is Crushing it at 1575');
ok(R.roadModel({ r: 1700, examsAt: { 1: 'a', 2: 'b', 3: 'c' } }).arena.name === 'Climbing Kim', 'all exams: Climbing Kim is the last goal');
// fresh install: no number, the first rivals ahead, nothing behind
const f = R.roadModel({ r: null });
ok(f.r === null && f.passed.length === 0 && f.ahead.map(x => x.id).join() === 'sam,al', 'fresh: Sam and Al ahead, nothing passed');

// Home text (v117 navy jewel): terms only inside [data-meaning], no "N of M", the one step marked, short
const h = R.homeHTML(m, { kind: 'today', label: 'call less light', min: 8 }, { streak: 4, lit: false, met: [] });
ok((h.match(/data-next-step=/g) || []).length === 1, 'exactly one [data-next-step]');
ok(!/\b\d+ of \d+\b/.test(text(h)), 'no "N of M" counts on Home');
ok(/data-road-num data-meaning="[^"]*Table Rating[^"]*">1271</.test(h), 'the rating number carries its meaning');
ok(text(h).length < 330, `Home text short (${text(h).length} chars from road.js)`);
ok((h.match(/<button/g) || []).length === 3, 'three buttons from road.js (rating, arena, the step): Home stays at 5 start points with Play and More');
// the cast: every rival is a table type with a face, a badge, a bio and a way to beat it
ok(R.RIVALS.every(x => x.type && x.persona && x.bio && x.beat && x.lose && x.line && x.passLine && x.face), 'every rival has a type, a persona, a bio, a beat line, a defeat line, a face');
ok(R.RIVALS.every(x => fs.existsSync(new URL('../' + R.FACE(x), import.meta.url)) && fs.existsSync(new URL('../' + R.FACE(x, 'beat'), import.meta.url))), 'every rival has a face, a beaten face on disk');
ok(/rj-next" data-stone="sam"/.test(h) && /data-open-rival="sam"/.test(h) && /Casual/.test(text(h)) && /Bets big with real hands/.test(text(h)), 'the next rival: Sam, a Casual, and how he plays (K1; what passing him means is on his card)');
ok(/class="rj-new">New/.test(h) && !/rj-new/.test(R.homeHTML(m, { kind: 'today', min: 8 }, { met: ['sam'] })), 'a rival not met yet carries "New" until his card is opened');
ok(/Chase Sam/.test(text(h)) && /about 8 min/.test(text(h)), 'the step chases the next rival');
ok(/Weekly test/.test(text(R.homeHTML(m, { kind: 'checkup' }))) && !/Chase/.test(text(R.homeHTML(m, { kind: 'checkup' }))), 'the weekly test keeps its own name');
ok(/data-to-arena="179">179 to go/.test(h) && /1450/.test(text(h)), 'the arena: 179 to go, the 1450 mark');
// Levi 2026-12-26, pick R3: the standings
const order = (x) => [...x.matchAll(/data-stone="(\w+)"|data-line="(\d+)"/g)].map(y => y[1] || y[2]).join();
ok(order(h) === 'kim,1575,carl,1450,sam,you,al,bea', `standings: everyone, best first, him in his place, the marks between (${order(h)})`);
ok(/412 to go/.test(text(h)) && /232 to go/.test(text(h)) && (h.match(/rj-ck/g) || []).length === 2, 'each one ahead says how far, each one behind has a check');
ok(/carl\.webp/.test(h) && /kim\.webp/.test(h) && !/-sil/.test(h) && (h.match(/rj-st rj-far/g) || []).length === 2 && (h.match(/class="rj-ahead"/g) || []).length === 4, 'the ones past the next rival are their own faces, greyed, on the list and at the table');
ok(order(R.homeHTML(R.roadModel({ r: 1700, examsAt: { 1: 'w', 2: 'w', 3: 'w' } }), { kind: 'today' })) === 'you,kim,carl,sam,al,bea', 'past everyone: he is first, no line above him');
ok(order(R.homeHTML(R.roadModel({ r: 800 }), { kind: 'today' })).endsWith('bea,you') && !/to go/.test(text(R.homeHTML(f, { kind: 'placement' }))), 'below everyone: he is last; before a first score nobody has a gap');
ok(/data-streak="4"/.test(h) && !/rj-streak lit/.test(h) && /rj-streak lit/.test(R.homeHTML(m, { kind: 'today' }, { streak: 5, lit: true })), 'the flame shows the run, lit only after today\'s practice');
const card = R.rivalCardHTML(R.RIVALS[2], m, ['sammie', 'lucky7']);
ok(/76 to pass/.test(text(card)) && /Don't pay off his big bets/.test(text(card)) && /sammie/.test(card) && /data-card-chase/.test(card) && /Chase Sam/.test(text(card)) && /data-card-close/.test(card), 'Sam\'s card: the gap, how to beat him, his look-alikes, and it ends on Chase Sam (plus Back)');
ok(/Got it/.test(text(R.rivalCardHTML(R.RIVALS.find(x => x.id === 'bea'), R.roadModel({ r: 1271, examsAt: {} })))) && !/data-card-chase/.test(R.rivalCardHTML(R.RIVALS.find(x => x.id === 'bea'), R.roadModel({ r: 1271, examsAt: {} }))), 'a passed rival\'s card just closes');
const regs = R.regularsHTML(m);
ok((regs.match(/data-open-rival=/g) || []).length === 5 && !/disabled|\?\?\?/.test(regs) && (regs.match(/class="rj-ahead"/g) || []).length === 2, 'the regulars: all five open, the two past the next rival greyed');

// Levi 2026-12-21: passed Carl (1531 > 1503) with the weekly test still open, and Carl stayed locked
const mc = R.roadModel({ r: 1531, examsAt: { 1: 'w' } }), rc = R.regularsHTML(mc), hc = R.homeHTML(mc, { kind: 'today' });
ok(mc.arena.mark === 1450 && /carl\.webp/.test(rc) && /kim\.webp/.test(rc) && !/disabled/.test(rc) && !/\?\?\?/.test(rc), 'past Carl without the weekly test: Carl unlocked, Kim shown as the one to chase');
ok(/rj-next" data-stone="kim"/.test(hc) && /rj-passed" data-stone="carl"/.test(hc) && !/rj-ahead/.test(hc), 'Home at 1531: Kim is next, Carl passed, nobody greyed');
const md = R.roadModel({ r: 1440, peak: 1531, examsAt: { 1: 'w' } }), rdp = R.regularsHTML(md);
ok(/carl\.webp/.test(rdp) && (rdp.match(/class="rj-ahead"/g) || []).length === 1 && (rdp.match(/rj-ck/g) || []).length === 3, 'a drop below Carl: he is never greyed again (no check), only Kim is');
const mu = R.momentHTML(R.sessionMoves([{ track: 'table', id: 'q', r0: 1490, r1: 1531 }], 0), mc);
ok(/data-passed-rival="carl"/.test(mu) && /data-next-up="kim"/.test(mu) && /152 to pass her/.test(text(mu)), 'passing Carl reveals the next rival: Kim, 152 to pass');

// the moment: crossings, honest sign, no celebration colour on a drop
ok(R.crossed(1300, 1360).up.map(x => x.id).join() === 'sam', 'crossing 1347 going up passes Sam');
ok(R.crossed(1360, 1300).down.map(x => x.id).join() === 'sam', 'dropping under 1347 lets Sam back ahead');
const log = [{ track: 'table', id: 'a', r0: 1300, r1: 1322 }, { track: 'balanced', id: 'x', r0: 1, r1: 99 }, { track: 'table', id: 'b', r0: 1322, r1: 1351 }, { track: 'table', id: 'c', r0: 1351, r1: 1349 }];
const mv = R.sessionMoves(log, 0);
ok(mv.n === 3 && Math.round(mv.delta) === 49, 'session moves: table track only, total +49');
const up = R.momentHTML(mv, R.roadModel({ r: 1349, examsAt: { 1: 'w' } }));
ok(/class="rd-moment up"/.test(up) && /data-passed-rival="sam"/.test(up) && /\+49/.test(text(up)) && /sam-beat\.webp/.test(up) && /practicing/.test(text(up)), 'a gain: gold moment, +49, Sam\'s beaten face and his line');
const dn = R.momentHTML(R.sessionMoves([{ track: 'table', id: 'z', r0: 1350, r1: 1335 }], 0), R.roadModel({ r: 1335, examsAt: {} }));
ok(!/rd-moment up/.test(dn) && /−15/.test(text(dn)) && /data-passed-back="sam"/.test(dn), 'a drop: plain moment, −15, Sam ahead again (never hidden)');
ok(R.momentHTML(null, m) === '', 'no rated decision: no moment');
const st = R.momentHTML({ n: 15, from: 1500, to: 1271, delta: -229 }, m, { start: true });
ok(/data-start="1271"/.test(st) && !/−229/.test(st) && /Already past Cal/.test(text(st)), 'placement: his first number placed on the road, no meaningless drop from the 1500 seed');
ok(!/<button|Biggest/.test(up + dn + st), 'the moment has no button and no spot list of its own: the end screen it sits on has the one gold button');
// four doors (2026-12-22): at the mark the arena says what is really left, never "0 to go"
const g1 = R.roadModel({ r: 1460, examsAt: { 1: 'w' }, gate: 'test' }), g2 = R.roadModel({ r: 1460, examsAt: { 1: 'w' }, gate: 'wait' }), g3 = R.roadModel({ r: 1700, examsAt: { 1: 'w', 2: 'w' }, gate: 'test' });
ok(g1.gate === 'test' && /Take the weekly test/.test(text(R.homeHTML(g1, { kind: 'today' }))) && /data-arena-test/.test(R.homeHTML(g1, { kind: 'today' })), 'past the mark, test open: the arena asks for the weekly test and a tap starts it');
ok(g2.gate === 'wait' && /Monday/.test(text(R.homeHTML(g2, { kind: 'today' }))) && !/data-arena-test/.test(R.homeHTML(g2, { kind: 'today' })), 'past the mark, test taken this week: it says the next one opens Monday');
ok(![g1, g2, g3].some(x => /\b0 to go/.test(text(R.homeHTML(x, { kind: 'today' })))) && m.gate == null, 'never "0 to go"; no gate before the mark');
// the rival says the leak: a line over the gold step, tap = the leak page
const RS = await import('../js/rival-says.js');
const hs = R.homeHTML(m, { kind: 'today' }, { says: { who: R.RIVALS[2], ...RS.rivalSays('sam', null) } });
ok(/data-says="invite"/.test(hs) && /data-route="leaks"/.test(hs) && !/data-says-leak/.test(hs), 'no leak yet: the rival invites him to play and claims nothing');
console.log(bad ? `\n${bad} FAILED` : '\nall ok'); process.exit(bad ? 1 : 0);

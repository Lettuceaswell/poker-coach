// ROADMAP Phase F.2: Home = the Table Road (Levi's pick 2026-12-17: D's Table Road + G's path, with F's after-session moment).
import { youSrc } from './face-pick.js'; /* I-509 */
// Pure strings and maths, no DOM, no storage except the picked You face (I-509) (node-importable: tools/road-test.js). Every number is passed in from js/rating.js,
// js/exams.js or the Today plan; nothing here rates or grades anything (Phase F never changes a grade, a number or a store).
//
// Stolen (SATNND 2026-12-17, research/home-build-2026-12-17/STEALS.md): Clash Royale Trophy Road (the rating is a road, the next
// arena sits ahead, milestones in between), Duolingo's 2022 path (one big "start" node, done nodes below, the path fills behind
// you), Chess.com bots / Lichess (rated named opponents as the stones), Duolingo lesson end + Valorant rank-up (count-up number,
// the one decision that earned it, then the bar to the next goal).
//
// Rivals are the simulated learners of the frozen climb gauge (tools/score/v9/proposal.json, 60 days, 30 runs, mean final
// rating). A rival's number is what that way of playing ends at, so passing one is a real statement. v117 (Levi 2026-12-17, "make sure
// Sam doesn't feel random"; gauge v14-pull K1): each one is cast as the table type that plays that way, with the type's seat badge,
// a face (img/faces, drawn locally with Z-Image Turbo), a Chess.com-style bio and a Pokemon-gym-style "how to beat" and defeat line.
// persona = the js/bots.js CLUB_PERSONAS key whose regulars are "like him at your tables" (js/roster.js).
import * as SFX from './sfx.js';
export const RIVALS = [
  { id: 'bea', face: 'bea', name: 'Bea', short: 'Bea', r: 921, persona: 'maniac', type: 'Maniac', does: 'bets every hand', plays: 'Raises every hand',
    line: 'Bets and raises almost every hand.', bio: "Hi, I'm Bea! Folding is boring, so I don't. Flinch and I'll take the pot.",
    beat: 'Call her down with good hands. Let her bluff into you.', lose: "Okay, okay. Maybe I'll fold one. Tomorrow.", passLine: 'You beat wild bettors' },
  { id: 'al', face: 'cal', name: 'Cal', short: 'Cal', r: 1235, persona: 'fish', type: 'Station', does: 'calls everything', plays: 'Calls everything',
    line: 'Calls everything, folds almost nothing.', bio: "Hey, I'm Cal. I didn't drive here to fold. Show me what you've got!",
    beat: "Never bluff him. Bet your good hands big; he'll pay.", lose: 'Huh. You had it every time?', passLine: 'You beat the callers' },
  { id: 'sam', face: 'sam', name: 'Sam', short: 'Sam', r: 1347, persona: 'casual', type: 'Casual', does: 'learned the basics, then stopped', plays: 'Bets big with real hands',
    line: 'Bets big only with a real hand.', bio: 'Sam here. I watched a few streams and I play Saturdays. Good enough, right?',
    beat: "Don't pay off his big bets.", lose: "Alright, you've clearly been practicing.", passLine: 'You beat casuals' },
  { id: 'carl', face: 'carl', name: 'Carl', short: 'Carl', r: 1503, persona: 'nit', type: 'Nit', does: 'never bets', plays: 'Never bluffs',
    line: 'Waits for great hands, never bluffs.', bio: "I'm Carl. I've been waiting for pocket aces since 1987. When I bet, believe me.",
    beat: 'Steal his blinds. When he finally bets big, fold.', lose: 'Hmph. Lucky cards, I expect.', passLine: 'You beat the rocks' },
  { id: 'kim', face: 'kim', name: 'Kim', short: 'Kim', r: 1683, persona: 'reg', type: 'Regular', does: 'kept learning for 60 days', plays: 'Few leaks',
    line: 'Studies every day. Few leaks.', bio: 'Kim. Four tables, every session reviewed. Want my seat? Earn it.',
    beat: 'No trick. Make fewer mistakes than she does.', lose: 'Good. See you at the next table.', passLine: 'You beat the regulars' },
];
// Kim's ghosts (2026-12-25): her own rating after 6 and 7 weeks of the same simulated practice (tools/score/v22-exams, "improver by
// week"), so the long stretch from Carl to Kim has a next one in reach (goal gradient: effort rises near a goal, Kivetz et al. 2006)
const KIM = RIVALS.find(x => x.id === 'kim');
export const GHOSTS = [[6, 1553], [7, 1643]].map(([w, r]) => ({ ...KIM, id: `kim-w${w}`, ghost: w, r, name: `week-${w} Kim`, short: `week-${w} Kim`, passLine: `${w} weeks of steady practice got her here` }));
const TARGETS = [...RIVALS, ...GHOSTS].sort((a, b) => a.r - b.r);
export const nextTarget = (r) => (Number.isFinite(r) ? TARGETS.find(x => x.r > r) || null : null);
const lastTarget = (r) => TARGETS.filter(x => x.r <= r).pop() || null;
export const pron = (x) => (/^kim/.test(x.id) || x.id === 'bea' ? 'her' : 'him');
export const TYPE_CLS = { Maniac: 'man', Station: 'sta', Casual: 'cas', Nit: 'nit', Regular: 'reg' };
export const FACE = (x, v = '') => (x.face === 'you' && !v ? youSrc() : `img/faces/${x.face || x}${v ? '-' + v : ''}.webp`); // I-509: his picked face
// Arenas = the stages his exams open (js/stage.js NAMES; js/exams.js marks). An arena's mark is its exam's rating bar.
export const ARENAS = [
  { exam: 2, mark: 1450, name: 'The loose table', sub: 'Win off players who call too much, limp in and bet wild.', stage: 3 },
  { exam: 3, mark: 1575, name: 'Crushing it', sub: 'A real edge, not a lucky night.', stage: 4 },
  { exam: null, mark: 1683, name: 'Climbing Kim', sub: 'Where 60 days of steady practice got to.', stage: 5 },
];
export const MEANINGS = {
  rating: 'Your Table Rating: a score for your choices at loose tables. Right answers raise it, misses lower it.',
  rival: (x) => `${x.name} plays like a ${x.type.toLowerCase()} at your tables. A player who ${x.does} ends near ${x.r} on your spots (simulated for 60 days).`,
  ghost: (x) => `Kim as she was after ${x.ghost} weeks of practice (simulated on your spots): ${x.r}. Today's Kim is at ${KIM.r}.`,
  type: (x) => `${x.type}: ${x.plays.toLowerCase()}. One of the player types at your ClubWPT tables.`,
  streak: 'Your streak: days with a spot right. Two missed days a week don\'t break it. The flame lights when you get one right today.',
  arena: (a) => `${a.name}: your next big goal. ${a.sub} Reach ${a.mark}${a.exam ? ', then pass the weekly test there' : ''}.`,
  stage: 'Your stage: New, Learning, Steadying, Beating the loose table, Crushing it, Aiming higher. Passing the next goal and its weekly test moves you up one.',
  leak: 'Your top leak: the mistake that costs you the most at loose tables, in big blinds lost per 100 hands. Today\'s step drills it.',
  you: 'You. Your marker moves up the road as your choices get better.',
  fixed: (n) => `${n}: a habit you fixed at the table. It stays fixed while you keep playing it right.`,
  step: 'Today\'s one step. Each new spot you get right moves your marker up; spots you have seen before are practice and do not move it.',
};
// one drawn check (no unicode glyph as an icon), stroke matches the gear's Feather style
const CHECK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const R = (x) => Math.round(x);

// the road for rating r (null = no number yet). examsAt = js/exams.js passed() ({n: week}); fixed = [{id, name}] leaks fixed.
// gate: 'test' = this week's test is still to take, 'wait' = taken (the next one opens Monday). m.gate is set once he is at the mark and
// only the weekly test keeps the arena shut; 'done' = every arena and rival is behind him
// gates = the arenas ahead his weekly test has not opened yet (the lines across the standings)
// -> { r, provisional, arena, gates, ahead: [stone], passed: [stone], toArena, nextRival, floor }
export function roadModel({ r = null, peak = null, provisional = false, examsAt = {}, gate = 'test', fixed = [], stage = '', fixedOf = 7 } = {}) {
  const tape = { n: Math.min(fixed.length, fixedOf), of: fixedOf }; // I-556 Tape On The Frame: one tape per leak fixed
  const arena = ARENAS.find(a => (a.exam ? examsAt[a.exam] == null : r == null || r < a.mark)) || ARENAS[ARENAS.length - 1];
  const gates = ARENAS.filter(a => a.exam && examsAt[a.exam] == null && (r == null || a.mark > r));
  if (r == null) { // no score yet: the first rivals are what lies ahead (nothing is behind him)
    const first = RIVALS.filter(x => x.r < arena.mark).sort((a, b) => b.r - a.r).slice(0, 2).map(x => ({ kind: 'rival', ...x }));
    return { r: null, stage, peak: null, provisional: true, arena, gates, ahead: first, passed: [], toArena: null, nextRival: null, floor: null, tape };
  }
  const rivals = RIVALS.map(x => ({ kind: 'rival', ...x }));
  const ahead = rivals.filter(x => x.r > r && x.r < arena.mark).sort((a, b) => b.r - a.r);
  const nextRival = rivals.filter(x => x.r > r).sort((a, b) => a.r - b.r)[0] || null;
  const below = [...rivals.filter(x => x.r <= r).sort((a, b) => b.r - a.r)];
  const passed = [...fixed.map(f => ({ kind: 'fixed', ...f })), ...below.slice(0, 2)]; // fixed habits first, then the two nearest passed rivals (v119: habits no longer push a rival off the road; Levi 2026-12-17 "I didn't see Bea")
  const floor = below.length ? below[0].r : Math.min(r, 1000);
  const at = r < arena.mark ? null : arena.exam && examsAt[arena.exam] == null ? gate : 'done';
  return { r, peak: Math.max(r, peak ?? r), stage, provisional, arena, gates, gate: at, ahead: ahead.slice(-2), passed, toArena: Math.max(0, R(arena.mark - r)), nextRival, floor, tape };
}
// 0..1 along the segment from the last passed stone to the arena (the bar on the moment screen and the ring on Home)
export const fillOf = (m) => (m.r == null ? 0 : Math.max(0, Math.min(1, (m.r - m.floor) / Math.max(1, m.arena.mark - m.floor))));

// what stands between him and the arena, in words: the gap, then the weekly test (never "0 to go")
export const gateText = (m) => ({ test: 'Take the weekly test to open it', wait: 'Next weekly test opens Monday', done: 'You passed them all' }[m.gate] || '');
const goalLine = (m) => (m.gate === 'test' ? `Pass the weekly test to open ${esc(m.arena.name.toLowerCase())}` : m.gate === 'wait' ? 'Next weekly test opens Monday' : m.gate === 'done' ? 'You passed them all' : `${m.toArena} to ${esc(m.arena.name.toLowerCase())}`);
// the step he takes today. s = { kind: 'placement'|'today'|'resume'|'checkup'|'quick'|'play', label, min }
// Home says the leak in plain words ("light" is player slang); the goal names elsewhere are unchanged
const PLAIN = { 'call less light': 'call less with weak hands', 'raise less light': 'raise less with weak hands' };
export const plainLabel = (l) => PLAIN[String(l || '').toLowerCase()] || l;
export function stepText(s0) {
  const s = { ...s0, label: plainLabel(s0.label) };
  const t = { placement: 'Find your starting score', today: s.label ? s.label[0].toUpperCase() + s.label.slice(1) : 'Today\'s practice', resume: `Finish today: ${s.label || 'practice'}`,
    checkup: 'Weekly test', quick: 'Keep climbing', retry: s.n === 1 ? 'Play that hand again' : `Play ${s.n} hands again`, more: s.label ? s.label[0].toUpperCase() + s.label.slice(1) : 'Keep climbing', play: 'Play a table' }[s.kind] || 'Start';
  const min = s.min ? `about ${s.min} min` : '';
  const sub = { placement: '15 spots, about 4 min', checkup: '20 spots, no hints', quick: '4 spots, about 2 min', retry: `${s.n === 1 ? 'It' : 'They'} cost you ${Math.round(s.cost)} BB` }[s.kind] || (s.kind === 'more' && min ? `Keep climbing · ${min}` : min);
  const cost = s.cost > 0 && ['today', 'resume', 'more'].includes(s.kind) ? Math.round(s.cost) : 0;
  // playtest 2026-12-18 note 1: "Chase Carl" says who, this says what the tap starts
  const doing = { today: `Today's hands${min ? ` · ${min}` : ''}`, resume: `Finish today's hands${min ? ` · ${min}` : ''}`, more: `More hands${min ? ` · ${min}` : ''}` }[s.kind] || sub;
  return { t, sub, cost, doing };
}

const TROPHY = '<svg class="rj-trophy" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 3h10v2h3a1 1 0 0 1 1 1v2a5 5 0 0 1-4.6 5 5 5 0 0 1-3.4 2.9V18h3v3H8v-3h3v-2.1A5 5 0 0 1 7.6 13 5 5 0 0 1 3 8V6a1 1 0 0 1 1-1h3V3zm10 4v4a3 3 0 0 0 2-2.8V7h-2zM5 7v1.2A3 3 0 0 0 7 11V7H5z"/></svg>';
const FLAME = '<svg class="rj-flame" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 3.5 5 5.6 5 10.2A5.1 5.1 0 0 1 12 17.5 5.1 5.1 0 0 1 7 12.2c0-2 1-3.4 2.1-4.4.2 1.7 1 2.8 2.2 3.2C11 7.8 11.3 4.6 12 2z"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
const LOCK = '<svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1zm2 0h6V7a3 3 0 0 0-6 0v3z"/></svg>';
export const faceHTML = (x, size, { v = '', cls = '' } = {}) => `<span class="rj-face rj-${TYPE_CLS[x.type] || 'you'} ${cls}" style="--s:${size}px"><img src="${FACE(x, v)}" alt="" width="${size}" height="${size}" decoding="async"></span>`;
const YOU = { face: 'you', type: '' };
export const badgeHTML = (x) => `<span class="rj-badge rj-b-${TYPE_CLS[x.type]}" data-meaning="${esc(MEANINGS.type(x))}">${esc(x.type)}</span>`;
// Every rival shows his face (Levi 2026-12-26, the standings): the ones ahead are greyed with a lock, like a folded seat at the table.
// Not greyed: the next one to chase, and anyone he has ever passed (a later drop never greys him again; Levi 2026-12-21: passed Carl, still locked).
export const locked = (x, m) => m.r != null && x.r > m.r && !(m.peak != null && m.peak >= x.r) && !(m.nextRival && m.nextRival.id === x.id);
export const greyHTML = (x, size) => `<span class="rj-ahead">${faceHTML(x, size)}<i class="rj-lk">${LOCK}</i></span>`;
// the arena: the cast seated at the table he is climbing to, and the one bar (from the last passed rival to the mark) with the next rival pinned on it
function arenaHTML(m) {
  const seats = [...RIVALS].sort((a, b) => a.r - b.r).slice(0, 5), lo = m.floor == null ? 1000 : m.floor, hi = m.arena.mark;
  const pct = (v) => Math.max(0, Math.min(100, (100 * (v - lo)) / Math.max(1, hi - lo))).toFixed(1);
  const pin = m.nextRival && m.nextRival.r < hi && m.r != null ? `<span class="rj-pin" style="left:${pct(m.nextRival.r)}%">${faceHTML(m.nextRival, 22)}</span>` : '';
  const go = m.gate ? `<span class="rj-go-l rj-gate" data-gate="${m.gate}">${gateText(m)}</span>` : m.toArena != null ? `<span class="rj-go-l" data-to-arena="${m.toArena}">${m.toArena} to go</span>` : `<span class="rj-go-l">Your first score starts the climb</span>`;
  return `<button class="rj-arena" type="button" data-arena="${m.arena.stage}" data-mark="${m.arena.mark}" ${m.gate === 'test' ? 'data-arena-test' : 'data-open-regulars'} aria-label="${esc(m.arena.name)}: ${m.gate === 'test' ? 'take the weekly test' : 'the regulars'}">
    <span class="rj-ah"><small>Next</small> ${esc(m.arena.name)}</span>
    <span class="rj-seats">${seats.map((x, i) => `<span class="rj-seat" style="--i:${i}">${locked(x, m) ? greyHTML(x, 42) : faceHTML(x, x === m.nextRival ? 54 : 44)}</span>`).join('')}</span>
    <span class="rj-bar"><i style="width:${m.r == null ? 0 : pct(m.r)}%"></i>${pin}${go}<span class="rj-cap">${TROPHY}${hi}</span></span></button>`;
}
// I-556 Tape On The Frame: white tape across the top of his face ring, one strip per leak fixed (0-7). Drawn in code, so it sits on any face.
export function tapeHTML(t) {
  if (!t || !t.of) return '';
  const strips = Array.from({ length: t.n }, (_, i) => `<span class="rj-tp" style="--a:${(-72 + i * (144 / Math.max(1, t.of - 1))).toFixed(1)}deg"></span>`).join('');
  return `<span class="rj-tape" data-tape="${t.n}" data-of="${t.of}" aria-hidden="true">${strips}</span>`;
}
export const tapeWords = (t) => `${t.n} of ${t.of} leaks closed: one tape on your frame for each. Tape comes off if one reopens.`;
// the standings: every rival and him in one ranked list, with the marks his weekly tests open drawn across it (Levi's pick R3, 2026-12-26;
// Duolingo leagues, Chess.com leaderboards). Before a first score nobody is ahead or behind: the list is just who he will meet.
function standingsHTML(m, o) {
  const nx = m.nextRival, tgt = m.r == null ? null : nextTarget(m.r) || nx, all = [...RIVALS].sort((a, b) => b.r - a.r), rows = [];
  const lines = [...m.gates].sort((a, b) => b.mark - a.mark);
  let rank = 0;
  // the next rival's row holds his gap, so the You row speaks only when a nearer target (one of Kim's own past weeks) has no row
  const upTo = (r) => { while (lines.length && lines[0].mark > r) { const a = lines.shift(); rows.push(`<li class="rj-line" data-line="${a.mark}">${TROPHY}${a.mark}${a === m.arena ? '' : ` · ${esc(a.name)}`}</li>` /* the arena card above already names the next one */); } };
  const you = () => { upTo(m.r == null ? 0 : m.r); rank++;
    rows.push(`<li class="rj-st rd-you rj-you" data-stone="you"><span class="rj-rk">${m.r == null ? '' : rank}</span><span class="rj-yf"${m.tape ? ` data-meaning="${esc(tapeWords(m.tape))}" title="${esc(tapeWords(m.tape))}"` : ''}>${faceHTML(YOU, 36)}${tapeHTML(m.tape)}</span><span class="rj-nt"><b>You</b>${tgt && tgt.ghost ? `<small data-next-rival="${nx.id}" data-next-target="${tgt.id}" data-meaning="${esc(MEANINGS.ghost(tgt))}">${R(tgt.r - m.r)} to pass ${esc(tgt.short)}</small>` : ''}</span><b class="rj-sr" data-road-r="${m.r == null ? '' : R(m.r)}">${m.r == null ? 'Start here' : R(m.r)}</b></li>`); };
  let placed = false;
  for (const x of all) {
    const done = m.r != null && x.r <= m.r, next = !!nx && nx.id === x.id;
    if (done && !placed) { you(); placed = true; }
    upTo(x.r); rank++;
    const face = done ? `<span class="rj-rf">${faceHTML(x, 36)}<i class="rj-ck">${CHECK}</i></span>` : locked(x, m) ? greyHTML(x, 36) : faceHTML(x, 36);
    rows.push(`<li class="rj-st${done ? ' rj-passed' : next ? ' rj-next' : m.r == null ? '' : ' rj-far'}" data-stone="${x.id}" data-r="${x.r}" data-open-rival="${x.id}"${done ? ` title="You passed ${pron(x)}"` : ''}><span class="rj-rk">${m.r == null ? '' : rank}</span>${face}<span class="rj-nt"><b>${esc(x.short)} ${badgeHTML(x)}${next && o.met && !o.met.includes(x.id) ? '<span class="rj-new">New</span>' : ''}</b>${next ? `<small>${esc(x.plays)}</small>` : ''}</span>${m.r == null ? '' : done ? '' : `<span class="rj-pill">${R(x.r - m.r)} to go</span>`}<b class="rj-sr">${x.r}</b></li>`);
  }
  if (!placed) you();
  return `<ol class="rj-lg" data-road>${rows.join('')}</ol>`;
}
// the whole Home face. m = roadModel(), step = {kind, label, min}, o = { streak, lit } (js/drill-coach.js practice days)
export function homeHTML(m, step, o = {}) {
  const st = stepText(step), nx = m.nextRival, streak = o.streak || 0;
  const top = `<div class="rj-top"><button id="roadHero" class="rj-hero" type="button" data-road-hero data-rating="${m.r == null ? '' : R(m.r)}" aria-label="Your Table Rating${m.r == null ? '' : ' ' + R(m.r)}: see how it moved">${TROPHY}<b class="rj-num" data-road-num data-meaning="${esc(MEANINGS.rating)}">${m.r == null ? '?' : R(m.r)}</b></button>
    <span class="rj-streak${o.lit ? ' lit' : ''}" data-streak="${streak}" data-week="${o.week || 0}" data-meaning="${esc(MEANINGS.streak)}"><span class="rj-fl">${FLAME}${streak ? `<b>${streak}</b>` : ''}</span><small>${o.week ? `${o.week} this week` : 'New week'}</small></span></div>`;
  const chase = nx && ['today', 'resume', 'more'].includes(step.kind) && m.r != null;
  const go = `<button id="roadStep" class="rj-go" type="button" data-next-step="${step.kind}">${chase ? faceHTML(nx, 56) : `<span class="rj-gi">${PLAY}</span>`}<span class="rj-gt"><b>${chase ? `Chase ${esc(nx.short)}` : esc(st.t)}</b>${chase || st.sub ? `<small>${esc(chase ? st.doing : st.sub)}</small>` : ''}</span>${chase ? `<span class="rj-gp">${PLAY}</span>` : ''}</button>`;
  // the rival says your top leak (js/rival-says.js); a tap opens the leak page. Not a <button>: the one start point here is the gold one below it
  const sy = o.says, says = sy ? `<div class="rj-says${chase ? ' on-go' : ''}" role="button" tabindex="0" data-route="leaks" data-rival-says="${sy.who.id}" data-says="${sy.kind}"${sy.leak ? ` data-says-leak="${esc(sy.leak)}"` : ''} aria-label="${esc(sy.who.name)} says: ${esc(sy.text)}">${chase ? '' : faceHTML(sy.who, 44)}<p>${esc(sy.text)}</p></div>` : '';
  // GD-49 (2026-12-25): today's hands are done, so Home says so and says what tomorrow is. More hands stay one tap away, on a quiet button:
  // the gold one means "your next step", and today has none left
  if (step.kind === 'more') {
    const nxt = plainLabel(step.label), done = `<div class="rj-done" data-day-done><i class="rj-ck">${CHECK}</i><span><b>Done for today</b><small>Tomorrow: ${esc(nxt || 'new hands')}</small></span></div>`;
    return `${top}${arenaHTML(m)}${standingsHTML(m, o)}<div class="rj-step">${sy && sy.kind === 'fixed' ? says : done}${go.replace('class="rj-go"', 'class="rj-go quiet"')}</div>`;
  }
  return `${top}${arenaHTML(m)}${standingsHTML(m, o)}<div class="rj-step">${says}${go}</div>`;
}
// the rival's card (Chess.com bot card): face, type, his own words, one way to beat him, and his look-alikes from your tables
export function rivalCardHTML(x, m, like = []) {
  const gap = m && m.r != null && x.r > m.r ? `<span class="rj-gap">${R(x.r - m.r)} to pass</span>` : m && m.r != null ? '<span class="rj-gap ok">Passed</span>' : '';
  return `<div class="rj-card" data-rival-card="${x.id}" role="dialog" aria-label="${esc(x.name)}"><div class="rj-card-in">
    ${faceHTML(x, 200, { cls: 'rj-hero-f' })}<h2>${esc(x.name)}</h2><p class="rj-meta">${badgeHTML(x)}<b data-meaning="${esc(MEANINGS.rival(x))}">${x.r}</b>${gap}</p>
    <p class="rj-bubble">“${esc(x.bio)}”</p><p class="rj-beat"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>${esc(x.beat)}</p>
    ${like.length ? `<p class="rj-like">Like ${pron(x)} at your tables: ${like.map(n => `<span>${esc(n)}</span>`).join('')}</p>` : ''}
    ${m && m.nextRival && m.nextRival.id === x.id && m.r != null
      ? `<button class="rj-go" type="button" data-card-chase>${faceHTML(x, 56)}<span class="rj-gt"><b>Chase ${esc(x.short)}</b><small>Play practice hands to pass ${pron(x)}</small></span><span class="rj-gp">${PLAY}</span></button><button class="rj-back" type="button" data-card-close>Back</button>`
      : '<button class="rj-btn" type="button" data-card-close>Got it</button>'}<button class="rj-back" type="button" data-open-regulars>See all the regulars</button></div></div>`; /* the next rival's card ends on the next step, not a dead end (Impeccable v117 #2) */
}
// the regulars (gym leaders): one type each, passed in order; the ones past the next rival are greyed (locked())
export function regularsHTML(m) {
  const rows = [...RIVALS].sort((a, b) => b.r - a.r).map(x => {
    const lock = locked(x, m), done = m.r != null && m.r >= x.r, next = m.nextRival && m.nextRival.id === x.id;
    return `<button class="rj-row${next ? ' rj-nx' : ''}${lock ? ' rj-lock' : ''}" type="button" data-open-rival="${x.id}">${lock ? greyHTML(x, 54) : `<span class="rj-rf">${faceHTML(x, 54)}${done ? `<i class="rj-ck">${CHECK}</i>` : ''}</span>`}
      <span class="rj-nt"><b>${esc(x.name)} ${badgeHTML(x)}</b><small>${esc(x.plays)}</small></span><span class="rj-rr"><b>${x.r}</b>${!done && m.r != null ? `<small>${R(x.r - m.r)} to pass</small>` : ''}</span></button>`;
  });
  const youAt = m.r == null ? 0 : rows.length - RIVALS.filter(x => x.r <= m.r).length;
  if (m.r != null) rows.splice(youAt, 0, `<div class="rj-row rj-me">${faceHTML(YOU, 54)}<span class="rj-nt"><b>You</b></span><span class="rj-rr"><b>${R(m.r)}</b></span></div>`);
  return `<div class="rj-card rj-regs" data-regulars role="dialog" aria-label="The regulars"><div class="rj-card-in"><h2>The regulars</h2><p class="rj-sub">The players at every loose table. Pass them in order.</p>
    <div class="rj-rows">${rows.join('')}</div><button class="rj-btn" type="button" data-card-close>Back</button></div></div>`;
}

// ---- the after-session moment (F) ----
// the session's rating move from the rating log since index i0 (table track)
export function sessionMoves(log, i0) {
  const L = (log || []).slice(i0).filter(x => x.track === 'table');
  if (!L.length) return null;
  return { n: L.length, from: L[0].r0, to: L[L.length - 1].r1, delta: L[L.length - 1].r1 - L[0].r0 };
}
// rivals crossed going up (passed) or down (passed back) between from and to
export function crossed(from, to) {
  const up = RIVALS.filter(x => from < x.r && to >= x.r), down = RIVALS.filter(x => to < x.r && from >= x.r);
  return { up: up.sort((a, b) => b.r - a.r), down };
}
const signed = (x) => (x >= 0 ? '+' : '−') + Math.abs(R(x));
// mv = sessionMoves(), m = roadModel at the new rating
// The screen it sits on owns the one gold button; the moment has none
export function momentHTML(mv, m, { start = false } = {}) {
  if (!mv) return '';
  if (start) { // the placement test: no "from" (the 1500 seed means nothing); his first number, placed among the rivals
    const below = RIVALS.filter(x => x.r <= mv.to).sort((a, b) => b.r - a.r)[0];
    return `<div class="rd-moment up" data-road-moment data-start="${R(mv.to)}"><p class="rdm-k">Your starting Table Rating</p><p class="rdm-big" data-count-to="${R(mv.to)}">${R(mv.to)}</p>
      ${below ? `<div class="rdm-pass" data-passed-rival="${below.id}">${faceHTML(below, 56)}<div><b>Already past ${esc(below.name)}</b><small>${esc(below.passLine)} (${esc(below.type.toLowerCase())}s).</small></div></div>` : ''}
      <div class="rdm-bar pre" role="img" aria-label="${goalLine(m)}"><u data-fill="${Math.round(100 * fillOf(m))}" style="--fill:${(100 * fillOf(m)).toFixed(1)}%"></u></div>
      <p class="rdm-next"><span>${goalLine(m)}</span><span>${m.arena.mark}</span></p></div>`;
  }
  const up = mv.delta >= 0.5, cr = crossed(mv.from, mv.to), pass = cr.up[0] || null, back = !up && cr.down[0];
  const gh = !pass && GHOSTS.filter(x => mv.from < x.r && mv.to >= x.r).pop(), gn = gh && nextTarget(mv.to);
  const fill = fillOf(m);
  return `<div class="rd-moment${up ? ' up' : ''}" data-road-moment data-delta="${R(mv.delta)}" data-from="${R(mv.from)}" data-to="${R(mv.to)}">
    <p class="rdm-k">Table Rating</p><p class="rdm-big" data-count-to="${R(mv.delta)}">${signed(mv.delta)}</p>
    <p class="rdm-from"><s>${R(mv.from)}</s> &rarr; <b>${R(mv.to)}</b></p>
    ${pass ? `<div class="rdm-beat" data-passed-rival="${pass.id}"><span class="rdm-duo">${faceHTML(pass, 140, { v: 'beat' })}<b class="rdm-ribbon">Passed</b></span><p class="rdm-bub">“${esc(pass.lose)}” <small>— ${esc(pass.name)}</small></p><p class="rdm-means">${esc(pass.passLine)} now.</p></div>${m.nextRival ? `<div class="rdm-pass" data-next-up="${m.nextRival.id}">${faceHTML(m.nextRival, 48)}<div><b>Next up: ${esc(m.nextRival.name)}</b><small>${R(m.nextRival.r - mv.to)} to pass ${pron(m.nextRival)}.</small></div></div>` : ''}` : ''}
    ${gh ? `<div class="rdm-pass" data-passed-ghost="${gh.id}">${faceHTML(gh, 56)}<div><b>You passed ${esc(gh.name)}</b><small>${esc(gh.passLine)}.${gn ? ` ${R(gn.r - mv.to)} to ${gn.ghost ? esc(gn.name) : 'Kim herself'}.` : ''}</small></div></div>` : ''}
    ${back ? `<div class="rdm-pass back" data-passed-back="${back.id}">${faceHTML(back, 48)}<div><b>${esc(back.name)} is ahead again</b><small>${R(back.r - mv.to)} to pass ${esc(back.short)} again.</small></div></div>` : ''}
    <div class="rdm-bar pre" role="img" aria-label="${goalLine(m)}"><u data-fill="${Math.round(100 * fill)}" style="--fill:${(100 * fill).toFixed(1)}%"></u></div>
    <p class="rdm-next"><span>${goalLine(m)}</span><span>${m.arena.mark}</span></p></div>`;
}
// the moment plays once: the number counts up (about 0.9 s), then the bar fills and the rival card rises (CSS delays).
// Touches only the element it is given; reduced motion shows the end state at once.
export function playMoment(root, reduce = false) {
  const el = root && root.querySelector('[data-road-moment]'); if (!el) return;
  const big = el.querySelector('[data-count-to]'), bar = el.querySelector('.rdm-bar');
  const done = () => bar && bar.classList.remove('pre');
  /* v118 sound on the same beats as the motion: ticks climb with the number, it lands at 0.9 s, the pass fanfare plays as the beaten face rises (1.1 s) */
  const passed = !!el.querySelector('.rdm-beat[data-passed-rival]'), up = !big || +big.dataset.countTo >= 0 || !!el.dataset.start;
  const finale = (at) => { if (typeof setTimeout === 'undefined') return; setTimeout(() => up && SFX.play('land'), at); if (passed) setTimeout(() => SFX.play('pass'), at + 200); };
  if (reduce || !big || typeof requestAnimationFrame === 'undefined') { done(); finale(0); return; }
  finale(900); let lastTick = 0;
  const to = +big.dataset.countTo, start = !!el.dataset.start, from = start ? Math.max(0, to - 400) : 0, t0 = performance.now();
  const fmt = (v) => (start ? String(v) : (v >= 0 ? '+' : '−') + Math.abs(v));
  const tick = (t) => { const k = Math.min(1, (t - t0) / 900), v = Math.round(from + (to - from) * (1 - (1 - k) ** 3)); if (fmt(v) !== big.textContent && t - lastTick > 70 && k < 1) { lastTick = t; SFX.play('tick', k); } big.textContent = fmt(v); if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick); requestAnimationFrame(() => requestAnimationFrame(done));
}

// ---- v121 dopamine audit fix 1: the rival rides along in the session (the chase strip) ----
// r = his table rating now. The strip shows the next rival's face, the distance and a bar from the last passed rival to him.
export function chaseHTML(r) {
  if (!Number.isFinite(r)) return '';
  const x = nextTarget(r); if (!x) return '';
  const lo = (lastTarget(r) || { r: Math.min(r, 1000) }).r;
  const f = Math.max(0, Math.min(1, (r - lo) / Math.max(1, x.r - lo)));
  return `<div class="chase" data-chase="${x.id}" data-chase-r="${R(r)}" data-chase-to="${x.r}" data-chase-lo="${lo}">${faceHTML(x, 28)}
    <span class="ch-txt"><b data-chase-gap>${Math.max(0, R(x.r - r))}</b> to pass ${esc(x.name)}</span><i class="ch-bar" aria-hidden="true"><u style="width:${(100 * f).toFixed(1)}%"></u></i></div>`;
}
// a rated answer moved the rating from -> to: the gap counts down (400 ms, ease-out) with ticks climbing as it closes;
// a miss counts back up quietly in grey. Crossing the rival: the strip turns gold, "Passed <name>" and the one fanfare,
// then the next rival takes the strip. Returns true when a rival was passed.
export function playChase(el, from, to, reduce = false) {
  if (!el || !Number.isFinite(from) || !Number.isFinite(to)) return false;
  const target = +el.dataset.chaseTo, lo = +el.dataset.chaseLo, gapEl = el.querySelector('[data-chase-gap]'), bar = el.querySelector('.ch-bar u');
  const gap = (r) => Math.max(0, R(target - r)), fill = (r) => `${(100 * Math.max(0, Math.min(1, (r - lo) / Math.max(1, target - lo)))).toFixed(1)}%`;
  const passed = to >= target, down = to < from;
  el.dataset.chaseR = R(to); el.classList.toggle('down', down);
  const end = () => {
    gapEl.textContent = gap(to); bar.style.width = fill(to);
    if (!passed) return;
    const x = TARGETS.find(v => v.id === el.dataset.chase);
    el.classList.add('passed'); el.querySelector('.ch-txt').innerHTML = `<b>Passed ${esc(x ? x.name : '')}</b>`; bar.style.width = '100%';
    SFX.play('pass');
    setTimeout(() => { if (!el.isConnected) return; const n = chaseHTML(to); if (!n) return; el.insertAdjacentHTML('afterend', n); if (el.classList.contains('in-bar')) el.nextElementSibling.classList.add('in-bar'); el.remove(); }, reduce ? 600 : 1200);
  };
  if (reduce || typeof requestAnimationFrame === 'undefined') { end(); return passed; }
  const g0 = gap(from), g1 = gap(to), t0 = performance.now(); let last = g0;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / 400), e = 1 - (1 - k) ** 3, g = R(g0 + (g1 - g0) * e);
    if (g !== last) { last = g; if (!down && !passed) SFX.play('tick', 1 - g / Math.max(1, target - lo)); }
    gapEl.textContent = g; bar.style.width = fill(from + (to - from) * e);
    if (k < 1) requestAnimationFrame(step); else end();
  };
  requestAnimationFrame(step); return passed;
}

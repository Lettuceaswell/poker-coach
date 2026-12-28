import './safe-boot.js'; // first: repairs a damaged store before anything loads (B-002)
import './tab-guard.js'; // an older open tab stops saving (B-187)
import { Game } from './engine.js';
import { makeBot, decide, lifeStats } from './bots.js';
import { clubSeat, ROSTER_KEY } from './roster.js';
import { streakDays, practicedToday, weekDays } from './drill-coach.js';
import * as SFX from './sfx.js';
import { installBetDrag } from './bet-drag.js';
import { APP_VERSION } from './model.js';
import { openLab } from './lab.js';
import { rankOf, suitOf, rankLabel, SUIT_GLYPH, describe, evalHand } from './cards.js';
import { mapSpot, handClass, className, strategyAt, decodeStrategy, loadBig, loadPoolBig, treeFor, loadStage, onLoadStage, reachAt, poolTree } from './coach.js';
import { isUnreached, UNREACHED_WORDS } from './mix-util.js';
import { RARE_VIS, spotClass } from './coverage.js';
import { STACK, POSITIONS } from './preflop-tree.js';
import { estimate } from './ranges.js';
import * as pf from './postflop-coach.js';
import * as FL from './flop-lib.js';
import * as H from './history.js';
import * as CLUB from './club-store.js';
import * as LS from './leakstate.js';
import * as TD from './today.js';
import { installLadder } from './ladder-ui.js';
import { preflopDetail, postflopDetail, villainView, storedPreflopGrid, nodeMixes, priceApplies, factsFor, streetLine, replayLine, exploitReason, exploitReasonHTML } from './explain.js';
import { gridHTML } from './grid.js';
import { coachBlocks, explainText, isExpert, spotNums, renderVerdict, pickDir } from './calib-coach.js';
import { openDrills } from './drills.js';
import { installPostflopDrills, startDrills } from './postflop-drills.js';
import { focusOf } from './drill-plan.js';
import * as CPL from './club-post-ladder.js';
import { openQuiz } from './quiz.js';
import { openConcepts, openConceptCard } from './concepts.js';
import { diagBlockHTML, symptomsOf, openDiag } from './diag.js'; /* v12-diag: the hinge questions behind the leaks */
import { dayOf } from './schedule.js';
import { openLibrary, openExport } from './library.js';
import { openReview } from './review.js';
import { openReport } from './report.js';
import * as RD from './reads.js';
import { answerBlocksHTML, answerKindOf, whyDiffHTML, NO_TABLE as NO_TABLE_LABEL } from './answers.js';
import * as BRV from './br-view.js';
import * as G from './grade.js';
import { sizeLessonHTML, handWords } from './size-lesson.js';
import { shortPhrase, preflopName } from './handclass.js';
import * as CP from './club-post.js';
import * as WR from './winrate.js'; // #9 Am I winning? + I-247 The Mimic
import { progressRowsHTML, leakPanelHTML, goalName, orbitCardHTML, closedMomentHTML, reopenMomentHTML, strongHTML, BACK_K } from './club-home.js';
import * as DOORS from './doors.js'; // the four doors and the one table of routes
import { rivalSays } from './rival-says.js';
import * as STAGE from './stage.js';
import { installGlossary, defineIn } from './glossary.js';
import * as PD from './club-post-drills.js';
import * as WU from './warmup.js';
import { LEAK_IDS as CLUB_LEAK_IDS, handClassOf as clubHandClass } from './club-post-leaks.js';
import { createBrClient } from './br-client.js';
import { untrustedPick, sideJudge } from './trust-gate.js';
import { spotFromGame, sanityGate, deciderInput, LIVE_DRAWS } from './postflop/poolbr.js';
import { alsoBigHands } from './club-post-leaks.js';
import * as RETRY from './retry.js'; // his costly hands played again
import * as RG from './regrade.js'; // old marks checked again; brRecord / writeTable
import * as R from './reason.js'; // HEAL W2-DECIDER: every reason / next-time / verdict line
import { loadRules } from './rules.js';
loadRules(); // HEAL W2-DECIDER: the rules registry (data/rules.json) for the Why sheet's tap-open rule body
import { outOfLine } from './pool-answer.js';
import { measuredPace, installClubLessons, todayState as clubTodayState } from './club-lessons-ui.js';
import { progressPanelHTML, bbTrend, clubBbTrend } from './progress.js';
import * as LEDGER from './ledger.js';
import { shapeBlockHTML } from './shape-ui.js';
import { whyFor } from './why.js';
import * as AH from './all-hands.js';
import { leakSentence, leakCost, leakHands, dropThinPairs, leakRank } from './leak-words.js';
import { installKeys, openKeys } from './keys.js';
import { installDesk, deskSpots } from './desk.js';
import { installConsole } from './console.js'; /* ROADMAP F: the desktop management console (I-683, I-608) */
import * as RT from './rating.js';
import * as EX from './exams.js';
import * as RU from './rating-ui.js';
import * as ROAD from './road.js';
import * as OPENS from './opens.js';
import * as SESS from './session-log.js';
import { isMistake as isTableMiss } from './club-post-leaks.js';
import { openAnalysis, rankInSet, ownRange, analysisState, mountHandList, orbitHands } from './analysis.js';
import * as FACES from './faces.js'; /* v120: a face for every player */
import * as ACCT from './account.js'; /* I-531: no hand before a name */

const SB = 5, BB = 10, START = 100 * BB;
const SPEED = { slow: [1200, 2200], normal: [600, 1300], fast: [220, 480] };
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ---------- saved state ----------
const KEY = 'poker-coach-v1';
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const settings0 = { unit: 'bb', fourColor: false, seats: 8, speed: 'normal', autoFold: false, stacks: 'topup', coach: 'after', orbitReview: 'auto', calibration: 'auto', readTable: false, ripple: false, sound: true, music: true, table: 'clubwpt', skipFlop: false, ...saved.settings }; /* v123 (Levi 2026-12-17): turn-order highlight off by default; new installs start at the loose (ClubWPT) table */
// R1 B-013: a new install starts on "After I act" (his own decisions count from hand one); saved settings keep their coach mode
const settings = settings0; settings.autoFold = settings.autoFold === true || settings.autoFold === 'true'; // a phone running the new page with old code once saved it as text
// v2: stacks carry over with an auto top-up to 100 BB (the old 'reset' default hid every win)
if ((saved.version || 1) < 2) settings.stacks = 'topup';
/* v123 (Levi 2026-12-17): the turn-order highlight becomes off by default; saved settings carried the old default (on), so it turns off once */
if (!settings.rippleOff123) { settings.ripple = false; settings.rippleOff123 = true; }
// HEAL W2-CLIMB B-248: Orbit review and Calibration follow the stage ('auto'): off at stages 0-1, a dismissible home card from
// stage 2. Saved settings carried the old default (true) for everyone, so true becomes 'auto' once; an explicit Off stays off.
if (settings.climbV !== 1) { if (settings.orbitReview === true) settings.orbitReview = 'auto'; if (settings.calibration === true) settings.calibration = 'auto'; settings.climbV = 1; }
// v173: the loose table is 8-handed (7 when a seat is open). New installs since v123 started it 6-handed: the Tight table's old default
if (settings.table === 'clubwpt' && !(settings.seats >= 7)) { settings.seats6 = settings.seats6 ?? settings.seats; settings.seats = 8; }
STAGE.setSettings(() => settings);
const session = { hands: 0, net: 0, buyins: 1, pfN: 0, pfGood: 0, t0: Date.now(), ...saved.session };
// HEAL W2-CLIMB B-105 / B-152: the Play tile's recap is the ledger's 'This table' window (since t0). A save from before t0 existed
// starts the window at the first hand of the current table (its last session.hands hands of that game), not at this page load.
if (saved.session && saved.session.hands && !saved.session.t0) { try { const hs = AH.hands({ mode: (saved.settings || {}).table === 'clubwpt' ? 'clubwpt' : 'six', live: false }).map(h => h.t || 0).sort((a, b) => a - b); session.t0 = hs.length ? hs[Math.max(0, hs.length - saved.session.hands)] : Date.now(); } catch { /* keep now */ } }
let hintsLeft = saved.hintsLeft ?? 3;

function save() {
  localStorage.setItem(KEY, JSON.stringify({
    version: 2, settings, session, hintsLeft,
    table: {
      button: game.button,
      players: game.players.map(p => ({ name: p.name, persona: p.persona, stack: p.stack, isHero: !!p.isHero, isBot: !!p.isBot })),
    },
  }));
}

// ---------- table ----------
// ClubWPT table preset (opt-in): 8 seats, 5% rake from pots that see a flop, capped by stake (CLUBWPT.md, 5+ players). Absent = 6-max.
// HEAL W1-WIRE (the W1-POOL hand-off): the cap is a setting keyed by stake, default 6 BB (0.02/0.05 to 0.10/0.20).
const isClub = () => settings.table === 'clubwpt';
const RAKE_CAP_BB = { micro: 20, low: 6, mid: 4 }; /* D12 (2026-12-18): micro 0.40 cap at 0.01/0.02 = 20 BB (S01, worldpokerdeals 2026-11-13) */ // 0.01/0.02 · 0.02/0.05-0.10/0.20 · 0.20/0.50 and up
const rakeCapBB = () => RAKE_CAP_BB[settings.stake] ?? RAKE_CAP_BB.low;
const bbUsd = () => settings.stakeUsd || (settings.stake === 'micro' ? 0.02 : null); /* Levi 2026-12-19: he plays 0.01/0.02 on ClubWPT; dollars follow the stake unless My big blind is set */
const newGame = () => new Game(isClub() ? { sb: SB, bb: BB, rake: { pct: 0.05, capBB: rakeCapBB() } } : { sb: SB, bb: BB });
const botFor = (taken) => (isClub() ? clubSeat(taken) : makeBot(taken)); // ClubWPT: returning regulars (js/roster.js)
let game = newGame();

function seatTable(restore) {
  game = newGame();
  if (restore?.players?.length) {
    for (const p of restore.players) game.addPlayer({ ...p });
    game.button = Math.min(restore.button ?? -1, game.players.length - 1);
  } else {
    game.addPlayer({ name: 'You', stack: START, isHero: true });
    const taken = new Set();
    for (let i = 1; i < settings.seats; i++) game.addPlayer({ ...botFor(taken), stack: START });
    game.button = Math.floor(Math.random() * game.players.length) - 1;
  }
}

function refill() {
  const taken = new Set(game.players.map(p => p.name));
  if (settings.stacks === 'reset') for (const p of game.players) p.stack = START;
  // auto top-up (like online auto-rebuy): short stacks go back to 100 BB, winners keep their chips
  if (settings.stacks === 'topup') for (const p of game.players) if (p.stack < START) { if (p.isHero && p.stack < START / 2) session.topups = (session.topups || 0) + 1; p.stack = START; } // R1 B-050: a top-up counts only below 50 BB (small losses refill quietly)
  game.players.forEach((p, i) => {
    if (p.isHero) {
      if (p.stack < BB) { p.stack = START; session.buyins++; }
    } else if (p.stack < BB) {
      // busted normie leaves, a fresh one sits down
      game.players[i] = { ...game.players[i], ...botFor(taken), stack: START, cards: [], folded: true, last: '', st: null }; // a new player: fresh profile numbers
    }
  });
  while (game.players.length < settings.seats) game.addPlayer({ ...botFor(taken), stack: START });
  while (game.players.length > settings.seats) {
    const idx = game.players.findLastIndex(p => !p.isHero);
    game.players.splice(idx, 1);
    if (game.button >= idx) game.button--;
  }
  if (game.button >= game.players.length) game.button = game.players.length - 1;
}

const hero = () => game.players.find(p => p.isHero);

// ---------- formatting ----------
function num(chips) {
  if (settings.unit === 'chips') return chips.toLocaleString();
  const v = chips / BB;
  return Number.isInteger(v) ? v.toLocaleString() : v.toFixed(1);
}
const unitTag = () => (settings.unit === 'bb' ? '<small>BB</small>' : '');
const amt = (c) => `${num(c)}${unitTag()}`;

function cardHTML(c, cls = '') {
  return `<div class="card s-${suitOf(c)} ${cls}"><span class="rk">${rankLabel(rankOf(c))}</span><span class="st">${SUIT_GLYPH[suitOf(c)]}</span></div>`;
}

// opponent seat spots (left %, top %) by number of opponents, clockwise from hero's left
const SPOTS = {
  1: [[50, 14]],
  2: [[27, 16], [73, 16]],
  3: [[17, 24], [50, 6], [83, 24]],
  4: [[11, 46], [32, 6], [68, 6], [89, 46]],
  5: [[10, 46], [29, 10], [50, 0], [71, 10], [90, 46]],
  6: [[11, 58], [11, 19], [36, 5], [64, 5], [89, 19], [89, 58]],
  7: [[11, 59], [11, 18], [30, 9], [50, 0], [70, 9], [89, 18], [89, 59]],
};

// Phone table (Levi, 2026-12-06): seats are fixed slots fitted to the real seat area, so no seat's label can land on another
// seat or on the board. A seat is a 48 px circle (42 px on short screens) with its last action as a badge on the top edge, the
// card backs tucked under it (stacks live in the tap-to-open profile): TOP px above the circle centre, BOT px below. Sides hold two seats each, the
// rest sit in a top row; slots run clockwise from the hero's left. Returns [left %, top %] of the seat box (top = circle top).
const SLOT_ORDER = { 1: ['TM'], 2: ['T-60', 'T+60'], 3: ['LH', 'TM', 'RH'], 4: ['LL', 'T-60', 'T+60', 'RL'], 5: ['LL', 'LH', 'TM', 'RH', 'RL'],
  6: ['LL', 'LH', 'T-48', 'T+48', 'RH', 'RL'], 7: ['LL', 'LH', 'T-72', 'TM', 'T+72', 'RH', 'RL'] };
function phoneSpots(n, el) {
  const r = el.getBoundingClientRect(), vw = document.documentElement.clientWidth, H = r.height;
  const small = matchMedia('(max-height: 760px)').matches;
  const RAD = small ? 21 : 24, TOP = RAD + 9, BOT = RAD + 12, SIDE = small ? 34 : 38; // no stack under the seat (tap for the profile)
  const yLL = H - BOT - 2, yLH = Math.max(TOP + 1, yLL - (TOP + BOT + 4)), yT = TOP + 1;
  const at = (slot) => {
    if (slot === 'LL') return [SIDE, yLL]; if (slot === 'RL') return [vw - SIDE, yLL];
    if (slot === 'LH') return [SIDE, yLH]; if (slot === 'RH') return [vw - SIDE, yLH];
    const dx = slot === 'TM' ? 0 : +slot.slice(1);
    return [vw / 2 + dx * Math.min(1, vw / 390), yT];
  };
  return (SLOT_ORDER[n] || SLOT_ORDER[7]).map(sl => { const [x, y] = at(sl); return [(x - r.left) / r.width * 100, (y - RAD) / H * 100]; });
}
// what a bet chip says: blinds and calls in BB (or chips), bets and raises as a share of the pot when they were made; all-ins say the amount
/* v120 (Levi 2026-12-17): every bet shows its amount AND its size. The % is the bet as a share of the pot before it (a raise:
   raise-by over the pot after calling), the solver standard; a call or a blind shows the amount only. */
const chipText = (p) => (!p.bet ? '' : p.betPct != null && !p.allIn ? `<b>${num(p.bet)}</b> <small>${p.betPct}%</small>` : `<b>${num(p.bet)}</b>`);

// ---------- render ----------
let boardShown = 0;
let heroStart = null; // his stack when this hand was dealt (R1 B-056 net line)
let heroKey = '';
let acting = -1;

/* saves from before v120 hold 'black' (the old default, never a choice) and 'navy': both are today's blue */
const clothOf = () => (['green', 'red', 'dark'].includes(settings.felt) ? settings.felt : 'blue');
function applySettings() {
  SFX.setOn(settings.sound !== false); SFX.setMusic(settings.music !== false);
  document.body.dataset.table = isClub() ? 'clubwpt' : '6max';
  document.querySelectorAll('[data-six]').forEach(b => { b.hidden = isClub(); });
  document.querySelectorAll('[data-club]').forEach(b => { b.hidden = !isClub(); });
  $('tableNote').hidden = false; $('tableNote').textContent = isClub() ? `Like ClubWPT Gold: 8 players who call too much. 5% rake, at most ${rakeCapBB()} BB; 100 BB stacks.` : 'For later: 6 players who play tighter, each with one leak. Not pros yet.';
  document.body.classList.toggle('four', settings.fourColor);
  document.body.dataset.cloth = clothOf();
  document.body.classList.toggle('no-ripple', settings.ripple === false);
  /* v120 one look: the five Looks are gone; the navy jewel is the app. v175 (Levi 2026-12-25): the table's cloth colour is his again */
  $('unitBtn').textContent = settings.unit === 'bb' ? 'BB' : 'Chips';
  $('coachTog').classList.toggle('on', settings.coach === 'always');
  $('coachTog').querySelector('.ct-lbl').textContent = settings.coach === 'always' ? 'Coach on' : settings.coach === 'after' ? 'After I act' : 'Coach off';
  // R1 B-044: the game and the unit, not "NLHE 5/10" (read as real stakes); short, so the Analysis button fits beside it
  /* I-041: at the loose table the middle of the top bar is the Skip to the flop switch (it held a label that never changed) */
  $('blinds').classList.toggle('has-skip', isClub());
  if (isClub()) {
    if (!$('skipBtn')) $('blinds').innerHTML = '<button id="skipBtn" class="skip-btn" type="button" role="switch"><span class="ct-sw"></span><span class="skip-lbl">Skip to flop</span></button>';
    $('skipBtn').classList.toggle('on', !!settings.skipFlop); $('skipBtn').setAttribute('aria-checked', String(!!settings.skipFlop));
    $('skipBtn').title = 'The coach plays your hands before the flop. You play from the flop on.';
  } else $('blinds').textContent = settings.unit === 'bb' ? `${settings.seats}-max` : `${SB}/${BB} chips`;
  $('unitBtn').setAttribute('aria-label', settings.unit === 'bb' ? 'Amounts in big blinds (tap for chips)' : 'Amounts in chips (tap for big blinds)');
  $('unitBtn').title = $('unitBtn').getAttribute('aria-label');
  document.querySelectorAll('.seg').forEach(seg => {
    const k = seg.dataset.key, cur = k === 'table' ? (settings.table || '6max') : k === 'felt' ? clothOf() : k === 'stake' ? (settings.stake || 'low') : k === 'stakeUsd' ? (settings.stakeUsd ?? 'off') : k === 'stageOverride' ? (settings.stageOverride ?? 'auto') : k === 'aimHigher' ? (settings.aimHigher === true) : settings[k]; // HEAL W2-CLIMB: defaults of the new rows
    seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', String(cur) === b.dataset.v));
  });
  { // HEAL W2-CLIMB: Aim higher shows from stage 4 (B-231); the stage test row stays hidden until revealed (5 taps on the stats line)
    const st = STAGE.computeStage({ ...STAGE.inputs(), override: null });
    $('aimRow').hidden = !(st >= 4 || settings.aimHigher === true);
    $('stageRow').hidden = !(settings.stageOverride != null && settings.stageOverride !== 'auto') && !stageRowShown;
  }
  const net = session.net / BB;
  const acc = session.pfN ? ` · Preflop ${Math.round(100 * session.pfGood / session.pfN)}% (${session.pfN})` : '';
  const as = AH.assistedCount({ mode: isClub() ? 'clubwpt' : 'six' }); // this table's store (B-009, B-013)
  $('sessionStats').textContent = `Hands ${session.hands} · Net ${net >= 0 ? '+' : ''}${net.toFixed(1)} BB${acc} · Assisted ${as.assisted} of ${as.all} decisions (not counted)`;
}

// HEAL W2-CLIMB: the hidden stage test row (B-231 debug override): 5 taps on the settings stats line reveal it
let stageRowShown = false, statTaps = 0, statT = 0;
$('sessionStats').addEventListener('click', () => { const t = performance.now(); statTaps = t - statT < 800 ? statTaps + 1 : 1; statT = t; if (statTaps >= 5) { stageRowShown = true; $('stageRow').hidden = false; } });
// R1 B-013: whenever the coach is turned on, say once that these decisions do not count
let noteTimer = 0, coachNoteDue = false;
function coachOnNote() {
  let el = document.getElementById('coachNote');
  if (!el) { el = document.createElement('div'); el.id = 'coachNote'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = 'Coach on: not counted';
  const hb = $('heroBox').getBoundingClientRect(); // over the top of his seat box (the switch he just used), clear of the board and the buttons
  if ($('panel').classList.contains('on')) { el.classList.remove('on'); return; } // the panel says it itself (READING: no toast over the panel)
  if (hb.width && !$('menu').classList.contains('on')) { el.style.left = Math.round(hb.left + hb.width / 2) + 'px'; el.style.top = Math.round(hb.top + 8) + 'px'; el.style.bottom = 'auto'; }
  else { el.style.left = ''; el.style.top = ''; el.style.bottom = ''; }
  el.classList.add('on'); clearTimeout(noteTimer); noteTimer = setTimeout(() => el.classList.remove('on'), 2600);
}

function winnersSet() {
  const r = game.result;
  if (!r) return new Map();
  const best = r.winners[0]?.score;
  const m = new Map();
  for (const w of r.winners) if (!r.showdown || w.score === best) m.set(w.seat, w);
  return m;
}

// what each seat took from the pot: every winner of every pot (split shares and side pots included)
function payouts() {
  const m = new Map();
  for (const w of game.result?.winners || []) if (w.amount > 0) m.set(w.seat, (m.get(w.seat) || 0) + w.amount);
  // what a winner won excludes their own uncalled bet coming back (fold to a shove: +1.5 BB, not +101.5)
  const ins = game.players.map(p => p.totalIn || 0);
  for (const [i, v] of m) { const others = Math.max(0, ...ins.filter((_, j) => j !== i)); const back = Math.max(0, ins[i] - others); const net = v - back; if (net > 0) m.set(i, net); else m.delete(i); }
  return m;
}
const wonLabel = (c) => `+${num(c)}${settings.unit === 'bb' ? ' BB' : ''}`;

// ---------- position ripple ----------
// A white light starts at the button and runs clockwise around every seat (yours
// included). New hand: 3 laps; then every ~6 s after it finishes: 2 laps. Each run
// lands back on the button, which then keeps its normal pulse. Never on results.
let sweepStart = -1e9, sweepOrder = new Map(), sweepN = 0, sweepLaps = 3;
const SWEEP_STEP = 100, SWEEP_GAP = 5000, SWEEP_HOLD = 650, SWEEP_FADE = 250, SWEEP_REST = 0, SWEEP_LEAD = 300;
function startSweep(laps = 3) {
  const ps = game.players;
  const seated = (p) => !p.out;
  sweepOrder = new Map();
  let i = game.button;
  for (let k = 0; k < ps.length && i >= 0; k++) {
    if (sweepOrder.has(i)) break;
    sweepOrder.set(i, k);
    i = game.next(i, seated);
  }
  sweepN = sweepOrder.size;
  sweepLaps = laps;
  sweepStart = performance.now();
  applySweep();
}
// one lap: each seat lights in turn and STAYS lit, all lit together for SWEEP_HOLD, then all fade
const lapMs = () => SWEEP_LEAD + sweepN * SWEEP_STEP + SWEEP_HOLD + SWEEP_FADE + SWEEP_REST;
const sweepTotal = () => sweepLaps * lapMs();
function sweepKeyframes(i) {
  const L = lapMs(), on = SWEEP_LEAD + sweepOrder.get(i) * SWEEP_STEP, end = SWEEP_LEAD + sweepN * SWEEP_STEP + SWEEP_HOLD;
  const isBtn = i === game.button;
  const off = isBtn ? { boxShadow: '0 0 8px rgba(255,255,255,.18)' } : { borderColor: 'rgba(255,255,255,.18)', boxShadow: '0 0 0 0 rgba(255,255,255,0)' };
  const lit = isBtn ? { boxShadow: '0 0 0 4px rgba(255,255,255,.22), 0 0 24px rgba(255,255,255,.7)' }
    : { borderColor: 'rgba(255,255,255,.95)', boxShadow: '0 0 0 3px rgba(255,255,255,.2), 0 0 20px rgba(255,255,255,.6)' };
  const f = (t, st) => ({ offset: Math.min(1, t / L), ...st });
  return [f(0, off), f(on, off), f(on + 100, lit), f(end, lit), f(end + SWEEP_FADE, off), f(L, off)];
}
// (re)start the animations on the circles now on screen, in sync with the ripple clock
function applySweep() {
  const heroI = game.players.findIndex(p => p.isHero);
  const els = [...document.querySelectorAll('#seats .seat')].map(el => [+el.id.slice(5), el.querySelector('.pos')]);
  els.push([heroI, $('heroPos')]);
  const t = performance.now() - sweepStart;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const [i, el] of els) {
    if (!el || !el.animate) continue;
    el.getAnimations().forEach(a => { if (a.id === 'sweep') a.cancel(); });
    if (calm || settings.ripple === false || !sweepOrder.has(i) || t >= sweepTotal()) continue;
    const a = el.animate(sweepKeyframes(i), { duration: lapMs(), iterations: sweepLaps, id: 'sweep', easing: 'linear' });
    a.currentTime = t;
  }
}
setInterval(() => {
  if (paused || !game || game.handOver) return;
  if (performance.now() - sweepStart > sweepTotal() + SWEEP_GAP) startSweep(2);
}, 250);

// ---------- the winning five cards ----------
let winCards = new Set();
function bestFive(seven) {
  let best = -1, set = null;
  for (let a = 0; a < seven.length; a++) for (let b2 = a + 1; b2 < seven.length; b2++) {
    const five = seven.filter((_, k) => k !== a && k !== b2);
    const v = evalHand(five);
    if (v > best) { best = v; set = five; }
  }
  return set || [];
}
function winningCards(wins) {
  const out = new Set();
  if (!game.handOver || !game.result?.showdown || (game.board || []).length < 5) return out;
  for (const [i] of wins) for (const c of bestFive([...game.players[i].cards, ...game.board])) out.add(c);
  return out;
}

// ---------- chips fly to the pot, pot flies to the winner ----------
function fly(fromEl, toEl, html, cls = 'fly-chip') {
  if (!fromEl || !toEl || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = fromEl.getBoundingClientRect(), z = toEl.getBoundingClientRect();
  if (!a.width) return;
  const f = document.createElement('div');
  f.className = cls; f.innerHTML = html;
  f.style.left = a.left + 'px'; f.style.top = a.top + 'px';
  document.body.appendChild(f);
  requestAnimationFrame(() => {
    f.style.transform = `translate(${z.left + z.width / 2 - a.left - a.width / 2}px, ${z.top + z.height / 2 - a.top - a.height / 2}px) scale(.8)`;
    f.style.opacity = '0.0';
  });
  setTimeout(() => f.remove(), 520);
}
function chipsToPot() {
  document.querySelectorAll('#seats .bet-chip, #heroBet').forEach(c => { if (c.textContent.trim()) fly(c, $('pot'), c.dataset.amt || c.textContent); });
}
function potToWinners() {
  const wins = winnersSet();
  const src = $('pot').textContent.trim() ? $('pot') : $('board');
  for (const [i, w] of wins) {
    const target = game.players[i].isHero ? $('heroPos') : document.querySelector(`#seat-${i} .pos`);
    fly(src, target, num(w.amount), 'fly-chip big');
  }
}

function render() {
  const ps = game.players;
  const heroI = ps.findIndex(p => p.isHero);
  const opps = ps.map((p, i) => i).filter(i => i !== heroI);
  // clockwise order starting from hero's left
  const order = opps.map(i => (i - heroI + ps.length) % ps.length).sort((a, b) => a - b).map(k => (k + heroI) % ps.length);
  const spots = (document.body.classList.contains('desk') ? deskSpots(order.length, $('seats')) : phoneSpots(order.length, $('seats'))) || SPOTS[5];
  const wins = winnersSet();
  const pays = game.handOver ? payouts() : new Map();
  const pos = game.positions();
  winCards = winningCards(wins);

  const oldFaces = new Map([...$('seats').querySelectorAll('.seat-face')].map(f => [f.closest('.seat').id, f])); /* v123: kept across renders (see below) */
  $('seats').innerHTML = order.map((i, k) => {
    const p = ps[i];
    const [x, y] = spots[k];
    const showCards = game.handOver && p.shown && !p.folded && p.cards.length;
    const w = wins.get(i);
    const cls = ['seat', p.folded && !p.out ? 'folded' : '', p.out ? 'out' : '', i === acting ? 'acting' : '', w ? 'winner' : ''].join(' ');
    // no usernames (Levi, 2026-11-28): the seat shows its position, cards, last action and stack only
    const label = p.last && !game.handOver ? `<span class="nm last-${p.last.toLowerCase()}" style="color:${p.last === 'Fold' ? '#c8c8cc' : p.last === 'Check' || p.last === 'Call' ? '#d0d0d4' : '#ffb4a8'}">${p.last}</span>` : '';
    const mini = showCards ? `<div class="mini">${p.cards.map(c => cardHTML(c, winCards.has(c) ? 'hilite' : '')).join('')}</div>`
      : !p.folded && !p.out ? '<div class="opp-backs"><div class="card back"></div><div class="card back"></div></div>' : '';
    const paid = pays.get(i);
    const below = paid ? `<span class="bet-chip won">${wonLabel(paid)}</span>` : `<span class="bet-chip${p.betPct != null && !p.allIn && p.bet ? ' pct' : ''}" data-amt="${p.bet ? num(p.bet) : ''}">${chipText(p)}</span>`;
    const dx = Math.round(Math.sign(50 - x) * Math.min(26, Math.abs(50 - x) * 0.7));
    return `<div class="${cls}" id="seat-${i}" style="left:${x}%;top:${y}%;--dx:${dx}px">
      <div class="ava-wrap"><div class="pos seat-face ${pos[i] === 'BTN' ? 'btn-pos' : ''}" style="${FACES.faceStyle(p.name)}"><b class="pos-tag">${pos[i]}</b></div>
        <div class="timer"></div>${mini}</div>
      <div class="seat-line">${label}<span class="stk">${num(p.stack)}</span></div>
      ${below}
    </div>`;
  }).join('');
  /* v123 (Levi 2026-12-17: faces vanished for a split second on every action): the ring is rebuilt each render, and a new
     element repaints its picture from scratch, which flashes on the iPhone. The same player's old face element goes back in,
     with only its tag and classes updated, so the picture itself is never rebuilt. */
  $('seats').querySelectorAll('.seat-face').forEach(nf => { const id = nf.closest('.seat').id, of = oldFaces.get(id);
    if (of && of.style.backgroundPosition === nf.style.backgroundPosition && of.style.backgroundImage === nf.style.backgroundImage) {
      of.className = nf.className; if (of.innerHTML !== nf.innerHTML) of.innerHTML = nf.innerHTML; nf.replaceWith(of); } });

  // board
  const b = game.board || [];
  if (b.length < boardShown) boardShown = 0;
  const sd = game.handOver && game.result?.showdown && winCards.size;
  $('board').innerHTML = [0, 1, 2, 3, 4].map(k => (k < b.length
    ? cardHTML(b[k], [k >= boardShown ? 'deal' : '', sd ? (winCards.has(b[k]) ? 'hilite' : 'lowlite') : ''].join(' '))
    : '<div class="card back slot"></div>')).join('');
  boardShown = b.length;
  { const sr = $('seats').getBoundingClientRect(), pr = document.querySelector('.pot-row')?.getBoundingClientRect(); if (pr && sr.height) $('seats').style.setProperty('--felt-under', Math.max(0, Math.round(pr.bottom - sr.bottom + 6)) + 'px'); } /* v120: the felt runs under the board and the pot */

  // pot + status
  $('pot').innerHTML = game.handOver ? '' : `<span class="pot-lbl">Pot</span>${amt(game.totalPot)}`;
  $('status').style.setProperty('--potw', ($('pot').offsetWidth ? $('pot').offsetWidth + 10 : 0) + 'px');
  const r = game.result;
  if (game.handOver && r) {
    const top = r.winners[0];
    const names = [...wins.keys()].map(i => (ps[i].isHero ? 'You' : game.positions()[i] || 'Seat'));
    const total = [...payouts().values()].reduce((s, v) => s + v, 0);
    const verb = names.length > 1 ? 'split' : names[0] === 'You' ? 'win' : 'wins';
    // R1 B-056: what this hand did to his stack, under who won the pot (net, so a win shows what he gained, not the gross pot)
    const dn = heroStart != null && !hero().out ? hero().stack - heroStart : null;
    const u = settings.unit === 'bb' ? ' BB' : '';
    const netLine = dn == null ? '' : `<br><span class="net-line" data-net="${+(dn / BB).toFixed(2)}">${dn > 0 ? `You: +${num(dn)}${u}` : dn < 0 ? `You lost ${num(-dn)}${u}` : 'You: even (0)'}</span>`;
    handEnd = { steps: handSteps, net: dn, hand: game.handNo };
    const recap = `<span data-recap-slot>${recapLineHTML()}</span>`;
    $('status').innerHTML = `${recap}<b>${names.join(' & ')}</b> ${verb} ${amt(total).replace(/(\d)(<|[A-Za-z])/, '$1 $2')}${r.showdown && top?.hand ? ` · ${top.hand}` : ''}${netLine}${graded && settings.coach !== 'off' ? `<br><span class="prev-chip" data-kept-grade>${prevGradeHTML(false)}</span>` : ''}`;
  } else if (coachHTML()) {
    $('status').innerHTML = keptLineHTML(coachHTML());
  } else {
    const st = game.street ? game.street[0].toUpperCase() + game.street.slice(1) : '';
    $('status').textContent = heroTurn && settings.coach !== 'always' && lastSizeLabel ? `${st} · ${lastSizeLabel} is ${lastSizeMine ? 'your last size here' : 'the standard size here'}` : st;
  }

  $('status').classList.toggle('why-tap', !!(graded && graded.why && !game.handOver && !heroTurn && $('status').querySelector('.grade'))); // not on his turn: the next decision would see it
  // hero
  const h = hero();
  const heroPaid = pays.get(heroI);
  $('heroBet').innerHTML = heroPaid ? wonLabel(heroPaid) : chipText(h);
  $('heroBet').dataset.amt = h.bet ? num(h.bet) : '';
  $('heroBet').classList.toggle('won', !!heroPaid);
  $('heroPos').innerHTML = `<b class="pos-tag">${pos[heroI]}</b>`;
  $('heroPos').className = 'pos hero-pos hero-face' + (pos[heroI] === 'BTN' ? ' btn-pos' : '');
  $('heroBox').classList.toggle('turn', heroTurn);
  $('heroStack').textContent = num(h.stack);
  // the stack alone misleads with top-ups (losses refilled to 100 BB, wins kept): this table's real result sits under it
  { const n = session.net / BB; $('heroNet').innerHTML = session.hands ? `Table ${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(1)} BB${session.topups ? `<span class="hn-tu">${session.topups} top-up${session.topups > 1 ? 's' : ''}</span>` : ''}` : ''; }
  { const full = h.cards.length ? (h.folded ? describe(h.cards) : ownHand(h.cards, b)) : '';
    $('heroHand').textContent = boxHand(h.cards, h.folded ? [] : b, full); $('heroHand').title = full; } // R1 B-048: one line, never over the position circle
  $('heroBox').classList.toggle('winner', wins.has(heroI));
  renderHeroCards(h);
  renderActions();
  applySweep();
  placeTable();
  desk.sync();
}

// R1 B-048: the seat box has room for one line: long hand names use rank letters ("Two Pair, Kings & Fives" -> "Two Pair, K & 5")
const RANK_W = { Aces: 'A', Kings: 'K', Queens: 'Q', Jacks: 'J', Tens: 'T', Nines: '9', Eights: '8', Sevens: '7', Sixes: '6', Fives: '5', Fours: '4', Threes: '3', Twos: '2',
  Ace: 'A', King: 'K', Queen: 'Q', Jack: 'J', Ten: 'T', Nine: '9', Eight: '8', Seven: '7', Six: '6', Five: '5', Four: '4', Three: '3', Two: '2' };
// B-069: name HIS holding, never the board's pair ("ace high, board paired", "top pair, good kicker (K)"): size-lesson handWords
// on the flop and later; preflop and made hands keep the card-name words. Used by the live coach line (so rec.hand) and the hero box.
function ownHand(cards, board) {
  // preflop: the hand in words from handclass.js ("pocket 4s", "king-8 offsuit"; boxHand capitalises), not "Pair of Fours" /
  // "King High" (B-206, the W1-HAND hand-off)
  if (cards.length === 2 && !(board && board.length >= 3)) return preflopName(cards);
  const all = [...cards, ...(board || [])], made = describe(all);
  const w = board && board.length >= 3 && cards.length === 2 ? handWords(cards, board) : null;
  return w && w !== made.toLowerCase() ? w : made;
}
// hero box: one line (B-048 / rule T12). Card-name words go through shortHand; handWords phrases drop the bracket and, if still
// long, keep the part before the comma (the full phrase is the title)
function boxHand(cards, board, full) {
  if (!full || full === describe([...cards, ...(board || [])])) return cardWordsFit(full || '', 17);
  const t = shortPhrase(full, 15); // js/handclass.js: one source for the short forms (B-196, B-227)
  return t.charAt(0).toUpperCase() + t.slice(1);
}
// the coach line's top row is one line beside Why? and the pot: handWords phrases lose the bracket and, when long, keep the
// part before the comma ("jack high"); the full phrase stays in rec.hand, the grade line and the Why panel
function lineHand(t) {
  if (!t) return t;
  const s = shortPhrase(t, 20); // B-227: "pocket 4s", "two pair, K & 6"; the bracket and long form stay in rec.hand
  if (s === s.toLowerCase()) return s;
  // card-name words ("Full House, Queens over Fives"): rank letters like the hero box, and only the head when still long
  // ("Full House"), so the top row never runs under the pot (rule T10); the full name stays in the Why title
  return cardWordsFit(s, 16);
}
// card-name words on one line: rank letters ("Full House, Q over 5"), then only the head ("Full House") when still longer than max
function cardWordsFit(t, max) { const h = shortHand(t); return h.length > max ? h.split(', ')[0] : h; }
function shortHand(t) {
  if (t.length <= 15) return t;
  const [head, ...rest] = t.split(', ');
  return rest.length ? `${head}, ${rest.join(', ').replace(/\b(Aces|Kings|Queens|Jacks|Tens|Nines|Eights|Sevens|Sixes|Fives|Fours|Threes|Twos|Ace|King|Queen|Jack|Ten|Nine|Eight|Seven|Six|Five|Four|Three|Two)\b/g, (w) => RANK_W[w])}` : t;
}

// Bet chips and the two card backs of each opponent are placed from the real rects of the seat parts, the board and
// the other chips, not from fixed offsets: every candidate spot around the avatar is tested and the nearest free one wins.
function placeTable() {
  const seatsEl = $('seats'), sr = seatsEl.getBoundingClientRect(), vw = document.documentElement.clientWidth;
  const board = $('board').getBoundingClientRect();
  const R = (e) => e.getBoundingClientRect();
  const hit = (a, b, m = 3) => a.left < b.right + m && a.right > b.left - m && a.top < b.bottom + m && a.bottom > b.top - m;
  const seats = [...seatsEl.querySelectorAll('.seat')];
  const desk = document.body.classList.contains('desk'); // desktop: the board sits inside the oval, seats flank it; block the board and pot text, not a full-width band
  const potR = desk ? R($('pot').parentElement) : null;
  const fixed = desk ? [{ left: board.left, right: board.right, top: board.top - 1, bottom: board.bottom + 1 }, { left: potR.left, right: potR.right, top: potR.top, bottom: potR.bottom }]
    : [{ left: 0, right: vw, top: board.top - 1, bottom: board.bottom + 1 }]; // board cards and empty slots
  const info = seats.map(s => {
    const ava = R(s.querySelector('.pos')), sb = R(s);
    for (const e of s.querySelectorAll('.pos, .pos-tag, .nm, .stk, .mini .card, .opp-backs .card')) fixed.push(R(e)); // backs are pinned to their seat's circle (CSS), chips avoid them
    return { s, ava, sb, cx: (ava.left + ava.right) / 2, cy: (ava.top + ava.bottom) / 2 };
  });
  const mid = { x: vw / 2, y: sr.top + sr.height * 0.55 };
  const placed = [];
  const sizes = new Map(); for (const q of info) for (const e of [q.s.querySelector('.bet-chip')]) if (e) sizes.set(e, [e.offsetWidth, e.offsetHeight]);
  const put = (el, seat, pref) => {
    if (!el) return;
    const [w, h] = sizes.get(el); if (!w || !h) return; // layout size, read before any write so there is one reflow, not one per element; a pop-in animation's scale must not shrink the reserved spot
    el.style.left = '0px'; el.style.top = '0px'; el.style.translate = 'none';
    let best = null;
    const near = fixed.filter(f => hit(f, { left: seat.cx - 170 - w / 2, right: seat.cx + 170 + w / 2, top: seat.cy - 150 - h / 2, bottom: seat.cy + 170 + h / 2 }, 3)); // only blockers inside the search window can matter
    const scan = (x0, x1, y0, y1, step) => { for (let dy = y0; dy <= y1; dy += step) for (let dx = x0; dx <= x1; dx += step) {
      const cx = seat.cx + dx, cy = seat.cy + dy, r = { left: cx - w / 2, right: cx + w / 2, top: cy - h / 2, bottom: cy + h / 2 };
      if (r.left < 2 || r.right > vw - 2 || r.top < sr.top - 2 || r.bottom > (desk ? sr.bottom + 2 : board.top - 3)) continue;
      const gx = Math.max(seat.ava.left - r.right, r.left - seat.ava.right, 0), gy = Math.max(seat.ava.top - r.bottom, r.top - seat.ava.bottom, 0);
      const cost = Math.hypot(gx, gy) + pref * Math.hypot(cx - mid.x, cy - mid.y) * 0.12;
      if (best && cost >= best.cost) continue; // cheap test first: a spot that cannot beat the best never needs the collision scan
      let ok = true;
      for (const f of near) if (hit(r, f)) { ok = false; break; }
      if (ok) for (const f of placed) if (hit(r, f)) { ok = false; break; }
      if (!ok) continue;
      best = { cost, r, dx, dy };
    } };
    scan(-170, 170, -150, 170, 8); // coarse pass, then refine around the winner at 2 px: same quality, a fraction of the main-thread time
    if (best) scan(best.dx - 8, best.dx + 8, best.dy - 8, best.dy + 8, 2);
    if (!best) { el.style.left = ''; el.style.top = ''; el.style.translate = ''; el.classList.add('unplaced'); return; }
    el.classList.remove('unplaced');
    const sbx = seat.sb.left, sby = seat.sb.top;
    el.style.left = Math.round(best.r.left - sbx) + 'px'; el.style.top = Math.round(best.r.top - sby) + 'px';
    placed.push(best.r);
  };
  // nothing moved since the last placement (same rects, sizes and already-placed spots): keep it, no re-search
  const sig = [Math.round(vw), Math.round(sr.top), Math.round(board.top), ...fixed.map(f => Math.round(f.left) + ',' + Math.round(f.top) + ',' + Math.round(f.right) + ',' + Math.round(f.bottom)),
    ...info.map(q => [q.s.querySelector('.opp-backs'), q.s.querySelector('.bet-chip')].map(e => e ? e.offsetWidth + 'x' + e.offsetHeight + '@' + e.style.left + ',' + e.style.top : '-').join('|'))].join(';');
  if (sig === placeSig) return;
  // phone: each chip sits in front of its own seat, on the line from the circle toward the pot; the nearest free spot along
  // that line wins, turning off it by at most 45 degrees (rules T2-T4 in tools/table-rules.js). Desktop keeps the free search.
  const front = (el, seat) => {
    if (!el) return;
    const [w, h] = sizes.get(el); if (!w || !h) return;
    el.style.left = '0px'; el.style.top = '0px'; el.style.translate = 'none';
    const tx = vw / 2, ty = board.top - 24, base = Math.atan2(ty - seat.cy, tx - seat.cx);
    let best = null;
    for (const da of [0, 12, -12, 24, -24, 36, -36, 45, -45]) {
      const a = base + da * Math.PI / 180;
      for (let d = 18; d <= 74; d += 2) {
        const cost = d + Math.abs(da) * 1.1; if (best && cost >= best.cost) break;
        const cx = seat.cx + d * Math.cos(a), cy = seat.cy + d * Math.sin(a), r = { left: cx - w / 2, right: cx + w / 2, top: cy - h / 2, bottom: cy + h / 2 };
        if (r.left < 2 || r.right > vw - 2 || r.top < sr.top - 2 || r.bottom > board.top - 3) continue;
        let ok = true;
        for (const o of info) if (o !== seat && Math.hypot(cx - o.cx, cy - o.cy) <= d) { ok = false; break; } // never nearer another player
        if (ok) for (const f of fixed) if (hit(r, f)) { ok = false; break; }
        if (ok) for (const f of placed) if (hit(r, f, 2)) { ok = false; break; }
        if (ok) { best = { cost, r }; break; }
      }
    }
    if (!best) { el.style.left = ''; el.style.top = ''; el.style.translate = ''; el.classList.add('unplaced'); return; }
    el.classList.remove('unplaced');
    el.style.left = Math.round(best.r.left - seat.sb.left) + 'px'; el.style.top = Math.round(best.r.top - seat.sb.top) + 'px';
    placed.push(best.r);
  };
  // chips avoid every label, the pinned card backs, the board and each other
  info.forEach(q => (desk ? put : front)(q.s.querySelector('.bet-chip'), q, 1));
  placeSig = [Math.round(vw), Math.round(sr.top), Math.round(board.top), ...fixed.map(f => Math.round(f.left) + ',' + Math.round(f.top) + ',' + Math.round(f.right) + ',' + Math.round(f.bottom)),
    ...info.map(q => [q.s.querySelector('.opp-backs'), q.s.querySelector('.bet-chip')].map(e => e ? e.offsetWidth + 'x' + e.offsetHeight + '@' + e.style.left + ',' + e.style.top : '-').join('|'))].join(';');
}
let placeSig = '';
addEventListener('resize', () => { try { placeTable(); } catch {} });
if (window.ResizeObserver) new ResizeObserver(() => { try { placeTable(); } catch {} }).observe($('seats'));

function renderHeroCards(h) {
  const key = game.handNo + ':' + h.cards.join(',');
  const el = $('heroCards');
  if (key !== heroKey) {
    heroKey = key;
    el.className = 'hero-cards';
    el.style.transform = ''; el.style.opacity = '';
    el.innerHTML = h.cards.map(c => cardHTML(c, 'deal')).join('') + '<span class="hint">swipe up to fold</span>';
  }
  el.classList.toggle('mucked', h.folded && !h.out);
  el.querySelectorAll('.card').forEach((c, k) => c.classList.toggle('hilite', !!(h.cards[k] !== undefined && winCards.has(h.cards[k]) && game.handOver)));
  el.classList.toggle('queued', pre === 'checkfold' && !h.folded);
  const hint = el.querySelector('.hint');
  if (hint) { const L = heroTurn ? game.legal() : null; hint.classList.toggle('on', !!L && !L.canCheck && (hintsLeft > 0 || !L.canRaise)); } // B-301: when the one button is Call (an all-in), the way to fold is always named
}

// ---------- actions ----------
let heroTurn = false;
let heroResolve = null;
let nextResolve = null;
// advance action picked while waiting: null | 'checkfold' | 'check' | 'call' | 'callany'
let pre = null;
let preCall = 0;
// R1 B-008: the pre-action row appears where Call/Check/Next just were, so a fast second tap used to arm it. Taps on it are
// ignored for PRE_GUARD ms after it appears (rowKind changes into 'pre'), and an armed button is loud (amber, check mark).
const PRE_GUARD = 400;
let rowKind = '', preRowAt = 0;
let selTo = 0;        // raise size picked for this decision
let selLabel = '';
let lastSizeLabel = ''; // the chip the decision opened on (his last size for this spot); marked, never changed by a solve

const clampTo = (L, to) => Math.max(L.minTo, Math.min(L.maxTo, Math.round(to / SB) * SB));

// which kind of sizing decision this is
function spot(L) {
  if (game.street === 'preflop') return game.currentBet <= BB ? 'open' : 'vsRaise';
  return L.currentBet === 0 ? 'bet' : 'vsBet';
}
const PREF_DEFAULT = { open: '2.5x', vsRaise: '3x', bet: '50%', vsBet: '3x' };
// Remembered sizes are per situation and seat (a 5x 3-bet from the BB no longer becomes the default on the button).
// Defaults follow the solver tree: 3-bet 3x in position, 4.5x from the SB, 5x from the BB; 4-bet 2.5x.
function prefKey(L) {
  const k = spot(L);
  if (k !== 'vsRaise') return k;
  const sit = preflopSit(), pos = game.positions()[game.players.indexOf(hero())];
  return `${sit}|${pos}`;
}
function prefDefault(L) {
  const k = spot(L);
  if (k !== 'vsRaise') return PREF_DEFAULT[k];
  const sit = preflopSit(), pos = game.positions()[game.players.indexOf(hero())];
  if (sit !== 'vs open') return '2.5x';
  return pos === 'SB' ? '4.5x' : pos === 'BB' ? '5x' : '3x';
}

// [label, raise-to] quick sizes for the current decision, deduped after clamping (Levi, 2026-12-06: Min first, All-in last, both always shown).
// Postflop bets use four pot shares: 33% (small, wide range bets on dry boards), 50%, 75% (value and polar bets: loose pools call
// too wide, so value bets size up) and Pot (big value / stations / polar turn and river). Raises and preflop stay in x of the bet.
const SIZE_SETS = { open: [2.5, 3, 4], vsRaise: [3, 4, 5], bet: [33, 50, 75], vsBet: [2.5, 3, 4] };
function sizes(L) {
  const pot = game.totalPot;
  const frac = (f) => game.currentBet + f * (pot + L.toCall);
  const k = spot(L);
  const list = [['Min', L.minTo]];
  if (k === 'open') for (const m of SIZE_SETS.open) list.push([`${m}x`, m * BB]);
  else if (k === 'bet') for (const p of SIZE_SETS.bet) list.push([`${p}%`, frac(p / 100)]);
  else for (const m of SIZE_SETS[k]) list.push([`${m}x`, m * game.currentBet]);
  list.push(['Pot', frac(1)]);
  const out = [], seen = new Set();
  for (const [l, v] of list) {
    const to = clampTo(L, v);
    if (to >= L.maxTo || seen.has(to)) continue;
    if (l !== 'Min' && to <= L.minTo) continue;
    seen.add(to); out.push([l, to]);
  }
  out.push(['All-in', L.maxTo]);
  return out;
}

// The size a decision opens on: the coach's raise size when the coach is showing (so the green button is the coach's whole
// play), otherwise the minimum legal raise (Levi, 2026-12-06).
function pickDefault(L) {
  const list = sizes(L);
  const rs = (noPick(cs) ? [] : cs?.mix || []).filter(m => m.t === 'r');
  const r = !noPick(cs) && cs?.pick?.t === 'r' ? cs.pick : rs.sort((a, b) => b.freq - a.freq)[0];
  lastSizeLabel = ''; lastSizeMine = false;
  if (settings.coach === 'always' && r && r.to && (r.freq >= 0.2 || cs.pick === r)) {
    selTo = clampTo(L, r.to * BB); // the coach's exact size, even when no chip has it (renderQuick adds one)
    selLabel = (list.find(x => x[1] === selTo) || [''])[0];
    return;
  }
  selLabel = list[0][0]; selTo = list[0][1];
}
let lastSizeMine = false;

let userSized = false; // he picked a size this decision: answers landing later never move it
function choose(label, to) {
  selLabel = label; selTo = to; userSized = true;
  const L = game.legal();
  if (label && label !== 'All-in') { settings.pref = { ...settings.pref, [prefKey(L)]: label }; save(); }
}

function raiseWord(L, to) {
  if (to === L.maxTo) return 'All-in';
  if (L.currentBet === 0) return 'Bet';
  if (game.street === 'preflop') { const sit = preflopSit(); if (sit === 'vs open') return '3-bet'; if (sit === 'vs 3-bet') return '4-bet'; }
  return 'Raise';
}

function renderQuick() {
  const el = $('quick');
  const h = hero();
  if (!heroTurn || game.handOver) { el.innerHTML = ''; return; }
  const L = game.legal();
  if (!L.canRaise) { el.innerHTML = ''; return; }
  const list = sizes(L);
  if (selTo && !list.some(x => x[1] === selTo)) { list.push([num(selTo), selTo]); list.sort((a, b) => a[1] - b[1]); } // the coach's exact size as its own chip
  el.innerHTML = list.map(([l, to]) => `<button class="${to === selTo ? 'on' : ''}${settings.coach !== 'always' && l === lastSizeLabel ? ' lastsz' : ''}" ${settings.coach !== 'always' && l === lastSizeLabel ? 'title="your last size here" ' : ''}data-l="${l}" data-to="${to}">${l}</button>`).join('');
  const on = el.querySelector('.on');
  if (on) el.scrollTop = 0;
  const row0 = () => el.firstElementChild?.offsetTop ?? 0;
  // one row only: when the sizes overflow, middle sizes go (from the end); Min, All-in and the selected size always stay
  { if (el.firstElementChild) { const keep = (b) => b.classList.contains('on') || b.dataset.l === 'Min' || b.dataset.l === 'All-in';
    const over = () => { const er = el.getBoundingClientRect(); return [...el.children].some(b => { const r = b.getBoundingClientRect(); return r.top > er.top + 8 || r.right > er.right + 1; }); };
    for (let guard = 0; guard < 8 && over(); guard++) { const drop = [...el.children].reverse().find(b => !keep(b)); if (!drop) break; drop.remove(); } } } // same task: a late trim showed a clipped All-in for a frame
}

function renderActions() {
  if (!heroTurn) document.querySelectorAll('.rec').forEach(x => x.classList.remove('rec'));
  const el = $('actions');
  const h = hero();
  el.classList.remove('waiting');
  if (heroTurn && !game.handOver && !userSized && settings.coach === 'always') pickDefault(game.legal()); // a coach answer that landed (or was re-read) since the deal sets the size
  renderQuick();
  if (game.handOver) {
    rowKind = 'over';
    el.innerHTML = `<button class="btn sq replay-btn" data-a="replay" aria-label="Replay hand"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="btn primary next-btn" data-a="next">Next hand</button>`;
    return;
  }
  if (!heroTurn) {
    if (h.folded || h.allIn) {
      rowKind = 'wait';
      el.classList.add('waiting');
      el.innerHTML = `<button class="btn" disabled>${h.allIn ? 'All-in' : 'Wait for the next hand'}</button>`;
      return;
    }
    // advance actions while others act
    const owe = Math.min(game.currentBet - h.bet, h.stack);
    if (pre === 'check' && owe > 0) pre = null;
    if (pre === 'call' && owe !== preCall) pre = null;
    const mid = owe === 0 ? ['check', 'Check'] : ['call', `Call ${amt(owe)}`];
    if (rowKind !== 'pre') preRowAt = performance.now();
    rowKind = 'pre';
    const b = (k, t) => `<button class="btn pre ${pre === k ? 'on' : ''}" data-pre="${k}" aria-pressed="${pre === k}"${pre === k ? ' title="Armed: plays itself when it is your turn. Tap to cancel."' : ''}>${t}</button>`;
    el.innerHTML = b('checkfold', owe === 0 ? 'Check/Fold' : 'Fold') + b(mid[0], mid[1]) + b('callany', 'Call any');
    return;
  }
  rowKind = 'turn';
  const L = game.legal();
  const callAll = L.toCall >= h.stack;
  const first = L.canCheck ? `<button class="btn" data-a="check">Check</button>`
    : `<button class="btn" data-a="call">${callAll ? 'All-in' : 'Call'} ${amt(L.toCall)}</button>`;
  if (!L.canRaise) { el.innerHTML = first; highlightPick(); return; }
  queueMicrotask(highlightPick);
  el.innerHTML = `${first}<button class="btn" data-a="raise" data-to="${selTo}">${raiseWord(L, selTo)} ${amt(selTo)}</button>
    <button class="btn sq" data-a="more" aria-label="More sizes"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 19V5M5 12l7-7 7 7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
}

function highlightPick() {
  document.querySelectorAll('.rec').forEach(x => x.classList.remove('rec'));
  if (!heroTurn || !cs?.pick || settings.coach !== 'always') return;
  if (cs.brWithheld || cs.brInsane) return; // B-068: a withheld table answer (trust gate or sanity gate) is no pick: no green outline
  if (noPick(cs)) return; // B-021: a placeholder (never-reached) mix is no pick either
  const t = cs.pick.t;
  const sel = t === 'r' ? '#actions [data-a="raise"]' : t === 'c' ? '#actions [data-a="call"], #actions [data-a="check"]' : '#heroCards';
  document.querySelectorAll(sel).forEach(x => x.classList.add('rec'));
  if (t === 'r') {
    const chip = [...document.querySelectorAll('#quick button')].find(b => +b.dataset.to === selTo);
    chip?.classList.add('rec');
  }
}

function heroAct(type, to) {
  if (!heroTurn || !heroResolve) return;
  heroTurn = false;
  const r = heroResolve; heroResolve = null;
  r({ type, to });
}

$('actions').addEventListener('click', (e) => {
  const p = e.target.closest('button[data-pre]');
  if (p) {
    if (performance.now() - preRowAt < PRE_GUARD) return; // a double tap's second half, not a choice
    const k = p.dataset.pre;
    pre = pre === k ? null : k;
    if (pre === 'call') { const h = hero(); preCall = Math.min(game.currentBet - h.bet, h.stack); }
    render();
    return;
  }
  const b = e.target.closest('button[data-a]');
  if (!b) return;

  const a = b.dataset.a;
  if (a === 'next') { nextResolve?.(); return; }
  if (a === 'replay') { if (lastHandRec) openReplay(lastHandRec); return; }
  if (a === 'more') return openRaise();
  if (a === 'raise') return heroAct('raise', +b.dataset.to);
  heroAct(a);
});

// R1 B-070: only "Next hand" deals the next hand; a tap on the board, a seat or the result line leaves the result and Replay up

$('quick').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  choose(b.dataset.l, +b.dataset.to);
  renderActions();
});

// ---------- drag a size onto the felt (I-424, js/bet-drag.js) ----------
installBetDrag({
  turn: () => (heroTurn && !paused && !game.handOver && game.legal().canRaise ? heroResolve : null),
  stops: () => { const l = sizes(game.legal()); if (selTo && !l.some(x => x[1] === selTo)) l.push([num(selTo), selTo]); return l.sort((a, b) => a[1] - b[1]); }, // by amount: Pot can be smaller than 4x
  describe: (to) => {
    const L = game.legal(), w = raiseWord(L, to), pct = Math.round(((to - game.currentBet) / Math.max(1, game.totalPot + L.toCall)) * 100);
    return { word: w === 'All-in' || w === 'Bet' ? w : w + ' to', amount: amt(to), share: `${settings.unit === 'bb' ? '' : +(to / BB).toFixed(1) + ' BB · '}${pct}% of the pot`, allIn: to === L.maxTo };
  },
  arm: (label, to) => { selLabel = label; selTo = to; userSized = true; renderActions(); }, // picked for this decision only: a drag saves nothing
  commit: (to, from) => { // the chip lands where his bet shows: the left end of the size row
    const r = document.querySelector('.hero-bet-row').getBoundingClientRect(), at = (box) => ({ getBoundingClientRect: () => box });
    fly(at(from), at({ left: r.left, top: r.top, width: 50, height: r.height }), num(to));
    heroAct('raise', to);
  },
  tick: () => SFX.play('detent'),
});

// ---------- raise sheet ----------
// Levi (2026-12-06): the up arrow opens a typed size. The box starts empty with the keyboard up (focus in the same tap, or iOS
// shows no keyboard); he types the size in BB (chips when the table shows chips). The slider sits above the box and fills it.
// Empty or below the minimum: Go is off and says the minimum. Above the stack: it becomes All-in.
let raiseTo = 0;
const unitChips = () => (settings.unit === 'bb' ? BB : 1);
function openRaise() {
  const L = game.legal();
  raiseTo = 0;
  $('presets').innerHTML = sizes(L).map(([l, v]) => `<button data-l="${l}" data-to="${v}">${l}</button>`).join('');
  const inp = $('raiseInput'); inp.value = ''; inp.placeholder = `min ${num(L.minTo)}`;
  // R1 B-073: the sheet covers his cards and the pot, so its header repeats them (mini cards, pot, what he faces)
  $('raiseCards').innerHTML = hero().cards.map(c => cardHTML(c, 'tiny')).join('');
  $('raisePot').innerHTML = `<span class="pot-lbl">Pot</span>${amt(game.totalPot)}${L.toCall ? ` <span class="rp-call">· to call ${amt(L.toCall)}</span>` : ''}`;
  $('raiseSheet').classList.add('on');
  $('sheetBg').classList.add('on');
  syncRaise();
  try { inp.focus({ preventScroll: true }); } catch { inp.focus(); }
}
function typedTo(L) {
  const t = $('raiseInput').value.trim().replace(',', '.');
  if (!t || !/^\d*\.?\d*$/.test(t) || t === '.') return null;
  const to = Math.round(parseFloat(t) * unitChips() / SB) * SB;
  return to >= L.maxTo ? L.maxTo : to;
}
function syncRaise(fromBox) {
  const L = game.legal();
  if (fromBox) { const t = typedTo(L); raiseTo = t === null ? 0 : t; }
  $('raiseUnit').textContent = settings.unit === 'bb' ? 'BB' : '';
  const ok = raiseTo >= L.minTo && raiseTo <= L.maxTo;
  const t = ok && L.maxTo > L.minTo ? Math.sqrt((raiseTo - L.minTo) / (L.maxTo - L.minTo)) : 0;
  $('raiseSlider').value = Math.round(t * 1000);
  const potNow = game.totalPot + L.toCall;
  const pct = Math.round(((raiseTo - game.currentBet) / Math.max(1, potNow)) * 100);
  // R1 B-067: the line under the box says what the typed text will really do (junk, rounding, the cap, the minimum)
  const u = settings.unit === 'bb' ? ' BB' : '';
  const raw = $('raiseInput').value.trim(), typed = raw ? parseFloat(raw.replace(',', '.')) : NaN;
  const junk = raw && typedTo(L) === null;
  const capped = !junk && raw && typed * unitChips() > L.maxTo;
  const rounded = !junk && raw && !capped && ok && Math.abs(typed * unitChips() - raiseTo) > 0.001;
  $('raisePct').textContent = junk ? 'Numbers only (like 7.5)'
    : capped ? `All-in is ${num(L.maxTo)}${u} · ${pct}% of the pot`
    : rounded ? `Rounds to ${num(raiseTo)}${u} · ${pct}% of the pot`
    : ok ? `${pct}% of the pot` : `Min ${num(L.minTo)}${u} · All-in ${num(L.maxTo)}${u}`;
  $('raisePct').classList.toggle('warn', !!(junk || capped || rounded || (raw && !ok)));
  const go = $('raiseGo');
  go.disabled = !ok;
  go.innerHTML = !ok ? (raiseTo ? `Min is ${amt(L.minTo)}` : 'Type a size') : `${raiseWord(L, raiseTo) === 'All-in' || raiseWord(L, raiseTo) === 'Bet' ? raiseWord(L, raiseTo) : raiseWord(L, raiseTo) + ' to'} ${amt(raiseTo)}`;
  $('presets').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.to === raiseTo));
}
const fillBox = () => { $('raiseInput').value = raiseTo ? String(+(raiseTo / unitChips()).toFixed(2)) : ''; };
$('raiseInput').addEventListener('input', () => syncRaise(true));
// R1 B-067: leaving the box snaps it to the size Go will bet (9999 -> All-in 100, 2.26 -> 2.5); raiseTo itself is unchanged
$('raiseInput').addEventListener('blur', () => { if ($('raiseSheet').classList.contains('on') && raiseTo && $('raiseInput').value.trim()) { fillBox(); syncRaise(); } });
$('raiseInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); if (!$('raiseGo').disabled) $('raiseGo').click(); }
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); stepRaise(e.key === 'ArrowUp' ? 1 : -1); }
  else if (e.key === 'Escape') { e.preventDefault(); closeSheets(); }
});
$('raiseSlider').addEventListener('input', (e) => {
  const L = game.legal();
  const t = (+e.target.value / 1000) ** 2;
  raiseTo = clampTo(L, L.minTo + t * (L.maxTo - L.minTo));
  if (+e.target.value === 1000) raiseTo = L.maxTo;
  fillBox(); syncRaise();
});
$('presets').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  raiseTo = +b.dataset.to;
  choose(b.dataset.l, raiseTo);
  fillBox(); syncRaise();
});
function stepRaise(d) {
  const L = game.legal();
  const step = (game.street === 'preflop' ? SB : BB) * d;
  const from = raiseTo || L.minTo - step * (d > 0 ? 1 : 0);
  raiseTo = d > 0 && from + step > L.maxTo ? L.maxTo : clampTo(L, from + step);
  fillBox(); syncRaise();
}
document.querySelectorAll('.step').forEach(b => {
  b.addEventListener('pointerdown', (e) => e.preventDefault()); // keep the keyboard up while stepping
  b.addEventListener('click', () => stepRaise(+b.dataset.d));
});
// iOS keeps fixed sheets under its keyboard: lift the open sheet above it. Real phones measure it from visualViewport;
// tools/table-shots.js drives the same function with a fixed keyboard height (Chromium has no on-screen keyboard).
function liftSheets(kb) {
  // R1 B-074: pinch zoom is allowed now; a zoomed visual viewport is smaller without any keyboard, so it is not read as one
  if (kb == null) { const v = window.visualViewport; kb = v && !(v.scale > 1.01) ? Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)) : 0; }
  document.querySelectorAll('.sheet').forEach(sh => { sh.style.bottom = kb > 40 ? kb + 'px' : ''; sh.classList.toggle('over-kb', kb > 40); });
  return kb;
}
window.visualViewport?.addEventListener('resize', () => liftSheets());
window.visualViewport?.addEventListener('scroll', () => liftSheets());
$('raiseGo').addEventListener('click', () => { closeSheets(); heroAct('raise', raiseTo); });
function closeSheets() {
  if (document.activeElement === $('raiseInput')) $('raiseInput').blur();
  document.querySelectorAll('.sheet').forEach(s => s.classList.remove('on'));
  $('sheetBg').classList.remove('on');
}
$('sheetBg').addEventListener('click', closeSheets);
// swipe a sheet down to close
document.querySelectorAll('.sheet').forEach(sh => {
  let y0 = null;
  // only a pull from the handle, or a pull while the sheet is already at its top, closes it: scrolling never does
  sh.addEventListener('touchstart', (e) => { y0 = e.target.type !== 'range' && (sh.scrollTop <= 0 || e.target.closest('.grab')) ? e.touches[0].clientY : null; }, { passive: true });
  sh.addEventListener('scroll', () => { if (sh.scrollTop > 2) y0 = null; }, { passive: true });
  sh.addEventListener('touchend', (e) => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 90 && sh.scrollTop <= 0) closeSheets(); y0 = null; });
  if (sh.id !== 'raiseSheet') { // an always-visible close button
    const row = document.createElement('div'); row.className = 'sheet-xrow';
    row.innerHTML = '<button type="button" class="sheet-x" aria-label="Close"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>';
    row.querySelector('button').addEventListener('click', closeSheets); sh.prepend(row);
  }
});



// On the deal (Levi): if the coach folds this hand when it is folded to him at this seat (>= 98%, and the ClubWPT table answer agrees
// where it exists), fold at once like a swipe and go straight to the next hand. The big blind waits for its turn (free checks, defends).
let preAuto = false;
function autoFoldOnDeal() {
  if (!settings.autoFold || game.street !== 'preflop') return false;
  const h = hero(); if (!h || h.out || h.folded) return false;
  const n = game.players.filter(p => !p.out).length, pos = game.positions()[game.players.indexOf(h)];
  if (!pos || pos === 'BB' || !POSITIONS[n]) return false;
  const S = strategies[n]; if (!S || !S.strat) return false;
  const tree = treeFor(n), want = POSITIONS[n].indexOf(pos); if (want < 0) return false;
  let node = tree.nodes[0];
  for (let g = 0; node && !node.term && node.p !== want && g < 12; g++) { const f = node.acts.find(a => a.t === 'f'); node = f ? tree.nodes[f.next] : null; }
  if (!node || node.term || node.p !== want) return false;
  const cls = handClass(h.cards);
  const foldOf = (strat) => { const row = strat && strategyAt(strat, node, cls); if (!row) return null; return node.acts.reduce((a, act, i) => a + (act.t === 'f' ? row[i] : 0), 0); };
  const fb = foldOf(S.strat); if (fb === null || fb < 0.98) return false;
  // ClubWPT: at every seat where he is shown the table answer first in (and the SB), that answer must fold too; not loaded yet = wait for his turn
  if (isClub() && (POOL_FIRSTIN_OK.has(pos) || pos === 'SB')) { const ft = S.pool ? foldOf(S.pool.strat) : null; if (ft === null || ft < 0.98) return false; }
  if (!fastFold()) return false;
  preAuto = true; autoFoldNote({ hand: className(cls) });
  return true;
}

// ---------- auto-fold (Settings > Auto-fold; any coach mode; switching the coach Off turns it off; auto-folds are assisted) ----------
const foldFreq = (mix) => (mix || []).filter(m => m.t === 'f').reduce((a, m) => a + m.freq, 0);
function autoFoldSpot(c) {
  if (!settings.autoFold || game.street !== 'preflop') return false;
  if (!c && settings.coach === 'off') c = readSpot(true); // coach off: read the answer without showing it
  if (!c || c.loading || c.off || !c.mix) return false;
  if (foldFreq(c.mix) < 0.98) return false;
  if (c.bal && foldFreq(c.bal) < 0.98) return false; // ClubWPT: both answers must fold
  return true;
}
let afTimer = 0;
function autoFoldNote(c) { tableNote(`Auto-folded ${c.hand || ''}`.trim(), 1400); }
function tableNote(text, ms) {
  let el = document.getElementById('autoFoldNote');
  if (!el) { el = document.createElement('div'); el.id = 'autoFoldNote'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = text;
  el.classList.add('on'); clearTimeout(afTimer); afTimer = setTimeout(() => el.classList.remove('on'), ms);
}

// ---------- settings ----------
$('gearBtn').addEventListener('click', () => { disarmNewTable(); applySettings(); $('settingsSheet').classList.add('on'); $('sheetBg').classList.add('on'); });
$('setDone').addEventListener('click', closeSheets); // R1 B-044: a visible way out of the settings sheet
$('unitBtn').addEventListener('click', () => { settings.unit = settings.unit === 'bb' ? 'chips' : 'bb'; applySettings(); render(); save(); });
document.querySelectorAll('.seg').forEach(seg => seg.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const k = seg.dataset.key; let v = b.dataset.v;
  if ((k === 'fourColor' || k === 'orbitReview' || k === 'calibration' || k === 'readTable' || k === 'ripple' || k === 'autoFold' || k === 'skipFlop' || k === 'aimHigher' || k === 'sound' || k === 'music') && (v === 'true' || v === 'false')) v = v === 'true'; // 'auto' stays 'auto' (B-248)
  if (k === 'stageOverride' && v !== 'auto') v = +v;
  if (k === 'stakeUsd') v = v === 'off' ? null : +v;
  if (k === 'seats') v = +v;
  if (k === 'coach' && v === 'off' && settings.coach !== 'off') settings.autoFold = false;
  if (k === 'coach' && v === 'always' && settings.coach !== 'always') coachOnNote(); // turning the coach off turns auto-fold off; he can turn it back on
  if (k === 'table') {
    if (v === (settings.table || '6max')) return disarmTableSwitch();
    // B-092: switching drops the hand in play, so ask first, like New table does; nothing to lose once he has folded
    if (handLive && !hero().folded && b !== switchArmed) { disarmTableSwitch(); switchArmed = b; b.dataset.txt = b.textContent; b.textContent = 'Drop hand? Tap again'; b.classList.add('confirm'); switchTimer = setTimeout(disarmTableSwitch, 4000); return; }
    disarmTableSwitch();
    if (v === 'clubwpt') { settings.seats6 = settings.seats; settings.seats = 8; }
    else { settings.seats = settings.seats6 ?? 6; delete settings.seats6; }
    settings.table = v;
    // R1 B-015: the sheet stays open; the hand in play is dropped (never logged as his fold); the home tile and cards follow the new game
    reseatRequested = true; graded = null; heroResolve?.({ type: 'fold' }); nextResolve?.();
    applySettings(); save();
    if ($('menu').classList.contains('on')) { showMenu(); $('settingsSheet').classList.add('on'); $('sheetBg').classList.add('on'); }
    else render();
    return;
  }
  if (k === 'skipFlop') return setSkip(v);
  settings[k] = v;
  if (k === 'stake' && game.rake) game.rake.capBB = rakeCapBB(); // the rake cap follows the stake from this pot on
  applySettings(); render(); save();
  if ((k === 'stageOverride' || k === 'stakeUsd' || k === 'aimHigher') && $('menu').classList.contains('on')) { showMenu(); $('settingsSheet').classList.add('on'); $('sheetBg').classList.add('on'); } // HEAL W2-CLIMB
}));
let resetRequested = false, reseatRequested = false;
let lastHandRec = null;
document.addEventListener('click', (e) => { if (e.target.closest('[data-last-review]') && graded && graded.handRec) { e.stopPropagation(); openReplay(graded.handRec); } }, true);
// R1 B-063: with a hand in play, New table asks first (a second tap within 4 s); between hands it acts at once
let handLive = false, newTableArmed = 0;
const NEW_TABLE_TXT = 'New table';
let switchArmed = null, switchTimer = 0;
function disarmTableSwitch() { clearTimeout(switchTimer); if (switchArmed) { switchArmed.textContent = switchArmed.dataset.txt; switchArmed.classList.remove('confirm'); switchArmed = null; } }
function disarmNewTable() { disarmTableSwitch(); newTableArmed = 0; const b = $('newTable'); b.textContent = NEW_TABLE_TXT; b.classList.remove('confirm'); }
$('newTable').addEventListener('click', () => {
  if (handLive && !(newTableArmed && performance.now() - newTableArmed < 4000)) {
    newTableArmed = performance.now();
    const b = $('newTable'); b.textContent = 'Drop this hand? Tap again for a new table'; b.classList.add('confirm');
    setTimeout(() => { if (newTableArmed && performance.now() - newTableArmed >= 3990) disarmNewTable(); }, 4000);
    return;
  }
  disarmNewTable();
  resetRequested = true;
  closeSheets();
  heroResolve?.({ type: 'fold' });
  nextResolve?.();
});

// R1 B-020: "After I act" mode: the grade chip opens the Why for the decision he just made. Snapshot taken in the loop right after
// grade(), while the spot is still on the table; opening it later never marks anything assisted (he already acted).
function whySnapshot() {
  const w = deskCoachDetail(); if (!w || !w.html) return;
  const g = graded; g.why = w.html; g.whyTitle = `${cs.pos} · ${cs.hand}`;
  // READING A: no Balanced answer came back -> drop the 'Reading Balanced play...' line instead of leaving it waiting forever
  w.refine?.then(h => { if (g.why === w.html) g.why = h || w.html.replace(/<p class="dim small solver-wait">[^<]*<\/p>/, ''); });
}
// B-140: the header says what happened to this decision's grade, from the record (graded / estimate / not graded yet)
function whyState(g) {
  const rec = g && g.rec;
  if (!rec) return 'This decision is not in your record.';
  if (rec.assisted) return 'You opened the coach before acting, so this decision is marked Assisted.';
  if (rec.side) return `${R.sideLine(rec.side)} The full table answer is not trusted here, so this does not count in your record.`;
  if (G.roughRecord(rec)) return 'We only have a rough guess here, so this decision is not graded and does not count.';
  if (rec.plain) return 'This spot is only a rough match, but every answer we have rules that play out. It does not count toward your record.';
  if (rec.early && !rec.lateGraded) return rec.lateWithheld || rec.lateFailed || !latePending.has(rec) ? 'Not graded: the table answer was not trusted here, so this decision does not count.' : 'Not graded yet: you acted before the table answer finished; it will be graded when it lands.';
  if (rec.unreached || rec.gcls === 'n') return 'Not graded: there was no trusted answer here, so this decision does not count toward your record.';
  if (rec.estimate) return 'Graded against a rough estimate (few solved hands reach this spot), so it does not count toward your record.';
  return 'Graded and counted in your record.';
}
$('status').addEventListener('click', (e) => {
  const chip = e.target.closest('.grade');
  if (!chip || !graded || !graded.why || !$('status').classList.contains('why-tap')) return;
  e.stopPropagation();
  // READING.md R11: the normal "graded and counted" line goes to the bottom; anything else is news and stays on top
  const st = whyState(graded), normal = /^Graded and counted/.test(st);
  openPanel(graded.whyTitle || 'Why', normal ? `${graded.why}<p class="dim small why-after" data-why-state>${st}</p>` : `<p class="sc-state why-after" data-why-state>${st}</p>${graded.why}`);
});

// ---------- swipe to fold: the cards follow your finger ----------
(() => {
  const el = $('heroCards');
  let start = null, dx = 0, dy = 0;
  const canSwipe = () => { const h = hero(); return !game.handOver && h.cards.length && !h.folded && !paused; };
  const begin = (x, y) => {
    if (!canSwipe()) return false;
    start = { x, y }; dx = 0; dy = 0;
    el.classList.add('dragging');
    return true;
  };
  const move = (x, y) => {
    if (!start) return;
    dx = x - start.x; dy = y - start.y;
    // free movement, a little resistance downward
    const ty = dy > 0 ? dy * 0.35 : dy;
    el.style.transform = `translate(${dx}px, ${ty}px) rotate(${dx / 14}deg)`;
    el.style.opacity = String(Math.max(0.35, 1 + Math.min(0, dy) / 320));
  };
  const finish = () => {
    if (!start) return;
    start = null;
    el.classList.remove('dragging');
    const swiped = dy < -70, tapped = Math.hypot(dx, dy) < 8;
    if (swiped && heroTurn) {
      hintsLeft = Math.max(0, hintsLeft - 1);
      // keep flying the way the finger threw them
      const k = 700 / Math.max(1, Math.hypot(dx, dy));
      el.style.transition = 'transform .28s ease-in, opacity .28s ease-in';
      el.style.transform = `translate(${dx * k}px, ${dy * k}px) rotate(${dx / 6}deg)`;
      el.style.opacity = '0';
      setTimeout(() => { el.style.transition = ''; heroAct('fold'); }, 230);
      return;
    }
    el.style.transition = 'transform .3s cubic-bezier(.2,1.4,.4,1), opacity .3s';
    el.style.transform = ''; el.style.opacity = '';
    setTimeout(() => { el.style.transition = ''; }, 320);
    if (swiped) { fastFold(); }
    else if (tapped && pre === 'checkfold') { pre = null; render(); }
  };
  el.addEventListener('touchstart', (e) => { if (begin(e.touches[0].clientX, e.touches[0].clientY)) e.preventDefault(); }, { passive: false });
  el.addEventListener('touchmove', (e) => { if (start) { e.preventDefault(); move(e.touches[0].clientX, e.touches[0].clientY); } }, { passive: false });
  el.addEventListener('touchend', finish);
  el.addEventListener('touchcancel', finish);
  // mouse (desktop / tests)
  el.addEventListener('mousedown', (e) => {
    if (!begin(e.clientX, e.clientY)) return;
    const mm = (ev) => move(ev.clientX, ev.clientY);
    const mu = () => { window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); finish(); };
    window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu);
  });
})();

// ---------- game loop ----------
async function think(i) {
  const [a, b] = SPEED[settings.speed];
  const slow = hero().folded ? 0.45 : 1;
  const ms = (a + Math.random() * (b - a)) * slow;
  acting = i;
  render();
  const t0 = performance.now();
  await new Promise(res => {
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / ms);
      const t = document.querySelector(`#seat-${i} .timer`);
      if (t) t.style.setProperty('--p', p);
      if (p >= 1 || pre === 'fold') res(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

// menu pauses the table
let paused = true;
let resumeGate = null;
const gate = () => (paused ? new Promise(r => { resumeGate = r; }) : null);

// Fast fold (Levi): fold before your turn and the hand is over for you at once. The fold is applied the moment
// the action reaches you (the bots in front act instantly), then the rest resolves instantly and the next hand deals.
function fastFold() {
  const h = hero();
  if (game.handOver || h.folded || h.out || h.allIn || heroTurn || paused) return false;
  pre = 'fold';
  const el = $('heroCards');
  el.style.transition = 'transform .24s ease-in, opacity .24s ease-in';
  el.style.transform = 'translate(0, -140%) rotate(-6deg)'; el.style.opacity = '0';
  return true;
}

// after you fold, the rest of the hand resolves instantly
function fastForward() {
  let guard = 0;
  while (!game.handOver && guard++ < 500) {
    const d = decide(game, game.toAct);
    game.act(d.type, d.to);
  }
}

// ---------- Skip to the flop (I-041; ROADMAP C: more postflop choices per minute) ----------
// Same table, same players, every hand really dealt. The coach's own answer plays his hand before the flop; a hand that ends there
// (or leaves him no choice) resolves at once, unseen, and the next is dealt until he is on a flop. Those hands are counted in the hand
// he lands on (h.skip = { n, net, net2 } in BB) so hands played and BB won stay true. The coach's preflop actions are logged as
// auto + assisted: never graded as his.
const skipOn = () => isClub() && settings.skipFlop === true;
let skipLine = '';      // how he got here: shown until his first choice on this hand
let skipNew = false;    // just switched on
let skipHand = 0;       // the handNo skipLine belongs to
let skipped = null;     // hands skipped since the last hand he played
let skipFailed = false; // the answers would not load: this hand is his to play
$('blinds').addEventListener('click', (e) => { if (e.target.closest('#skipBtn')) setSkip(!settings.skipFlop); });
function setSkip(on) {
  if (!!settings.skipFlop === on) return;
  settings.skipFlop = on; skipFailed = false; applySettings(); save();
  skipNew = on; // the first flop says what the switch does, in the line above his cards (no note over his buttons)
  if (on && skipOn() && heroTurn && game.street === 'preflop' && heroResolve) { heroTurn = false; const r = heroResolve; heroResolve = null; r({ skip: true }); }
}
// the coach's action for him at this preflop spot, drawn from the mix; no answer here = check, or fold
function coachPreflop(keepRecord) {
  newRoll(); cs = readSpot(true);
  const L = game.legal(), m = cs && cs.mix && !cs.unreached ? cs.pick : null;
  let type = !m || m.t === 'f' ? (L.canCheck ? 'check' : 'fold') : m.t === 'r' && L.canRaise ? 'raise' : L.canCheck ? 'check' : 'call';
  const to = type === 'raise' ? clampTo(L, m.to * BB) : undefined;
  if (type !== 'fold' || keepRecord) { const g0 = graded; assisted = autoPlayed = true; grade(type, to); graded = g0; assisted = autoPlayed = false; }
  cs = null;
  game.act(type, to);
}
// Plays preflop until he is on a flop with a choice to make. false = stopped (new table, table switch, switched off, no answers).
async function skipToFlop() {
  const n = () => game.players.filter(p => !p.out).length;
  if (!strategies[n()] || strategies[n()] === 'loading') render(); // his buttons go away while the coach loads
  while (!strategies[n()] || strategies[n()] === 'loading') {
    loadStrategy(n());
    $('status').innerHTML = '<span class="coach dim">Getting the coach ready to play before the flop…</span>';
    await sleep(120);
    if (resetRequested || reseatRequested || !skipOn()) return false;
  }
  if (strategies[n()] === 'missing') { skipFailed = true; tableNote('The coach could not load: play this one yourself', 3200); return false; }
  H.holdLive(true);
  skipped = skipped || { n: 0, net: 0, net2: 0 };
  let t0 = performance.now();
  for (;;) {
    const own = handSteps.some(s => !(s.rec ? s.rec.assisted : s.assisted)); // he made a choice before switching it on: that hand is stored
    while (!game.handOver && game.street === 'preflop' && !hero().folded) {
      if (game.players[game.toAct].isHero) coachPreflop(own);
      else { const d = decide(game, game.toAct); game.act(d.type, d.to); }
    }
    if (!game.handOver && !hero().folded && !hero().allIn) {
      H.setSkip(skipped);
      skipLine = R.skipStory({ history: game.history, pos: game.positions(), hero: game.players.findIndex(p => p.isHero), bb: BB, live: game.players.filter(p => !p.out && !p.folded).length, skipped: skipped.n, first: skipNew });
      skipNew = false; skipHand = game.handNo; skipped = null;
      H.holdLive(false);
      return true;
    }
    fastForward();
    const v = (hero().stack - heroStart) / BB;
    session.hands++; session.net += hero().stack - heroStart;
    if (own) { H.setSkip(skipped); H.holdLive(false); noteHandDone(H.endHand(game)); H.holdLive(true); skipped = { n: 0, net: 0, net2: 0 }; }
    else { skipped.n++; skipped.net += v; skipped.net2 += v * v; }
    refill(); heroStart = hero().stack;
    game.startHand(); handSteps = [];
    H.beginHand(game, 'clubwpt');
    if (performance.now() - t0 > 24) { await sleep(0); t0 = performance.now(); } // the phone keeps drawing
    if (paused || resetRequested || reseatRequested || !skipOn()) { H.setSkip(skipped); H.holdLive(false); return false; } // a fresh hand waits for him
  }
}

async function loop() {
  for (;;) {
    if (resetRequested) {
      resetRequested = false;
      session.hands = 0; session.net = 0; session.topups = 0; session.buyins = 1; session.pfN = 0; session.pfGood = 0; session.t0 = Date.now(); // HEAL: the ledger's 'This table' window
      seatTable(null);
      pre = null;
      if (settings.coach === 'always') coachNoteDue = true; // R1 B-013: a table that starts with the coach on says so once
    }
    if (reseatRequested) { reseatRequested = false; seatTable(null); pre = null; } // table type changed: new seats, stats kept
    refill();
    const h0 = hero();
    let startStack = h0.stack;
    heroStart = startStack;
    save();
    await gate();
    skipped = null;
    game.startHand(); handSteps = [];
    handLive = true;
    /* playtest 2026-12-16 #1: his last manual result outlives the deal (dimmed, named 'Last hand'); it is replaced only by his next manual action */
    H.beginHand(game, isClub() ? 'clubwpt' : undefined);
    pendingAssist = false;
    pre = null; preAuto = false;
    let street = game.street;
    acting = -1;
    skipFailed = false;
    if (!skipOn()) { startSweep(); render(); }
    if (coachNoteDue) { coachNoteDue = false; coachOnNote(); }
    if (!skipOn() && !autoFoldOnDeal()) await sleep(350);
    while (!game.handOver && !resetRequested && !reseatRequested) {
      await gate();
      if (skipOn() && !skipFailed && game.street === 'preflop' && !hero().folded) {
        pre = null; acting = -1;
        const landed = await skipToFlop();
        startStack = heroStart; street = game.street;
        if (resetRequested || reseatRequested) break;
        startSweep(); render(); save();
        await sleep(landed ? (settings.speed === 'fast' ? 300 : 700) : 350);
        continue;
      }
      if (hero().folded) { fastForward(); break; }
      const i = game.toAct;
      const p = game.players[i];
      if (p.isHero) {
        acting = -1;
        const L = game.legal();
        const preKind = pre; // what was armed: a row pre-action plays itself, so it is tagged auto and kept out of his record
        let auto = pre === 'fold' ? 'fold' // fast fold: always a fold, even when checking is free
          : pre === 'checkfold' ? (L.canCheck ? 'check' : 'fold')
          : pre === 'check' && L.canCheck ? 'check'
          : pre === 'call' && L.toCall === preCall ? 'call'
          : pre === 'callany' ? (L.canCheck ? 'check' : 'call') : null;
        if (pre !== 'checkfold' || !L.canCheck) pre = null;
        newRoll();
        cs = readSpot();
        // Auto-fold (Settings, only with the coach on): preflop spots the coach folds (>= 98%, and Balanced agrees when shown) fold themselves
        const autoF = !auto && autoFoldSpot(cs);
        if (autoF) { auto = 'fold'; if (!cs) cs = readSpot(true); autoFoldNote(cs); } // coach off: still logged, as assisted
        if (preAuto && auto === 'fold' && !cs) cs = readSpot(true); // folded on the deal: logged as assisted
        const rowAuto = !!auto && preKind !== 'fold' && !autoF && !(preAuto && auto === 'fold'); // armed Check/Fold, Check, Call, Call any
        assisted = autoF || (preAuto && auto === 'fold') || rowAuto || (!auto && (settings.coach === 'always' || pendingAssist));
        autoPlayed = autoF || (preAuto && auto === 'fold') || rowAuto; // R1 B-008: rec.auto, excluded like assisted
        pendingAssist = false;
        if (auto) {
          if (auto !== 'fold' || pre !== null) await sleep(200);
          const g0 = graded;
          grade(auto);
          if (autoPlayed) graded = g0; /* playtest 2026-12-16 #1: an auto action (auto-fold, armed row) is logged but never replaces his last manual result */
          else if (graded && graded !== g0) graded.street = game.street;
          autoPlayed = false;
          game.act(auto);
        } else {
          userSized = false;
          pickDefault(L);
          heroTurn = true; H.turnStart(); /* v12-why: decision time starts when his turn shows */
          render();
          const d = await new Promise(r => { heroResolve = r; });
          heroTurn = false;
          if (resetRequested || reseatRequested) break; // New table / Game switch: the hand is dropped, not graded as his
          if (d.skip) { cs = null; continue; } // he turned Skip to the flop on: the coach takes this hand from here
          skipLine = '';
          const g0 = graded;
          if (d.auto) assisted = autoPlayed = true;
          /* first hand after opening: he can act before the preflop charts have loaded. Wait for them (at most 8 s; a failed load ends it at once), or his choice is never graded,
             or is graded on the balanced chart when he plays vs this table */
          { const N = game.players.filter(p => !p.out).length, coming = () => strategies[N] === 'loading' || (isClub() && !!strategies[N]?.poolComing);
            if (cs && (cs.loading || (game.street === 'preflop' && coming()))) { render(); /* his buttons go at once: the tap was taken */ for (let t = 0; t < 160 && coming(); t++) await sleep(50); cs = readSpot(); } }
          grade(d.type, d.to);
          if (d.auto) { graded = g0; autoPlayed = false; }
          const fresh = graded && graded !== g0; // grade() made a new chip (it returns early when there is nothing to grade)
          if (fresh) graded.street = game.street; // which street this grade belongs to (dimmed and named once the street moves on)
          if (fresh && settings.coach === 'after') whySnapshot(); // R1 B-020: the chip opens this decision's Why (after he acted: not assisted)
          game.act(d.type, d.to);
        }
        cs = null;
        releaseBr();
      } else {
        await think(i);
        if (resetRequested || reseatRequested) break;
        const d = decide(game, i);
        game.act(d.type, d.to);
      }
      acting = -1;
      if (game.handOver || game.street !== street) chipsToPot();
      if (game.handOver && !hero().folded) { await sleep(260); potToWinners(); }
      if (game.street !== street && !game.handOver) {
        street = game.street;
        if (pre !== 'fold') pre = null; // a pre-action is for one street only (Check/Fold no longer stays armed into the next)
        render();
        await sleep(settings.speed === 'fast' ? 300 : 600);
      } else render();
    }
    if (resetRequested || reseatRequested) continue;
    handLive = false;
    acting = -1;
    session.hands++;
    session.net += hero().stack - startStack;
    save();
    const doneHand = H.endHand(game);
    noteHandDone(doneHand);
    if (graded && graded.hand === game.handNo && doneHand) graded.handRec = doneHand; /* playtest 2026-12-17: one button reviews the hand of his last manual action */
    const tdBack = TD.handDone(); // Today's hands block: true when the planned hands are done
    const orbitHands = H.closeOrbitIfDue(doneHand);
    if (hero().folded) {
      await sleep(150);
      if (orbitHands) await offerOrbit(orbitHands); // B-248: a home card, never a panel over Next
      await maybeReadTable();
      await showClosedMoments();
      if (tdBack) { showMenu(); TD.afterHands(false); }
      await gate(); continue;
    }
    render();
    // results stay up until you tap
    lastHandRec = doneHand;
    await new Promise(r => { nextResolve = r; });
    nextResolve = null;
    if (orbitHands) await offerOrbit(orbitHands);
    await maybeReadTable();
    await showClosedMoments();
    if (tdBack) { showMenu(); TD.afterHands(false); }
    await gate();
  }
}


// Read the table (ClubWPT only, between hands): every few orbits ask which seat is an archetype; scored in reads.js.
let readHands = 0;
async function maybeReadTable() {
  if (!isClub() || !settings.readTable) { readHands = 0; return; } /* playtest 2026-12-17: opt-in, it interrupted play */
  readHands++;
  const every = (settings.readOrbits || RD.DEFAULT_ORBITS) * game.players.length;
  if (readHands < every) return;
  const q = RD.pickQuestion(game.players, game.handNo);
  if (!q) return;
  readHands = 0;
  // seats drawn where they sit on the phone table (SPOTS, clockwise from hero's left); no position names, they rotate
  const ps = game.players, heroI = ps.findIndex(p => p.isHero), pers = {};
  const order = ps.map((p, i) => i).filter(i => i !== heroI).sort((a, b) => (a - heroI + ps.length) % ps.length - (b - heroI + ps.length) % ps.length);
  const spots = SPOTS[order.length] || SPOTS[7];
  const labels = order.map((i, k) => ({ i, x: spots[k][0], y: spots[k][1], side: k === 0 ? 'Left' : k === order.length - 1 ? 'Right' : '' }));
  order.forEach(i => { pers[i] = ps[i].persona; });
  const done = openPanel('Read the table', RD.questionHTML(q, labels));
  const view = panelView();
  let seat = null, touched = false;
  const conf = view.querySelector('[data-read-conf]');
  const ready = () => { view.querySelector('[data-read-submit]').disabled = !(seat != null && touched); };
  const touch = () => { touched = true; conf.classList.remove('untouched'); view.querySelector('[data-read-confval]').textContent = conf.value + '%'; ready(); };
  ['input', 'change', 'pointerup', 'keyup'].forEach(ev => conf.addEventListener(ev, touch));
  view.addEventListener('click', (e) => {
    const s = e.target.closest('[data-read-seat]');
    if (s) { seat = +s.dataset.readSeat; view.querySelectorAll('[data-read-seat]').forEach(b => { b.classList.toggle('on', b === s); b.style.borderColor = b === s ? '#fff' : '#666'; b.style.borderWidth = b === s ? '4px' : '2px'; }); ready(); return; }
    if (e.target.closest('[data-read-skip]')) { panelBack(); return; }
    if (e.target.closest('[data-read-submit]') && seat != null && touched) {
      RD.markAsked(q);
      const entry = RD.add(RD.makeEntry(q, seat, +conf.value));
      view.innerHTML = RD.revealHTML(entry, labels, pers);
      return;
    }
    if (e.target.closest('[data-read-done]')) panelBack();
  });
  await done;
}

// ---------- coach ----------
const strategies = {};   // n -> { strat, vis } | 'loading' | 'missing'
async function loadStrategy(n) {
  if (strategies[n]) return;
  strategies[n] = 'loading';
  try {
    if (n >= 7) {
      // 7/8 seats: tree built in a Worker (main-thread fallback after 12 s), files fetched meanwhile; installed in one
      // synchronous step (buttons never wait). Never spins forever: 90 s without an answer counts as a failed load.
      strategies[n] = await Promise.race([loadBig(n), new Promise((_, rej) => setTimeout(() => rej(new Error('took longer than 90 s')), 90000))]);
      const st = strategies[n]; st.poolComing = true; // the "vs this table" chart lands after the balanced one
      loadPoolBig(n).then(ps => { st.poolComing = false; if (ps && st.strat) { st.pool = ps; answersIn(); } });
    } else {
    const get = async (f) => {
      const res = await fetch(`data/${f}.gz`);
      if (!res.ok) throw new Error(f);
      const ds = res.body.pipeThrough(new DecompressionStream('gzip'));
      return new Uint8Array(await new Response(ds).arrayBuffer());
    };
    const [bin, vis] = await Promise.all([get(`preflop-${n}.bin`), get(`preflop-${n}.vis`)]);
    strategies[n] = { strat: decodeStrategy(n, bin), vis };
    }
  } catch (e) { strategies[n] = 'missing'; loadErr[n] = String((e && e.message) || e); setTimeout(() => { delete strategies[n]; }, 60000); }
  answersIn();
}
// the coach's answers arrived during his turn: show them, or fold the hand if auto-fold would have (first hand of a session)
function answersIn() {
  if (!heroTurn) return;
  cs = readSpot();
  if (heroResolve && !userSized && autoFoldSpot(cs)) { if (!cs) cs = readSpot(true); autoFoldNote(cs); const r = heroResolve; heroResolve = null; r({ type: 'fold', auto: true }); return; }
  render();
}
const loadErr = {};
// progress on the coach line while the 7/8-seat answers load (throttled repaint)
let stageT = 0;
onLoadStage(() => { if (stageT) return; stageT = setTimeout(() => { stageT = 0; if (heroTurn && cs && cs.loading) { try { $('status').innerHTML = coachHTML(); } catch (e) {} } }, 250); });

let cs = null;     // coach reading for the current hero decision
let graded = null;   // { hand, html } shown until the next decision
let handSteps = [];  // HEAL W2-DECIDER B-257: this hand's own choices, for the hand-end recap: {street, act, rec} (rec null = the coach has no answer there)
let handEnd = null;  // the finished hand the recap line talks about: {steps, net (chips), hand}; late answers still reach it
// gauge v25-session: a finished ClubWPT hand goes in the session log, judged by the ledger's own rules. A table answer still being
// worked out gets up to a minute to land first
function noteHandDone(h) {
  if (!h || h.mode !== 'clubwpt') return;
  const log = () => { try { SESS.log()?.hand({ t: h.t, net: h.net / h.bb, judged: h.decisions.filter(d => LEDGER.isClubGraded(d) && !d.auto).map(d => ({ ok: !isTableMiss(d), loss: d.br.lossBB, leak: d.postLeak, ms: d.ms })) }); } catch (e) { /* never block play */ } };
  const wait = (n) => (n > 0 && h.decisions.some(d => latePending.has(d)) ? setTimeout(() => wait(n - 1), 1000) : log());
  wait(60);
}
const latePending = new Set(); // records whose table answer is still being worked out (watchLate -> lateDone)
const recapOf = (e) => (!e || e.net == null ? null : R.handRecap(e.steps.filter(x => !(x.rec ? x.rec.assisted : x.assisted)).map(x => (x.rec ? AH.recapStep(x.rec, latePending.has(x.rec)) : { street: x.street, act: x.act, state: 'none', tier: null })), e.net / BB)); // B-257: which choices cost it
/* GD-19 / GD-21 (2026-12-25): the hand ends on how he PLAYED it: the biggest line on top, as loud on a hand he won by mistake as on one he
   lost. The chips come second and plain, because they are mostly the cards. The sound is earned by the play: once a hand, only when every
   choice was graded right and at least one was after the flop. */
let rightHeard = -1;
function recapLineHTML() {
  const rc = recapOf(handEnd); if (!rc || !rc.short) return '';
  if (rc.right && rightHeard !== handEnd.hand && settings.coach !== 'off' && handEnd.steps.some(x => x.rec && x.rec.br && !x.rec.assisted)) { rightHeard = handEnd.hand; SFX.play('right'); }
  return `<span class="recap-line${rc.miss ? ' miss' : rc.right ? ' right' : ''}" data-recap title="${rc.long.replace(/"/g, '&quot;')}">${rc.short}</span>`;
}
// a choice the coach has no answer for at all: kept in the hand so the recap never calls it graded
function noteGap(type) {
  if (settings.coach === 'off' || autoPlayed) return;
  const act = type === 'call' && game.legal().toCall === 0 ? 'check' : type === 'raise' && game.street !== 'preflop' && game.legal().toCall === 0 ? 'bet' : type;
  handSteps.push({ street: game.street, act, rec: null, assisted }); if (!assisted) H.noteUngraded({ street: game.street, act });
}
// a late answer landed: redraw what is on screen about it, in place (the end-of-hand line, his kept grade, the desktop pane)
function refreshLate() {
  const st = $('status'); if (!st) return;
  const slot = st.querySelector('[data-recap-slot]'), kept = st.querySelector('[data-kept-grade]');
  if (slot && handEnd && handEnd.hand === game.handNo) slot.innerHTML = recapLineHTML();
  if (kept) kept.innerHTML = prevGradeHTML(false);
  if (!slot && graded && st.querySelector('.prev-grade, [data-early]') && coachHTML()) st.innerHTML = keptLineHTML(coachHTML());
}
let autoPlayed = false; // R1 B-008: this decision played itself (armed pre-action, auto-fold): logged with auto:true and assisted
let assisted = false; // the solver's pick was visible before he acted on this decision (coach 'always', Why?/Coach, Analysis reveal)
let pendingAssist = false; // solver view opened mid-hand before his turn: counts for his next decision
const markAssisted = () => {
  if (heroTurn && cs) assisted = true;
  else if (!heroTurn && !game.handOver && !hero().folded) pendingAssist = true;
};

// HEAL A-SHIP2 (B-085): first-in seats whose vs-this-table answer passes tools/heal/poolsolve-firstin-test.js on the shipped
// data/preflop-8-pool.bin (stamp data/preflop-8-pool.stamp.json): premiums raise, no limp trap, a sane open share. All 7 passed on 2026-12-11,
// but BTN (opens 99.9%) and SB (raises 100%) stay withheld (overseer 2026-12-11): no sourced check backs raising any two there, and it reads
// like the pool's blinds over-folding, a model artifact until a sourced blind-defend check passes.
export const POOL_FIRSTIN_OK = new Set(['UTG', 'UTG1', 'MP', 'HJ', 'CO']);
function readSpot(force) {
  if (settings.coach === 'off' && !force) return null;
  if (game.street !== 'preflop') return postflopSpot();
  const n = game.players.filter(p => !p.out).length;
  const S = strategies[n];
  if (!S) { loadStrategy(n); return { loading: true, big: n >= 7 ? n : 0 }; }
  if (S === 'loading') return { loading: true, big: n >= 7 ? n : 0 };
  if (S === 'missing') return n >= 7 && loadErr[n] ? { off: true, why: `Couldn't load the ${n}-player answers (${loadErr[n]}). Trying again in a minute.` } : null;
  const m = mapSpot(game);
  const h = hero();
  const cls = handClass(h.cards);
  const base = { cls, hand: className(cls), pos: game.positions()[game.players.indexOf(h)] };
  if (m.quality === 'off') return { ...base, off: true, why: m.why };
  const probs = strategyAt(S.strat, m.node, cls);
  if (!probs) return { ...base, off: true, why: 'no data' };
  // B-021: a flat row where this hand never gets is a placeholder, not an answer: logged, never graded
  if (isUnreached(probs, { reach: reachAt(S.strat, n, m.path, m.node.p)[cls] })) base.unreached = true;
  const cur = Math.max(...game.players.map(p => p.bet)) / BB;
  // isolating limpers: the open size plus 1 BB per limper (unopened pots only)
  const iso = (a) => (a.t === 'r' && m.limpers && a.to < STACK && game.players.every(p => p.bet <= BB) ? a.to + m.limpers : a.to);
  const mix = m.node.acts.map((a, i) => ({
    t: a.t, to: iso(a), freq: probs[i],
    label: a.t === 'f' ? 'Fold' : a.t === 'c' ? (cur > h.bet / BB ? 'Call' : 'Check') : a.to >= STACK ? 'All-in' : `Raise ${num(iso(a) * BB)}`,
  }));
  const rare = S.vis[m.node.id] < RARE_VIS;
  { const row = isClub() && S.pool ? strategyAt(S.pool.strat, m.node, cls) : null, by = (pr) => m.node.acts.map((a, i) => ({ t: a.t, freq: pr[i] })); // every chart for this row, trusted or not: only grade.js plainWrong reads them
    { const hs = game.history.filter(h => h.street === 'preflop'); base.extraIn = m.path.some((x, i) => hs[i] && hs[i].type === 'call' && m.tree.nodes[x.id].acts[x.ai].t === 'f'); } // callers the chart leaves out: the pot pays a call better than the chart thinks
    base.charts = base.unreached ? null : isClub() ? (row && !isUnreached(row) ? [by(probs), by(row)] : null) : [by(probs)]; }
  // ClubWPT: the vs-this-table row at the same node (base node ids are shared with the pool tree). Limped pots map to a base node
  // that ignores the limpers, so they get no table answer here (fallback label).
  const mkMix = (pr) => m.node.acts.map((a, i) => ({
    t: a.t, to: iso(a), freq: pr[i],
    label: a.t === 'f' ? 'Fold' : a.t === 'c' ? (cur > h.bet / BB ? 'Call' : 'Check') : a.to >= STACK ? 'All-in' : `Raise ${num(iso(a) * BB)}`,
  }));
  let tbl = null, tblThin = false;
  // R7-D14 + R8-D15: the run 7/8 pool solve limp-trapped premiums at unopened first-in spots, so no table answer there (labelled fallback).
  // HEAL A-SHIP2 (B-085): the 2026-12-11 re-solve (limp lock, rake cap 6 BB) passes tools/heal/poolsolve-firstin-test.js at the seats in
  // POOL_FIRSTIN_OK, so those show the table answer first-in again; a seat left out keeps the fallback. Facing-raise spots keep it.
  const clubFirstIn = ['UTG', 'UTG1', 'MP', 'HJ', 'CO', 'BTN', 'SB'].includes(base.pos) && !POOL_FIRSTIN_OK.has(base.pos) && game.players.every(p => p.bet <= BB);
  // HEAL A-SHIP2: the BB in an unraised pot (vs limps or an SB complete) gets no table answer either: the re-solve raises 100% there
  // (J5o included), the same unsourced blinds-over-fold read as BTN/SB first in. Limped pots already fall back (m.limpers); this also
  // covers the BB vs a lone SB complete, the one unraised BB spot that mapped exact. Balanced is still shown.
  const clubBBUnraised = base.pos === 'BB' && game.players.every(p => p.bet <= BB);
  if (isClub() && S.pool && !m.limpers && m.quality === 'exact' && !clubFirstIn && !clubBBUnraised) {
    const tp = strategyAt(S.pool.strat, m.node, cls);
    if (tp && !isUnreached(tp)) { tbl = mkMix(tp); tblThin = (S.pool.vis ? S.pool.vis[m.node.id] : 255) < RARE_VIS; }
  }
  // ClubWPT: thin or approximate spots (and limped 7/8-seat spots with no table answer) are labelled estimates, never counted as exact
  const estimate = isClub() && spotClass({ quality: m.quality, vis: S.vis[m.node.id], limpers: m.limpers, big: n >= 7, hasPool: !!S.pool }) === 'estimate';
  // B-085 (HEAL W1-WIRE, the W1-POOL hand-off): the pool preflop solve cold-calls offsuit hands (JTo, KJo, A6o) vs an early open where
  // Balanced folds. pool-answer.js outOfLine() is the one guard: such a table row is not shown as the green pick; the spot falls back
  // to Balanced, labelled, as an estimate (never graded as vs this table) until the overnight re-solve.
  if (tbl) {
    const foldOf = (xs) => xs.reduce((a, x) => a + (x.t === 'f' ? x.freq : 0), 0);
    const odd = outOfLine(game, game.players.indexOf(h), { mix: { fold: foldOf(tbl) } }, { mix: { fold: foldOf(mix) } });
    if (odd) return withRoll({ ...base, mix, quality: m.quality, why: 'vs this table is out of line with Balanced here (on the re-solve list), so this is the Balanced answer', rare, nodeId: m.node.id, n, suspect: odd, estimateSpot: true });
  }
  if (tbl) return withRoll({ ...base, mix: tbl, tbl, bal: mix, quality: m.quality, why: m.why, rare: tblThin, nodeId: m.node.id, n, ...(tblThin ? { estimateSpot: true } : {}) });
  return withRoll({ ...base, mix, quality: m.quality, why: m.why, rare, nodeId: m.node.id, n, ...(estimate ? { estimateSpot: true } : {}) });
}

const COLOR = { r: '#b48cff', c: '#6aa8ff', f: '#8a8a92' }; // green is reserved for the coach's pick; red only for Mistake (B-224: bets/raises violet)

// The die: a fresh 1-100 roll per decision picks one action from the mix, so mixed
// strategies get played at the right frequencies. Ranges follow the displayed order.
let roll = 0, shownRoll = -1;
function newRoll() { roll = 1 + Math.floor(Math.random() * 100); }
function ordered(mix) { return mix.filter(m => m.freq >= 0.005).sort((a, b) => b.freq - a.freq); }
function withRoll(sp) {
  let lo = 1;
  const list = ordered(sp.mix);
  list.forEach((m, i) => {
    const hi = i === list.length - 1 ? 100 : Math.min(100, lo - 1 + Math.round(m.freq * 100));
    m.lo = lo; m.hi = hi; lo = hi + 1;
  });
  sp.pick = list.find(m => roll >= m.lo && roll <= m.hi) || list[list.length - 1];
  return sp;
}
function mixBar(mix) {
  return `<span class="mixbar">${mix.filter(m => m.freq > 0.005).map(m => `<i style="flex:${m.freq};background:${COLOR[m.t]}"></i>`).join('')}</span>`;
}
// Postflop: 3+ players = estimate mode; heads-up = estimate first, live solver refines (postflop.js)
function postflopSpot() {
  const n = game.players.filter(p => !p.out).length;
  const S = strategies[n];
  if (!S) loadStrategy(n);
  const heroI = game.players.findIndex(p => p.isHero);
  const h = hero();
  const e = estimate(game, heroI, S && S.strat ? S.strat : null);
  const pos = game.positions()[heroI];
  const desc = ownHand(h.cards, game.board); // B-069: his holding, not the board's pair
  if (!e) return { off: true, pos, hand: desc, why: 'no range data' };
  const cur = Math.max(...game.players.map(p => p.bet)) / BB;
  const mix = e.mix.map(m => ({
    ...m,
    label: m.t === 'f' ? 'Fold' : m.t === 'c' ? (cur > h.bet / BB ? 'Call' : 'Check')
      : (m.to * BB >= h.bet + h.stack ? 'All-in' : `${cur > 0 ? 'Raise' : 'Bet'} ${num(m.to * BB)}`),
  }));
  const way = e.villains + 1;
  if (way === 2) pf.request(game, heroI, S && S.strat ? S.strat : null).catch(() => {});
  if (way === 2 && isClub() && game.street === 'flop') libAsk(heroI); // pre-solved flop library (exact matches only; the live solve keeps running)
  // exactly three on the river: the three-player solve (pf.request3), the estimate until it lands or if it times out
  const t3 = !isClub() && way === 3 && game.street === 'river' ? pf.request3(game, heroI, S && S.strat ? S.strat : null) : null;
  const base = { live: way === 2 ? { pending: true } : null, eqNum: e.eq, needNum: e.need, potBB: game.totalPot / BB, provenance: e.provenance || 'rule', // potBB: the Fine bar (grade.js); provenance: B-223
    pos, hand: desc, mix, quality: 'estimate', estimate: true, way,
    why: `${way > 2 ? way + '-way ' : ''}estimate, rough · equity ${Math.round(e.eq * 100)}%${e.need ? ` vs ${Math.round(e.need * 100)}% needed` : ''}${t3 && t3.state === 'pending' ? ' · 3-way solve running' : t3 && t3.state === 'timeout' ? ' · 3-way solve ran out of time' : ''}`,
  };
  if (t3 && t3.state === 'done' && t3.mix) {
    const L = game.legal();
    base.mix = t3.mix.map(a => ({
      t: a.type === 'fold' ? 'f' : a.type === 'check' || a.type === 'call' ? 'c' : 'r',
      to: a.amount, freq: a.freq,
      label: a.type === 'fold' ? 'Fold' : a.type === 'check' ? 'Check' : a.type === 'call' ? 'Call'
        : a.type === 'allin' || a.amount * BB >= L.maxTo ? 'All-in' : `${a.type === 'bet' ? 'Bet' : 'Raise'} ${num(a.amount * BB)}`,
    }));
    base.estimate = false; base.quality = 'approx'; base.three = { iters: t3.iters, ms: t3.ms };
  }
  if (isClub()) { base.bal = base.mix.map(m => ({ ...m })); withRoll(base); return attachBr(base); } // ClubWPT: Balanced stays the estimate/HU solve; the table answer is the pool best response
  return withRoll(base);
}

// ---- ClubWPT postflop: the pool best response (run 8). One worker job per hero decision; buttons never wait.
let brClient = createBrClient();
// Answers he acted before (B-005) finish in the background. None is dropped (2026-12-22: a second quick choice used to cancel the first
// one's answer, half of his fast postflop choices): up to LATE_MAX run at once, the rest wait their turn; a failed one is tried once more.
const LATE_MAX = 2, lateRun = new Map(), lateQ = [], idleClients = []; // lateRun: job -> client
const lateOpts = { pool: 'clubwpt', draws: LIVE_DRAWS };
function pumpLate() {
  while (lateQ.length && lateRun.size < LATE_MAX) {
    const job = lateQ.shift(), c = idleClients.pop() || createBrClient({ timeoutMs: 30000 });
    c.timeoutMs = 30000; c.force = brClient.force; lateRun.set(job, c);
    c.start(job.spot, lateOpts, { onResult: (r) => { try { lateGrade(job, r, job.spot); } finally { lateDone(job); } }, onError: () => lateFail(job) });
  }
}
function lateDone(job) {
  if (job.rec) latePending.delete(job.rec);
  const c = lateRun.get(job); if (c) { lateRun.delete(job); if (c !== brClient && idleClients.length < LATE_MAX) idleClients.push(c); }
  pumpLate(); if (graded && graded.rec && graded.rec === job.rec) desk.regraded(graded.html);
  refreshLate();
}
function lateFail(job) {
  if (job.late && !job.retried) { job.retried = true; const c = lateRun.get(job); if (c) { lateRun.delete(job); if (c !== brClient && idleClients.length < LATE_MAX) idleClients.push(c); } lateQ.push(job); pumpLate(); return; }
  if (job.late) { job.late.rec.lateFailed = true; H.lateGraded(job.late.rec, false); job.late = null; }
  lateDone(job);
}
let brJob = null; // {key, state:'working'|'ready'|'estimate', result, progress, ms}
const pageStart = Date.now();
function readsForSpot() { // reads Levi made this session: seat -> {archetype, conf}
  const out = {};
  for (const r of RD.load()) if (r && r.t >= pageStart && r.archetype) out[r.seat] = { archetype: r.archetype, conf: r.conf };
  return out;
}
function startBrJob() {
  const key = `${game.handNo}:${game.street}:${game.history.length}`;
  if (brJob && brJob.key === key) return brJob;
  const job = brJob = { key, state: 'working', result: null, progress: 0, t0: Date.now(), ms: null, err: null };
  const heroI = game.players.findIndex(p => p.isHero);
  let spot;
  try { spot = spotFromGame(game, heroI, { reads: readsForSpot() }); } catch (e) { job.state = 'estimate'; job.err = String(e); return job; }
  job.spot = spot; // HEAL W2-DECIDER: the Decider reads the same spot the engine priced
  const tg = job.tg = { street: game.street, toCall: game.legal().toCall, n: game.players.filter(p => !p.folded && !p.out).length, hclass: clubHandClass(game.players[heroI].cards, game.board) }; // hclass: the gate shows a multiway value bet only with a very strong hand (v10-mw)
  brClient.start(spot, lateOpts, {
    onProgress: (f) => { if (brJob !== job) return; job.progress = f; document.querySelectorAll('[data-br-progress]').forEach(el => { el.textContent = el.textContent.replace(/\d+%/, Math.round(f * 100) + '%'); }); },
    onResult: (r) => {
      if (job.late) { try { lateGrade(job, r, spot); } finally { lateDone(job); } } // he already acted: write the grade back into his record (B-005)
      if (brJob !== job) return; job.ms = Date.now() - job.t0;
      const why = untrustedPick({ street: tg.street, toCall: tg.toCall, nPlayers: tg.n, pick: r && r.pick, answer: r, hclass: tg.hclass }); // HEAL B-098/B-238: answer carries bluffVsStation
      const insane = why ? null : sanityGate(spot, r); // B-057: an option value that is impossible from here withholds the answer
      if (why) { job.state = 'estimate'; job.withheld = why; job.price = r && r.price; job.raw = sanityGate(spot, r) ? null : r; /* the side judgement reads it, no screen shows it */ } // trust gate (js/trust-gate.js); job.price feeds gradeWithheld (B-098)
      else if (insane) { job.state = 'estimate'; job.insane = insane; CP.noteGate(insane); }
      else { job.state = 'ready'; job.result = r; }
      onBrUpdate();
    },
    onError: (e) => { if (job.late) lateFail(job); if (brJob !== job) return; job.state = 'estimate'; job.err = String(e); job.ms = Date.now() - job.t0; onBrUpdate(); },
  });
  return job;
}
// after his decision: stop the table answer, unless he acted before it landed (B-005): then it finishes in the background for the late grade
function releaseBr() {
  if (!(brJob && brJob.late && brClient.busy())) { brClient.cancel(); return; }
  if (lateRun.size >= LATE_MAX) { brClient.cancel(); lateQ.push(brJob); return; }
  const force = brClient.force; lateRun.set(brJob, brClient);
  brClient = idleClients.pop() || createBrClient(); brClient.timeoutMs = 12000; brClient.force = force;
}
function attachBr(sp) {
  const job = startBrJob();
  sp.toCallBB = game.legal().toCall / BB; // B-205: a withheld note says what the price asks
  sp.brKey = job.key; sp.brSpot = job.spot || null; sp.brState = job.state; sp.br = job.result; sp.brProgress = job.progress; sp.brWithheld = job.withheld || null; sp.brPrice = job.withheld ? job.price || null : null; sp.brInsane = job.insane || null; sp.brRaw = job.withheld ? job.raw || null : null; sp.brTg = job.tg || null;
  if (job.state === 'ready') { sp.mix = BRV.brMix(job.result); sp.provenance = job.result.provenance || 'model'; withRoll(sp); }
  return sp;
}
// HEAL W2-DECIDER: the reason / next-time / verdict for the live spot, from the Decider (js/decider.js, js/reason.js).
// g = the graded choice (br-view gradeBr) once he acted; an off-menu size passes its priced row (chosenRow).
function brReason(sp, g) {
  if (!sp || sp.brState !== 'ready' || !sp.br || !sp.brSpot) return null;
  try {
    const sd = deciderInput(sp.brSpot, sp.br, sp.br.flips);
    let opts = {};
    if (g) {
      opts = { chosen: g.chosen, tier: g.tier === 'good' ? 'fine' : g.tier }; sd.lossBB = g.lossBB; // the verdict quotes the chip's BB
      if (!sp.br.options.some(o => o.key === g.chosen)) sd.chosenRow = { key: g.chosen, label: g.chosenLabel || g.chosen, bb: g.chosenBB };
    }
    return R.reasonFor(sd, opts);
  } catch (e) { return null; }
}
// preflop (B-245): hand group + seat + table, from the graded mix; the engine flip reads the same node's 169 mixes
function preReason(sp, d, S, chosenT, tier) {
  if (!sp || !d || !sp.mix) return null;
  try {
    const tbl = isClub() && sp.tbl;
    let mixes = null;
    try { mixes = tbl ? (S && S.pool && S.pool.strat ? nodeMixes(S.pool.strat, d.node) : null) : d.mixes; } catch (e) { mixes = null; }
    const L = game.legal();
    return R.reasonFor({ street: 'preflop', cls: d.cls, hero: hero().cards.slice(), pos: sp.pos, sit: preflopSit(), nSeats: game.players.filter(p => !p.out).length,
      answer: tbl ? 'table' : 'balanced', mix: tbl ? sp.tbl : (sp.bal || sp.mix), mixes, toCall: L.toCall / BB, pot: game.totalPot / BB,
      eq: d.eq != null ? d.eq : undefined, need: d.need != null ? d.need : undefined, provenance: tbl ? 'model' : sp.estimateSpot || sp.estimate ? 'estimate' : (G.balancedProvenance(sp).kind === 'early' ? 'early' : 'solved'), ...(chosenT ? { chosen: chosenT } : {}) }, chosenT ? { chosen: chosenT, tier } : {});
  } catch (e) { return null; }
}
// the graded choice on screen for this spot (null before he acts)
const gradedHere = () => (graded && graded.hand === game.handNo && graded.street === game.street ? graded : null);
const balRows = (mix) => `<div class="mixrows">${mix.filter(m => m.freq >= 0.005).sort((a, b) => b.freq - a.freq).map((m, i) =>
  `<div class="mixrow"><span${i === 0 ? ' data-pick' : ''}>${m.label}</span><i><b style="width:${Math.round(m.freq * 100)}%;background:${COLOR[m.t]}"></b></i><em>${Math.round(m.freq * 100)}%</em></div>`).join('')}</div>`;
function brPanelHost() { return isClub() && cs && cs.brKey ? BRV.answersPanelHTML(cs, balRows) : ''; }
function onBrUpdate() {
  if (!heroTurn || !cs || !brJob || cs.brKey !== brJob.key) return;
  attachBr(cs);
  refreshCoach();
  const slot = document.querySelector('#panelBody [data-why-slot]');
  if (slot && $('panel').classList.contains('on')) slot.innerHTML = whyHeadHTML(); // B-234: the head fills in when the answer lands
  const host = document.querySelector('#panelBody [data-br-host]');
  if (host && $('panel').classList.contains('on')) keepFolds($('panelBody'), () => { host.outerHTML = brPanelHost(); });
}
/* a late answer rebuilds an open panel: every fold he opened (or shut) stays as he left it, and the page does not jump */
function keepFolds(view, draw) {
  const key = (d, seen) => { const k = d.className + '|' + (d.querySelector('summary')?.textContent || ''), i = seen[k] = (seen[k] || 0) + 1; return k + i; };
  const was = {}, a = {}, b = {}; view.querySelectorAll('details').forEach(d => { was[key(d, a)] = d.open; });
  let sc = view; while (sc && sc.scrollTop === 0) sc = sc.parentElement; const top = sc ? sc.scrollTop : 0;
  draw();
  view.querySelectorAll('details').forEach(d => { const k = key(d, b); if (k in was) d.open = was[k]; });
  if (sc) sc.scrollTop = top;
}

function meter(lv) {
  if (!lv || lv.pending) return '<span class="meter-text">solving…</span>';
  if (lv.error) return `<span class="meter-text">solver unavailable</span>`;
  let fill, text;
  if (lv.exploit != null) {
    // log scale: 20% of pot = empty, 0.3% = full
    fill = Math.max(0.03, Math.min(1, Math.log(20 / Math.max(0.3, lv.exploit)) / Math.log(20 / 0.3)));
    text = `${lv.done ? 'Solved' : 'Solving'} · within ${lv.exploit < 1 ? lv.exploit.toFixed(2) : lv.exploit.toFixed(1)}% of pot`;
  } else {
    fill = Math.min(1, lv.elapsed / lv.maxMs);
    text = `${lv.done ? 'Solved' : 'Solving'} · ${lv.iter} passes`;
  }
  const notes = [lv.lib ? 'pre-solved overnight' : '', lv.depthLimited ? 'river estimated' : '', lv.approx ? 'bet size off-tree' : '', lv.source === 'rough' || lv.source === 'narrowed' ? 'rough ranges' : ''].filter(Boolean);
  return `<span class="meter"><i style="width:${Math.round(fill * 100)}%"></i></span><span class="meter-text">${text}${notes.length ? ' · ' + notes.join(' · ') : ''}</span>`;
}

const ESTIMATE_NOTE = '<p class="dim" data-estimate>This answer is an estimate: few solved hands reach this spot, or it only maps approximately.</p>';
function tag(sp) {
  if (sp.solved) { const pv = G.balancedProvenance(sp); return pv.kind === 'early' ? ' <em data-early-solve>early solve</em>' : pv.kind === 'reply' ? ' <em data-reply>best reply for your hand</em>' : pv.kind === 'estimate' ? ' <em data-estimate>estimate, rough ranges</em>' : pv.label !== 'Balanced' ? ` <em data-prov-note>${pv.label.replace(/^Balanced \((.*)\)$/, '$1').toLowerCase()}</em>` : ''; } // B-211, B-199
  if (sp.estimateSpot) return ' <em data-estimate>estimate, rough</em>';
  if (sp.three) return ' <em>≈ 3-way solve</em>';
  if (sp.estimate) return ` <em>≈ ${sp.why}</em>`;
  if (sp.quality === 'approx') return ` <em>≈ ${sp.why}</em>`;
  if (sp.rare) return ' <em>≈ rare spot</em>';
  return '';
}

// what goes in the status line
// B-021: Balanced never reaches this spot with this hand (a flat placeholder row): no mix, no die, no green pick before he acts,
// unless a real table answer exists for the spot (ClubWPT preflop pool row), which keeps its own line.
function noPick(sp) { return !!(sp && sp.unreached && !sp.tbl); }
const unreachedLine = (sp) => `<span class="mixline dim" data-unreached>not reached with ${sp.hand}: Balanced has no answer here</span>`;
// ClubWPT status line: both answers by name. The table pick is green (class picked on a b), Balanced is white (data-pick).
function statusBlocks(sp) {
  const pct = (m) => `${m.label} ${Math.round(m.freq * 100)}%`;
  const balMix = (sp.bal || sp.mix).filter(m => m.freq >= 0.005).sort((a, b) => b.freq - a.freq);
  const topB = balMix[0];
  const bal = sp.unreached ? `<span class="mx dim" data-unreached>not reached with ${sp.hand}</span>` : balMix.map(m => `<span class="mx">${m === topB ? `<b data-pick>${pct(m)}</b>` : pct(m)}</span>`).join('');
  const est = sp.estimateSpot ? ' <em data-estimate>estimate, rough</em>' : '';
  const green = (mix, pick) => ordered(mix).filter(m => m.hi >= m.lo).map(m => `<span class="mx"><b class="${pick === m ? 'picked' : ''}" style="${pick === m ? 'color:var(--go)' : 'color:' + COLOR[m.t]}">${pct(m)}</b></span>`).join('');
  if (sp.tbl) {
    return `<span data-answer="table" class="ans-line"><em class="alab">vs this table</em>${est}<span class="mixline">${green(sp.mix, sp.pick)}</span></span><span data-answer="balanced" class="ans-line"><em class="alab">Balanced</em><span class="mixline">${bal}</span></span>`;
  }
  // no table answer: the pick shown is Balanced, green only as this labelled fallback (and never for a placeholder, B-021)
  if (sp.unreached) return `<span data-answer="table" class="ans-line" data-fallback><em class="alab">${sp.n === 7 ? 'vs this table: not solved for 7 players yet' : 'vs this table: none yet'}</em></span><span data-answer="balanced" class="ans-line"><em class="alab">Balanced</em>${est}<span class="mixline">${bal}</span></span>`;
  return `<span data-answer="table" class="ans-line" data-fallback><em class="alab">${sp.n === 7 ? 'vs this table: not solved for 7 players yet, showing Balanced' : 'vs this table: none yet, showing Balanced'}</em><span class="mixline">${green(sp.mix, sp.pick)}</span></span><span data-answer="balanced" class="ans-line"><em class="alab">Balanced</em>${est}<span class="mixline">${bal}</span></span>`;
}
// playtest 2026-12-16 #1: his last manual result, named by its street (same hand) or 'Last hand'; full = with its detail line
function prevGradeHTML(full) {
  if (!graded) return '';
  const when = graded.hand !== game.handNo ? 'Last hand' : graded.street ? graded.street[0].toUpperCase() + graded.street.slice(1) : '';
  const lbl = when ? `<em class="prev-st">${when}:</em> ` : '';
  const rv = graded.handRec && !heroTurn ? ' <button class="last-review" data-last-review aria-label="Review that hand">Review</button>' : '';
  // a late answer named a mistake after that hand was over and this chip is about another choice: the mistake takes the chip
  if (graded.hand !== game.handNo && handEnd && handEnd.hand === graded.hand && handEnd.late && graded.cls !== 'r') {
    const rc = recapOf(handEnd);
    if (rc && /^Mistake/.test(rc.short)) return `<span class="coach">${lbl}<span class="grade r">${rc.short}</span>${rv}</span>`;
  }
  if (full) return graded.html.replace(/(Too close to call) · costs [^<]*/, '$1').replace('<span class="grade', `${lbl}<span class="grade`) + rv;
  const m = graded.html.replace(/(Too close to call) · costs [^<]*/, '$1').match(/<span class="grade [a-z]">[^<]*<\/span>/);
  return m ? lbl + m[0] + rv : '';
}
// R1 B-015: a grade from an earlier street stays readable but dimmed, named by its street, so it is never read as this street's.
// coach 'always' on the phone: the live answer owns the line on his turn (table rule T11); his result returns as he acts. Desktop keeps both.
function keptLineHTML(html) {
  const old = graded && html === graded.html && (graded.hand !== game.handNo || (graded.street && graded.street !== game.street));
  return old ? `<span class="prev-grade">${prevGradeHTML(true)}</span>` : html;
}
function coachHTML() {
  if (skipLine && skipHand === game.handNo && !(heroTurn && cs && settings.coach === 'always')) return skipLine;
  if (heroTurn && cs && settings.coach === 'always') {
    if (cs.loading) return `<span class="coach dim">${cs.big ? `Loading the ${cs.big}-player answers…${loadStage[cs.big] && loadStage[cs.big] !== 'ready' ? ' ' + loadStage[cs.big] : ''}` : 'Coach loading…'}</span>`;
    if (cs.off) return cs.pos ? `<span class="coach dim">${cs.pos} · ${cs.hand} · no solution here (${cs.why})</span>` : `<span class="coach dim">${cs.why}</span>`;
    const parts = ordered(cs.mix).filter(m => m.hi >= m.lo)
      .map(m => `<span class="mx"><b class="${cs.pick === m ? 'picked' : ''}" style="color:${COLOR[m.t]}">${m.label}</b> ${m.lo === m.hi ? m.lo : m.lo + '–' + m.hi}</span>`).join('');
    if (isClub()) {
      const anim2 = roll !== shownRoll ? ' anim' : '';
      shownRoll = roll;
      return `<span class="coach club-ans"><span class="coach-top"><span class="ct-txt">${noPick(cs) ? '' : `<span class="die${anim2}">${roll}</span>`}${cs.pos} · ${lineHand(cs.hand)}</span><button class="why-btn">Why?</button></span>${cs.brKey ? BRV.tableStatusHTML(cs) + BRV.balancedStatusHTML(cs, (m) => `${m.label} ${Math.round(m.freq * 100)}%`) : statusBlocks(cs) + (cs.live ? `<span class="meter-row">${meter(cs.live)}</span>` : '')}</span>`;
    }
    const lv = cs.live ? `<span class="meter-row">${meter(cs.live)}</span>`
      : cs.three ? `<span class="meter-row"><span class="meter-text" data-coach="three-way">3-way solve · No guarantee</span></span>` : '';
    const anim = roll !== shownRoll ? ' anim' : '';
    shownRoll = roll;
    if (cs.unreached) return `<span class="coach"><span class="coach-top"><span class="ct-txt">${cs.pos} · ${lineHand(cs.hand)}</span><button class="why-btn">Why?</button></span>${unreachedLine(cs)}</span>`; // B-021
    return `<span class="coach"><span class="coach-top"><span class="ct-txt"><span class="die${anim}">${roll}</span>${cs.pos} · ${lineHand(cs.hand)}${tag(cs)}</span><button class="why-btn">Why?</button></span><span class="mixline">${parts}</span><span class="mixfoot">${mixBar(cs.mix)}${lv}</span></span>`;
  }
  if (graded && settings.coach !== 'off') return graded.html; /* coach Off: no kept grade on the table (Levi 2026-12-18) */
  return '';
}

function grade(type, toChips) {
  const sp = cs;
  if (!sp || sp.loading || sp.off || !sp.mix) { noteGap(type); return; }
  const t = type === 'fold' ? 'f' : type === 'raise' ? 'r' : 'c';
  const byT = {};
  for (const m of (sp.bal || sp.mix)) byT[m.t] = (byT[m.t] || 0) + m.freq;
  const brLive = isClub() && sp.brKey && game.street !== 'preflop'; // ClubWPT postflop: always logged (table answer or labelled estimate)
  if (byT[t] === undefined && !(t === 'f' && byT.c !== undefined) && !brLive) { noteGap(type); return; }
  const potBB = game.totalPot / BB;
  // HEAL W1-GRADE: one scale (js/grade.js). Balanced by EV loss when the solve gives values, frequency as the tie-break (B-255)
  let bG = G.balancedGrade({ mix: sp.bal || sp.mix, chosen: t, values: sp.values || null, exploit: sp.live && sp.live.exploit != null ? sp.live.exploit : null, pot: potBB, unreached: sp.unreached, street: game.street });
  if (G.isRoughLive(sp.live)) bG = G.gradeLoss({ none: 'rough' }); // D29/D31: a solve on guessed ranges never grades
  let bword = bG.word, bcls = bG.cls, chip = bG.label, gWhy = bG.tier === 'none' ? bG.why : null;
  let word = bword, cls = bcls, poolRec = null, brG = null;
  // no table answer was ready: nothing to grade against yet. Acted while it was still working (B-005): a visible "Not graded" chip,
  // counted, and the answer keeps working in the background so the grade is written back into the record when it lands (lateGrade).
  const early = brLive && sp.brState === 'working';
  if (brLive && !(sp.brState === 'ready' && sp.br)) {
    const ng = G.gradeLoss({ none: early ? 'early' : sp.brWithheld ? 'untrusted' : sp.brInsane ? 'insane' : 'estimate' });
    [word, cls, chip, gWhy] = [ng.word, ng.cls, ng.label, ng.why];
  }
  // withheld: what the price (or the part of the answer we do trust) still says, labelled as its own kind and kept out of the record
  const side = brLive && sp.brWithheld && sp.brRaw ? sideJudge({ street: game.street, toCall: game.legal().toCall, nPlayers: sp.brTg.n, answer: sp.brRaw, chosen: sideKey(type), pot: potBB, hclass: sp.brTg.hclass }) : null;
  if (side) { chip = R.sideLabel(side); cls = sideCls(side); }
  if (isClub() && sp.brKey && sp.brState === 'ready' && sp.br) { // pool best response ready at decision time: the chosen option graded vs the shown pick
    // one shared rule (br-view gradeBr -> grade.js, B-003/B-252): the chip, the leak record (club-post isMistake) and the review read the same tier.
    // An off-menu size is priced between the two nearest priced sizes and marked est (B-101).
    brG = BRV.gradeBr(sp.br, type, (toChips || 0) / BB, { pot: potBB, street: game.street });
    if (brG) { word = brG.word; cls = brG.cls; chip = brG.label; gWhy = null; }
  }
  if (isClub() && sp.tbl) {
    // ClubWPT with a table answer: the chip grades the vs-this-table mix (no option values: frequency, same scale); the Balanced grade stays in the record's own fields
    const tg = G.balancedGrade({ mix: sp.tbl, chosen: t, values: null, pot: potBB, street: game.street });
    [word, cls, chip] = [tg.word, tg.cls, tg.label];
    const tp = [...sp.tbl].sort((a, b) => b.freq - a.freq)[0];
    poolRec = { grade: word, gcls: cls, pick: tp ? tp.label : null, mix: sp.tbl.map(m => ({ t: m.t, label: m.label, freq: +m.freq.toFixed(3) })) };
  }
  // a rough preflop / 6-max answer never stamps Mistake or Best (grade.js roughSpot), unless every chart rules his choice out
  const roughA = !brLive && G.roughSpot(sp, game.street), plain = roughA && !!sp.charts && !(t === 'c' && sp.extraIn) && G.plainWrong(sp.charts, t);
  if (roughA && !plain && bG.tier !== 'none') {
    const rg = G.roughGrade(sp.tbl || sp.bal || sp.mix, game.legal().toCall > 0);
    [word, cls, chip] = [rg.word, rg.cls, rg.label]; [bword, bcls] = [rg.word, rg.cls];
    if (poolRec) { poolRec.grade = rg.word; poolRec.gcls = rg.cls; }
  }
  if (sp.quality === 'exact' && !sp.rare && !roughA && !assisted && !sp.unreached) {
    session.pfN++;
    if (cls === 'g') session.pfGood++;
  }
  // B-215: the Balanced mix in words, sizes named, "how often the solver does it"
  const pv = G.balancedProvenance(sp);
  const solver = G.mixWords(sp.mix, { pot: potBB, cur: game.legal().toCall > 0 ? game.currentBet / BB : 0 });
  const balLab = pv.kind === 'none' ? 'Balanced' : pv.label; // D22/D30/D29/D5: the label says what kind of answer it is
  // HEAL W2-DECIDER: the Decider's lines for this choice. Preflop (B-245): the hand group + seat + table rule on every chip;
  // postflop (B-244): a graded Mistake carries its next-time rule under the chip.
  let rs = null, chipLine = '';
  if (game.street === 'preflop' && !sp.unreached) {
    const heroI = game.players.findIndex(p => p.isHero), S = strategies[game.players.filter(p => !p.out).length];
    const d = S && S.strat ? (() => { try { return preflopDetail(game, heroI, S.strat); } catch (e) { return null; } })() : null;
    rs = preReason(sp, d, S, t, cls === 'g' ? (word === 'Best' ? 'best' : 'fine') : cls === 'r' ? 'mistake' : null);
    if (rs) chipLine = `<span class="chip-next" data-chip-next>${R.chipPre(rs, cls === 'g' ? (word === 'Best' ? 'best' : 'fine') : cls === 'r' ? 'mistake' : '')}${assisted ? " · Assisted" : ""}</span>`;
  } else if (brG) {
    rs = brReason(sp, brG);
    if (rs && brG.tier === 'mistake') chipLine = `<span class="chip-next" data-chip-next>${R.chipNext(rs)}${assisted ? " · Assisted" : ""}</span>`;
  }
  graded = {
    hand: game.handNo, street: game.street, brG, rs, tier: brG ? brG.tier : roughA && !plain ? 'none' : bG.tier, chip, cls, side,
    html: `<span class="coach"${early ? ' data-early="1"' : ''}><span class="grade ${cls}">${chip}</span> ${sp.pos} · ${lineHand(sp.hand)}${brG || side ? '' : plain ? ' <em>every answer agrees</em>' : roughA && /^Rough/.test(chip) ? '' : tag(sp)}<br>${chipLine || `<span class="dim">${side ? R.sideLine(side) : sp.unreached && !sp.tbl ? 'not reached with ' + sp.hand + ': not graded' : brG ? brDetail(sp.br, brG) : gWhy ? 'not graded: ' + gWhy : (isClub() ? (sp.tbl ? 'vs this table: ' : NO_TABLE_LABEL + ': ') : '') + (isClub() && (sp.tbl || balLab === 'Balanced') ? '' : balLab + ' ') + solver}${assisted ? ' · Assisted' : ''}</span>`}</span>`,
  };
  if (!autoPlayed && settings.coach !== 'off') desk.decided(deskCoachDetail(), graded.html); /* auto actions keep his last manual result in the pane */
  const rec = logHeroDecision(sp, t, brLive ? word : bword, brLive ? cls : bcls, poolRec, brG, toChips);
  graded.chip = chip; graded.cls = cls;
  graded.rec = rec;
  if (rec && side) rec.side = side;
  if (rec && plain) rec.plain = true;
  if (rec && rs) rec.rs = { line: rs.line, next: rs.next, verdict: rs.verdict, rules: rs.rules, prov: rs.prov }; // replay + orbit review read these (B-244)
  if (rec) handSteps.push({ street: game.street, act: type === 'raise' ? (game.legal().toCall > 0 || game.street === 'preflop' ? 'raise' : 'bet') : type === 'call' && game.legal().toCall === 0 ? 'check' : type, rec });
  if (early && rec && brJob && sp.brKey === brJob.key) watchLate(brJob, rec, sp, type, toChips);
}
// the chip's second line for a graded table answer: the pick and one BB number (his loss vs the pick)
function brDetail(br, g) {
  // one BB number per step (B-118): the chip carries it ("Mistake −2.3 BB"); this line names the pick and, for an off-menu size, that
  // it was priced between two sizes (B-101). B-117: a choice worth more than a softened pick is never said to "risk more".
  const pk = BRV.shortLabel(br.options.find(o => o.key === g.pick).label);
  const tail = g.tier === 'best' ? (g.chosen === g.pick ? ' (your choice)' : ', yours is worth the same')
    : g.chosenBB > g.bestBB ? ', yours pays a bit more on our read' // T11: four phone lines at most; the Why says why the pick is safer
    : g.tier === 'fine' || g.tier === 'good' ? `, yours is within ${G.r1(G.fineBar(g.pot))} BB of it`
    : '';
  return `vs this table (our model): ${pk}${BRV.softened(br) ? ' (safer pick)' : ''}${tail}${g.est ? ' · size estimated' : ''}`;
}
// classifier inputs for club-post.js enrich, taken at decision time (the game moves on before a late answer lands)
function enrichCtx() {
  const heroI = game.players.findIndex(p => p.isHero);
  const opp = game.players.map((q, i) => i).filter(i => i !== heroI && !game.players[i].folded && !game.players[i].out);
  const ag = [...game.history].reverse().find(h => h.street === game.street && h.type === 'raise' && h.seat !== heroI);
  // v11-leaks habits: he bet or raised this street and was raised; players still to act behind him (engine: seats that still owe an action)
  const raised = !!ag && game.history.some(h => h.street === game.street && h.type === 'raise' && h.seat === heroI);
  const behind = [...(game.needs || [])].filter(i => i !== heroI && opp.includes(i)).length;
  return { hero: game.players[heroI].cards.slice(), players: opp.length + 1, bettor: ag ? ag.seat : null, live: opp, raised, behind };
}
// B-005 (b): he acted before the table answer. Keep the job running; when it lands, grade the stored decision with the same rule
// (trust gate and sanity gate included) and write the grade back into the hand record and the club-post chances, once.
const sideKey = (type, toCall = game.legal().toCall) => (type === 'raise' ? (toCall > 0 ? 'raise' : 'bet') : type === 'call' && !(toCall > 0) ? 'check' : type);
const sideCls = (side) => (side.verdict === 'miss' ? 'y' : 'n'); // never the red of a graded Mistake
function watchLate(job, rec, sp, type, toChips) {
  rec.early = true; CP.noteEarly();
  latePending.add(rec); job.rec = rec;
  job.late = { rec, type, steps: handSteps, toBB: (toChips || 0) / BB, pot: game.totalPot / BB, ctx: enrichCtx(), estimateSpot: !!sp.estimateSpot, tg: job.tg };
}
function lateGrade(job, r, spot) {
  const L = job.late; job.late = null;
  if (!L || !r || L.rec.lateGraded) return;
  const rec = L.rec;
  const gated = untrustedPick({ street: L.tg.street, toCall: L.tg.toCall, nPlayers: L.tg.n, pick: r.pick, answer: r, hclass: L.tg.hclass });
  const why = gated || (spot && sanityGate(spot, r));
  if (why) {
    rec.lateWithheld = why; if (gated && r.price) rec.wprice = r.price;
    const side = gated && spot && !sanityGate(spot, r) ? sideJudge({ street: L.tg.street, toCall: L.tg.toCall, nPlayers: L.tg.n, answer: r, chosen: sideKey(L.type, L.tg.toCall), pot: L.pot, hclass: L.tg.hclass }) : null;
    if (side) rec.side = side;
    H.lateGraded(rec, false);
    if (graded && graded.rec === rec) {
      graded.side = side; if (side) { graded.chip = R.sideLabel(side); graded.cls = sideCls(side); }
      graded.html = `<span class="coach" data-late="1"><span class="grade ${side ? sideCls(side) : 'n'}">${side ? R.sideLabel(side) : G.WORDS.none}</span> ${rec.pos} · ${lineHand(rec.hand)}<br><span class="dim">${side ? R.sideLine(side) : 'not graded: ' + G.WHY.untrusted}${rec.assisted ? ' · Assisted' : ''}</span></span>`;
    }
    return;
  } // B-098: trust-gate only (a sanity-gated answer's price is not trusted)
  const g = BRV.gradeBr(r, L.type, L.toBB, { pot: L.pot, street: L.tg.street });
  if (!g) return;
  const cls = g.cls;
  RG.writeTable(rec, r, g, spot, L.ctx); rec.lateGraded = true;
  if (!L.estimateSpot) delete rec.estimate;
  if (handEnd && handEnd.steps === L.steps) handEnd.late = true; // the hand is over: his kept chip may have to name this one
  H.lateGraded(rec, true);
  CP.noteLate();
  if (graded && graded.rec === rec) { // still on screen: swap the "Not graded" chip for the real one
    graded.html = `<span class="coach" data-late="1"><span class="grade ${cls}">${g.label}</span> ${rec.pos} · ${lineHand(rec.hand)}<br><span class="dim">${brDetail(r, g)} · graded late${rec.assisted ? ' · Assisted' : ''}</span></span>`;
    graded.chip = g.label; graded.cls = cls; graded.tier = g.tier;
  }
}

// preflop situation label from the history before the hero acts
function preflopSit() {
  const before = [];
  for (const h of game.history) { if (h.street !== 'preflop') break; before.push(h); }
  const raises = before.filter(h => h.type === 'raise').length;
  const limps = before.filter(h => h.type === 'call' && h.amount <= BB).length;
  return raises === 0 ? (limps ? 'vs limpers' : 'first in') : raises === 1 ? 'vs open' : raises === 2 ? 'vs 3-bet' : 'vs 4-bet+';
}

function logHeroDecision(sp, t, word, gcls, poolRec, brG, toChips) {
  const heroI = game.players.findIndex(p => p.isHero);
  const L = game.legal();
  const pre = game.street === 'preflop';
  const rec = {
    street: game.street, pos: sp.pos, hand: sp.hand, chosen: t, grade: word, gcls,
    mix: (sp.bal || sp.mix).map(m => ({ t: m.t, label: m.label, freq: +m.freq.toFixed(3) })),
    pick: sp.bal ? [...sp.bal].sort((a, b) => b.freq - a.freq)[0].label : sp.pick ? sp.pick.label : null,
    quality: pre ? (sp.quality === 'exact' && !sp.rare ? 'exact' : sp.quality) : sp.solved ? 'solved' : 'estimate',
    facing: L.toCall > 0, firstAct: !pre && !game.history.some(h => h.street === game.street), board: game.board.slice(), pot: game.totalPot / BB,
    need: L.toCall > 0 ? L.toCall / (game.totalPot + L.toCall) : null,
  };
  rec.curBB = game.currentBet / BB; rec.toCallBB = L.toCall / BB; // the sizing lesson's inputs (size-lesson.js)
  try { rec.line = streetLine(game, heroI); } catch (e) { /* B-060: the replay row's action line is best-effort */ }
  { const me = game.players[heroI], opp = game.players.filter((q, i) => i !== heroI && !q.folded && !q.out);
    rec.stackBB = +(Math.min(me.stack + me.bet, ...opp.map(q => q.stack + q.bet).concat([Infinity])) / BB - L.toCall / BB).toFixed(1);
    rec.vs = game.players.map((q, i) => i).filter(i => i !== heroI && !game.players[i].folded && !game.players[i].out).map(i => game.positions()[i]); }
  if (t === 'r' && toChips) { rec.size = +(toChips / BB).toFixed(2); rec.sizePct = Math.round(100 * (toChips - game.currentBet) / Math.max(1, game.totalPot + L.toCall)); rec.sizeWord = L.currentBet === 0 ? 'Bet' : 'Raise to'; }
  if (!pre) { // what the BB price needs: how converged the solve was, and what could be lost (history.priceOf)
    rec.exploit = cs && cs.live && cs.live.exploit != null ? cs.live.exploit : null;
    rec.risk = Math.max(L.toCall / BB, ...(sp.mix || []).map(m => m.t === 'r' && m.to ? m.to : 0));
    if (rec.quality === 'solved' && !(rec.exploit != null && rec.exploit <= 1)) rec.quality = 'estimate'; /* D19: only a settled solve (measured, <= 1% of pot) grades */
  }
  if (isClub()) { rec.mode = 'clubwpt'; rec.answerKind = answerKindOf(sp); if (poolRec) { rec.pool = { grade: poolRec.grade, pick: poolRec.pick, gcls: poolRec.gcls }; rec.tmix = poolRec.mix; } } // w-answers fills answerKind/pool
  if (isClub() && !pre && sp.brKey) { // ClubWPT postflop: table answer when it was ready, else a labelled estimate that never counts as a chance
    rec.answerKind = brG ? 'table' : 'estimate'; rec.quality = brG ? 'table' : 'estimate'; rec.postLeak = null;
    if (brG) { rec.br = RG.brRecord(sp.br, brG); rec.pick = rec.br.pickLabel; } else { rec.estimate = true; if (sp.brState === 'working') rec.early = true; if (sp.brWithheld) rec.gate = sp.brWithheld; /* why, for counting; rec.withheld only with its price */ if (sp.brWithheld && sp.brPrice) { rec.withheld = sp.brWithheld; rec.wprice = sp.brPrice; } if (sp.brInsane) rec.insane = sp.brInsane; } // B-098: a withheld answer's price, graded two-sided (club-post-leaks withheldGrade) // R1 B-058: a late table grade may still land, so no equity-vs-price grade yet
    if (brG) CP.enrich(rec, sp.br, enrichCtx()); // postLeak + classifier inputs (club-post.js): hero cards, live players, who bet, posterior
  }
  if (assisted) rec.assisted = true;
  if (autoPlayed) rec.auto = true; // R1 B-008 (table lane): played itself, never his choice
  if (sp.estimateSpot || (pre && G.roughSpot(sp, 'preflop'))) rec.estimate = true; // thin/approximate spot: not an exact record (the one rough rule, grade.js)
  if (G.isRoughLive(sp.live)) rec.rough = true; // D29/D31: Balanced from guessed ranges, never graded (review included)
  if (sp.unreached) { rec.unreached = true; rec.estimate = true; } // B-021: placeholder mix: kept in the hand, out of every leak and chance
  if (L.toCall > 0) {
    // who bet what, so a later review can describe the spot
    const ag = [...game.history].reverse().find(h => h.street === game.street && h.type === 'raise' && h.seat !== heroI);
    const who = ag ? game.positions()[ag.seat] : '';
    rec.facingText = `Facing ${who ? who + "'s " : 'a '}${pre ? 'raise' : 'bet'} to ${+((ag ? ag.amount : 0) / BB).toFixed(1)} BB · ${+(L.toCall / BB).toFixed(1)} BB to call into a ${+(game.totalPot / BB).toFixed(1)} BB pot (their bet included)`;
  }
  if (pre) {
    rec.n = sp.n; rec.nodeId = sp.nodeId; rec.cls = sp.cls; rec.sit = preflopSit();
    try {
      const S = strategies[sp.n];
      const d = S && S.strat ? preflopDetail(game, heroI, S.strat, t) : null;
      if (d) { rec.facts = d.facts; if (d.eq != null) rec.eq = d.eq; rec.path = d.path.map(x => ({ id: x.id, ai: x.ai, p: x.p })); }
      if (d && poolRec && sp.tbl && S.pool) rec.why = exploitReason({ n: sp.n, path: d.path, nodeId: d.node.id, tbl: sp.tbl, bal: sp.bal || sp.mix }, S.strat, S.pool.strat).text; // B-061: replay shows it even before the answers load
    } catch (e) { /* explanations are best-effort */ }
  } else {
    rec.eq = sp.eqNum ?? null;
    rec.values = sp.values || null;
  }
  if (!pre && sp.solved && sp.live && !(isClub() && sp.brKey)) {
    // price the decision with the solver's option values, then classify the leak
    H.logDecision(rec);
    pf.detail(game, heroI).then(d => {
      if (d && d.values) {
        rec.values = Array.from(d.values);
        // align values to the coach mix (same action order as the solver)
        // B-255: with real option values (and a measured exploit) the Balanced grade is re-read by EV loss on the one scale
        const bg = G.balancedGrade(rec);
        if (bg.tier !== 'none' && !G.roughRecord(rec) && (bg.word !== rec.grade || bg.cls !== rec.gcls)) {
          rec.grade = bg.word; rec.gcls = bg.cls;
          if (graded && graded.rec === rec) {
            const was = graded.html;
            graded.html = graded.html.replace(/<span class="grade [a-z]">[^<]*<\/span>/, `<span class="grade ${bg.cls}">${bg.label}</span>`);
            const st = $('status'); if (st && st.innerHTML === was) st.innerHTML = graded.html;
          }
        }
        rec.leak = H.leakOf(rec);
        H.addLeak(rec.leak);
      }
    }).catch(() => {});
    return rec;
  }
  rec.leak = H.leakOf(rec);
  H.logDecision(rec);
  return rec;
}

// ClubWPT flop library (js/flop-lib.js, tools/solve9/): an exact line + flop + size match answers the Balanced flop
// decision from the overnight solve; the live solve still runs (its ranges feed the turn), but no longer replaces it.
const libKey = () => `${game.handNo}:${game.history.length}`;
function libAsk(heroI) {
  const key = libKey();
  FL.lookup({ game, heroSeat: heroI, tree: treeFor(8), poolTree: poolTree(8) }).then(a => {
    if (!a || !heroTurn || !cs || game.street !== 'flop' || libKey() !== key) return;
    const L = game.legal();
    const nm = a.actions.map((x, i) => ({
      t: x.type === 'fold' ? 'f' : x.type === 'check' || x.type === 'call' ? 'c' : 'r',
      to: x.amount, freq: a.probs[i],
      label: x.type === 'fold' ? 'Fold' : x.type === 'check' ? 'Check' : x.type === 'call' ? 'Call'
        : x.type === 'allin' || x.amount * BB >= L.maxTo ? 'All-in' : `${x.type === 'bet' ? 'Bet' : 'Raise'} ${num(x.amount * BB)}`,
    }));
    cs.lib = a; cs.solved = true;
    cs.live = { iter: a.iterations, exploit: a.exploit, done: true, depthLimited: true, lib: true, source: 'solver' };
    cs.balProvenance = 'solved'; // B-223 (W1-WIRE): a library answer is an overnight solve
    if (isClub()) { cs.bal = nm.map(m => ({ ...m })); if (cs.brState !== 'ready') { cs.mix = nm; cs.provenance = 'solved'; withRoll(cs); } }
    else { cs.mix = nm; cs.provenance = 'solved'; withRoll(cs); }
    refreshCoach();
  }).catch(() => {});
}

// live postflop solver updates
let lastPickKey = '';
pf.setUpdateHandler((m, cur) => {
  if (!heroTurn || !cs || !cs.live || game.street === 'preflop') return;
  if (cs.lib && game.street === 'flop') return; // the pre-solved flop answer stands
  if (m.error) { cs.live = { error: m.error }; return refreshCoach(); }
  const st = m.strategies && Object.values(m.strategies)[0];
  cs.live = { iter: m.iter, exploit: m.exploit, done: m.done, elapsed: m.elapsedMs, maxMs: { flop: 20000, turn: 30000, river: 8000 }[game.street],
    depthLimited: m.depthLimited, approx: m.approx, source: cur.source, reply: !!m.reply || !!(cs.live && cs.live.reply) }; // B-199: best reply for his hand
  if (m.reply && m.values) cs.values = m.values; // B-255: option values for his hand, so the chip grades by EV
  // only replace the estimate once the solver is clearly past its noisy start
  const ready = m.done || (m.exploit != null ? m.exploit < 15 : m.iter >= 40);
  if (ready && st && st.probs && m.player === cur.heroSide) {
    const L = game.legal();
    const nm = st.actions.map((a, i) => ({
      t: a.type === 'fold' ? 'f' : a.type === 'check' || a.type === 'call' ? 'c' : 'r',
      to: a.amount, freq: st.probs[i],
      label: a.type === 'fold' ? 'Fold' : a.type === 'check' ? 'Check' : a.type === 'call' ? 'Call'
        : a.type === 'allin' || a.amount * BB >= L.maxTo ? 'All-in' : `${a.type === 'bet' ? 'Bet' : 'Raise'} ${num(a.amount * BB)}`,
    }));
    cs.solved = true;
    if (isClub()) { cs.bal = nm.map(m => ({ ...m })); if (cs.brState !== 'ready') { cs.mix = nm; withRoll(cs); } } // Balanced updates beside the table answer; the table pick stays
    else { cs.mix = nm; withRoll(cs); }
  }
  refreshCoach();
});
// the three-way river solve landed (or timed out): swap the estimate for it while he is still deciding
pf.setUpdateHandler3(() => {
  if (!heroTurn || !cs || game.street !== 'river' || settings.coach === 'off') return;
  cs = readSpot();
  refreshCoach();
});
function refreshCoach() {
  // coach not on 'always': a solve landing must change nothing on the table (no timing tell, note 6)
  if (!heroTurn || settings.coach !== 'always') return;
  $('status').innerHTML = coachHTML();
  const key = cs?.pick ? cs.pick.t + ':' + (cs.pick.to || '') : '';
  if (key !== lastPickKey) {
    lastPickKey = key;
    // update in place: never rebuild buttons that might be under the user's finger
    const L = game.legal();
    pickDefault(L);
    const rb = document.querySelector('#actions [data-a="raise"]');
    if (rb) { rb.dataset.to = selTo; rb.innerHTML = `${raiseWord(L, selTo)} ${amt(selTo)}`; }
    if ([...document.querySelectorAll('#quick button')].some(b => +b.dataset.to === selTo)) document.querySelectorAll('#quick button').forEach(b => b.classList.toggle('on', +b.dataset.to === selTo));
    else renderQuick(); // the coach's size is not a chip yet
  }
  highlightPick();
  desk.sync();
}

// ---------- panels: coach, opponent peek, replay, orbit review, leaks, hands ----------
let panelResolve = null;
// Panels stack: opening one from inside another pushes it; Back returns with the
// previous view (and its state) intact; X closes everything.
const panelStack = []; // { title, aside, el, scroll, resolve }
function panelView() { return panelStack.length ? panelStack[panelStack.length - 1].el : $('panelBody'); }
function showTop() {
  const top = panelStack[panelStack.length - 1];
  $('panelTitle').textContent = top.title;
  $('panelAside').innerHTML = top.aside;
  panelStack.forEach(v => { v.el.hidden = v !== top; });
  $('panelBack').hidden = false; // always a way back; at the top level it closes
  $('panelBody').scrollTop = top.scroll || 0;
}
function openPanel(title, html, aside = '', { replace = false } = {}) {
  document.getElementById('coachNote')?.classList.remove('on'); // no toast over a panel
  const open = $('panel').classList.contains('on') && panelStack.length;
  if (!open) { while (panelStack.length) panelStack.pop().resolve(); $('panelBody').innerHTML = ''; }
  if (open && replace) { const top = panelStack.pop(); top.el.remove(); top.resolve(); }
  if (panelStack.length) panelStack[panelStack.length - 1].scroll = $('panelBody').scrollTop;
  const el = document.createElement('div');
  el.className = 'pview';
  el.innerHTML = html;
  $('panelBody').appendChild(el);
  let resolve;
  const done = new Promise(r => { resolve = r; });
  panelStack.push({ title, aside, el, scroll: 0, resolve });
  showTop();
  $('panelBody').scrollTop = 0;
  $('panel').classList.add('on');
  return done;
}
function panelBack() {
  if (typeof CLUBL !== 'undefined' && CLUBL.leave && CLUBL.leave()) return; // HEAL W2-SESSIONS B-137: leaving a set through the back arrow shows its summary and saves it
  const top = panelStack.pop();
  if (top) { top.el.remove(); top.resolve(); }
  if (!panelStack.length) return closePanel();
  showTop();
}
function closePanel() {
  $('panel').classList.remove('on');
  if ($('menu').classList.contains('on')) queueHome(); // whatever he did in there (a session, a test, a drill), Home shows today's numbers
  while (panelStack.length) { const v = panelStack.pop(); v.el.remove(); v.resolve(); }
}
$('panelClose').addEventListener('click', () => { if (typeof CLUBL !== 'undefined' && CLUBL.leave && CLUBL.leave()) return; closePanel(); }); // HEAL W2-SESSIONS B-137
$('panelBack').addEventListener('click', panelBack);

const SUITG = ['♠', '♥', '♦', '♣'];
const cardTxt = (c) => `<span class="ct s-${suitOf(c)}">${rankLabel(rankOf(c))}${SUITG[suitOf(c)]}</span>`;
const cardsTxt = (cs2) => cs2.map(cardTxt).join('');
const pctTxt = (x) => `${Math.round(x * 100)}%`;
const bbTxt = (x) => `${x >= 0 ? '+' : ''}${(+x).toFixed(1)}`;
function mixRows(mix, pickLabel) {
  return `<div class="mixrows">${mix.filter(m => m.freq >= 0.005).sort((a, b) => b.freq - a.freq).map(m =>
    `<div class="mixrow ${pickLabel && m.label === pickLabel ? 'pick' : ''}"><span>${m.label}</span><i><b style="width:${Math.round(m.freq * 100)}%;background:${COLOR[m.t]}"></b></i><em>${Math.round(m.freq * 100)}%</em></div>`).join('')}</div>`;
}
const factList = (facts) => `<ul class="facts">${facts.map(f => `<li>${f}</li>`).join('')}</ul>`;

// The Coach panel for the current decision
async function openCoachPanel() {
  if (!cs || !heroTurn) return;
  markAssisted(); // the panel shows the solver's pick before he acts
  const heroI = game.players.findIndex(p => p.isHero);
  const n = game.players.filter(p => !p.out).length;
  const S = strategies[n];
  const strat = S && S.strat ? S.strat : null;
  let html = '';
  if (game.street === 'preflop') {
    const d = strat ? preflopDetail(game, heroI, strat) : null;
    if (!d) { html = '<p class="dim">No solution for this spot yet.</p>'; }
    else {
      if (cs.unreached) html += `<section><p class="unreached" data-unreached>${UNREACHED_WORDS.replace('this hand', cs.hand)} The flat mix below is a placeholder.</p></section>`; // B-021
      const pr = cs.unreached ? null : preReason(cs, d, S, null); // HEAL W2-DECIDER B-245/B-234: the preflop reason on top
      let more = `<section><h4>Your ${isClub() ? 'hands' : 'range'} here${isClub() ? ' (Balanced)' : ''}</h4>${gridHTML({ mixes: d.mixes, mark: d.cls, reach: d.reach })}</section>`;
      more += `<section><h4>The spot</h4>${factList(d.facts)}</section>`;
      const why = isClub() && cs.tbl ? exploitReasonHTML(exploitReason({ n, path: d.path, nodeId: d.node.id, tbl: cs.tbl, bal: cs.bal || cs.mix }, strat, S.pool && S.pool.strat)) : ''; // B-061
      if (cs.mix) html += isClub() ? `<section><h4>Answers for ${cs.hand}</h4>${why ? answerBlocksHTML(cs, { why: false }) + why : answerBlocksHTML(cs)}</section>` : `<section><h4>Solver mix for ${cs.hand}</h4>${cs.estimateSpot ? ESTIMATE_NOTE : ''}${mixRows(cs.mix, cs.pick?.label)}</section>`;
      html = (pr ? R.headHTML(pr, { acted: false, follow: isClub() }) : '') + html + (pr ? R.moreHTML(more, undefined, PRE_CARDS) : more);
    }
  } else {
    const token = {};
    coachToken = token;
    const build = (solved) => postflopPanelHTML(postflopDetail(game, heroI, strat, solved, isClub()), solved, !solved && cs.live);
    openPanel(`${cs.pos} · ${cs.hand}`, build(null) + oppsHTML());
    const coachView = panelView();
    if (cs.live) {
      const solved = await pf.detail(game, heroI).catch(() => null);
      if (coachToken === token && $('panel').classList.contains('on') && solved) keepFolds(coachView, () => { coachView.innerHTML = build(solved) + oppsHTML(); });
      else if (coachToken === token) { const w = coachView.querySelector('.solver-wait'); if (w) w.remove(); }
    }
    return;
  }
  html += oppsHTML();
  openPanel(`${cs.pos} · ${cs.hand}`, html);
}

let coachToken = null;
// HEAL W2-WIRE: the Concepts cards the Why's details lean on (W2-CURRICULUM card ids), linked at the bottom of More
const PRE_CARDS = ['combos'], POST_CARDS = ['rangeadv', 'shape', 'combos'];
// Desktop coach pane: the same content as the Why? panel, returned as HTML (no panel, no assist flag: the pane only shows it when the coach is 'always', or after he acted).
function deskCoachDetail() {
  if (!cs || cs.loading || cs.off || !cs.mix) return null;
  const heroI = game.players.findIndex(p => p.isHero);
  const n = game.players.filter(p => !p.out).length;
  const S = strategies[n];
  const strat = S && S.strat ? S.strat : null;
  const spotCs = cs, pick = cs.pick?.label;
  const mixHtml = isClub() ? `<section><h4>Answers for ${spotCs.hand}</h4>${answerBlocksHTML(spotCs)}</section>`
    : `<section><h4>Solver mix for ${spotCs.hand}</h4>${spotCs.estimateSpot ? ESTIMATE_NOTE : ''}${mixRows(spotCs.mix, pick)}</section>`;
  try {
    if (game.street === 'preflop') {
      const d = strat ? preflopDetail(game, heroI, strat) : null;
      if (!d) return { html: mixHtml };
      const why = isClub() && spotCs.tbl ? exploitReasonHTML(exploitReason({ n, path: d.path, nodeId: d.node.id, tbl: spotCs.tbl, bal: spotCs.bal || spotCs.mix }, strat, S.pool && S.pool.strat)) : ''; // B-061
      const mh = why ? `<section><h4>Answers for ${spotCs.hand}</h4>${answerBlocksHTML(spotCs, { why: false })}${why}</section>` : mixHtml;
      const gh = gradedHere(); // HEAL W2-DECIDER B-234/B-245: verdict + reason on top once he acted, the grid and facts under More
      const pr = spotCs.unreached ? null : gh && gh.rs ? gh.rs : preReason(spotCs, d, S, null);
      const more = `<section><h4>The spot</h4>${factList(d.facts)}</section><section><h4>Your ${isClub() ? 'hands' : 'range'} here</h4>${gridHTML({ mixes: d.mixes, mark: d.cls, reach: d.reach })}</section>`;
      return { html: (pr ? R.headHTML(pr, { g: gh && gh.rs ? { label: gh.chip || '', cls: gh.cls || 'n' } : null, acted: !!gh, follow: isClub() }) : '') + mh + (pr ? R.moreHTML(more, undefined, PRE_CARDS) : more) };
    }
    const build = (solved) => postflopPanelHTML(postflopDetail(game, heroI, strat, solved, isClub()), solved, !solved && spotCs.live);
    const html = build(null);
    const refine = spotCs.live ? pf.detail(game, heroI).then(sv => sv ? build(sv) : null).catch(() => null) : null;
    return { html, refine };
  } catch (e) { return { html: mixHtml }; }
}
function oppsHTML() {
  const opps = game.players.map((p, i) => ({ p, i })).filter(({ p }) => !p.isHero && !p.folded && !p.out);
  return opps.length ? `<section><h4>Opponents</h4><div class="peeks">${opps.map(({ p, i }) => `<button data-peek="${i}">${game.positions()[i]}</button>`).join('')}</div></section>` : '';
}

// HEAL W2-DECIDER B-234: the Why sheet's top, from the Decider: verdict + BB -> reason line -> next-time line -> which answer to follow.
// A withheld answer says what to do instead (B-205). Refilled by onBrUpdate when the table answer lands.
function whyHeadHTML() {
  if (!isClub() || !cs || !cs.brKey) return '';
  const gh = gradedHere();
  const r = brReason(cs, gh && gh.brG);
  cs.headReason = !!r;
  // READING-GAUGE A: his cards and the board on the card
  const toS = (c) => `${rankLabel(rankOf(c)) === '10' ? 'T' : rankLabel(rankOf(c))}${'shdc'[suitOf(c)]}`;
  const hero = game && game.players ? game.players.find(p => p.isHero) : null;
  const cards = hero && hero.cards ? { hand: hero.cards.map(toS), board: (game.board || []).map(toS) } : null;
  if (r) return R.headHTML(r, { g: gh && gh.brG ? { label: gh.chip, cls: gh.cls } : null, acted: !!gh, cards });
  if (cs.brState === 'estimate' && cs.brWithheld) {
    const w = R.withheldNote({ toCall: cs.toCallBB || 0, price: cs.brPrice, nPlayers: cs.way || 2 });
    return `<section class="why-head" data-why-head><p class="why-reason" data-withheld-head>${w.text}</p><p class="dim small" data-follow>${R.FOLLOW}</p></section>`;
  }
  return '';
}
function postflopPanelHTML(d, solved, waiting) {
  let html = '';
  const brAns = isClub() && cs && cs.brKey && cs.mix;
  const head = brAns ? whyHeadHTML() : '';
  const one = head && cs.headReason; // B-201: the head carries the one win number, so the facts drop theirs
  const facts = one ? d.facts.filter(f => !/^(Price:|How often you win|Across all)/.test(f)) : d.facts;
  {
    if (brAns) html += `<section><h4>Answers</h4>${brPanelHost()}</section>`; // ClubWPT: the table answer first
    html += `<section><h4>${brAns ? 'The spot' : 'Why'}</h4>${factList(facts)}</section>`;
    if (d.rankInRange != null) {
      html += `<section><h4>Where your hand sits</h4><div class="sitbar"><i style="left:${Math.round(d.rankInRange * 100)}%"></i></div><div class="sitlabels"><span>${isClub() ? 'weakest hands you play this way' : 'bottom of your range'}</span><span>top</span></div>`;
      if (d.tiers && solved) {
        const acts = solved.actions;
        html += `<div class="tiers">${d.tiers.map((t, k) => `<div class="tier"><span>${['Top fifth', '2nd', '3rd', '4th', 'Bottom'][k]}</span><i>${t.mix.map((f, a) => {
          const ty = acts[a].type; const col = ty === 'fold' ? '#3a3a40' : (ty === 'check' || ty === 'call') ? COLOR.c : COLOR.r;
          return `<b style="flex:${f};background:${col}" title="${ty}"></b>`; }).join('')}</i></div>`).join('')}</div><p class="dim small">${isClub() ? 'What Balanced play does with each fifth of your hands' : 'What the solver does with each fifth of your range'}, strongest first: violet bets or raises, blue checks or calls, grey folds.</p>`;
      }
      html += '</section>';
    }
    if (d.read && d.read.equity != null && !brAns) { // B-201: ClubWPT shows one strength number (the head's win %), so no second bar
      html += `<section><h4>Board read</h4><div class="tags">${d.tags.map(x => `<span>${x}</span>`).join('')}</div>
        <div class="vs"><span>You ${pctTxt(d.read.equity)}</span><i><b style="width:${Math.round(d.read.equity * 100)}%"></b></i><span>${d.read.them} ${pctTxt(1 - d.read.equity)}</span></div>
        <p class="dim small">Strongest 10% of hands on this board: ${pctTxt(d.read.nutsYou)} of your hands vs ${pctTxt(d.read.nutsThem)} of theirs.</p></section>`;
    }
    if (solved && solved.values && !brAns) {
      const best = Math.max(...solved.values);
      html += `<section><h4>What each option is worth</h4><div class="evs">${solved.actions.map((a, i) => {
        const lbl = a.type === 'fold' ? 'Fold' : a.type === 'check' ? 'Check' : a.type === 'call' ? 'Call' : a.type === 'allin' ? 'All-in' : `${a.type === 'bet' ? 'Bet' : 'Raise'} ${a.amount.toFixed(1)}`;
        return `<div class="${solved.values[i] === best ? 'best' : ''}"><span>${lbl}</span><b>${bbTxt(solved.values[i])} BB</b></div>`; }).join('')}</div><p class="dim small">Expected value of each option with your exact hand, from the live solve.</p></section>`;
    }
    if (cs.mix && !brAns) html += `<section><h4>Coach mix</h4>${isClub() ? answerBlocksHTML(cs) : mixRows(cs.mix, cs.pick?.label)}${cs.three ? `<p class="dim small">Three-player solve, ${cs.three.iters} passes over narrowed ranges. No guarantee: with three players no mix is provably unexploitable, so read this as the best available advice, not a proof.</p>` : ''}</section>`;
    if (waiting) html += `<p class="dim small solver-wait">${isClub() ? 'Reading Balanced play for your hand…' : 'Reading the solver for option values and your range…'}</p>`;
  }
  if (!brAns) return html;
  return `<div data-why-slot>${head}</div>` + R.moreHTML(html, head ? undefined : 9, POST_CARDS); // nothing on top yet: the details stay open
}

async function openVillain(seat) {
  markAssisted(); // opponent ranges come from the solver
  const heroI = game.players.findIndex(p => p.isHero);
  const n = game.players.filter(p => !p.out).length;
  const S = strategies[n];
  const v = villainView(game, seat, heroI, S && S.strat ? S.strat : null);
  const p = game.players[seat];
  const html = `<section>${gridHTML({ weights: v.weights })}</section>
    <section>${factList([
      `${game.positions()[seat]} plays about ${pctTxt(v.width)} of all starting hands to get here.`,
      v.eq != null ? `Your hand wins ${pctTxt(v.eq)} against ${isClub() ? 'the hands they play like this' : 'this range'}${game.board.length < 5 ? ' (with cards to come)' : ''}.` : '',
      game.board.length ? `After the flop ${isClub() ? 'the hands they could have' : 'the range'} get narrowed by their bets and calls: strong hands stay, weak ones fade.` : (isClub() ? 'The hands they could have before the flop, following what they actually did.' : 'Preflop range from the solver, following what they actually did.'),
    ].filter(Boolean))}</section>`;
  openPanel(`${game.positions()[seat]} ${isClub() ? 'hands' : 'range'}`, html);
}

$('panelBody').addEventListener('click', (e) => {
  if (e.target.closest('[data-dismiss]')) { closePanel(); return; }
  const pk = e.target.closest('[data-peek]');
  if (pk) return openVillain(+pk.dataset.peek);
});
// Player profiles (Levi, 2026-12-06; lifetime 2026-12-15): stacks are off the table; tap a seat for its stack and the
// ClubWPT-style lifetime VPIP/PFR (bots.js lifeStats). Seeing the numbers is table information, not coaching; the range peek is.
function openProfile(i) {
  const p = game.players[i], life = p.life || (p.life = lifeStats(p.persona)), pos = game.positions()[i] || 'Seat';
  const pc = (k) => (life ? life[k] + '%' : '–');
  const html = `<section class="prof">
      <div class="prof-stack"><span class="prof-k">Stack</span><b>${amt(p.stack)}</b></div>
      <div class="prof-grid">
        <div><span class="prof-k">VPIP</span><b>${pc('vpip')}</b><small>puts money in before the flop</small></div>
        <div><span class="prof-k">PFR</span><b>${pc('pfr')}</b><small>raises before the flop</small></div>
      </div>
    </section>
    ${p.regular && p.seen > 1 ? `<p class="dim">Played with you before: ${p.seen - 1} other day${p.seen > 2 ? 's' : ''}.</p>` : ''}
    ${!p.folded && !game.handOver ? `<section><button class="btn wide" data-peek="${i}">Their likely hands (coach)</button></section>` : ''}`;
  openPanel(`${pos} profile`, html);
}
$('seats').addEventListener('click', (e) => {
  if (game.handOver) return;
  const seat = e.target.closest('.seat');
  if (!seat) return;
  openProfile(+seat.id.slice(5));
});

// Replay of one logged hand
// B-021: a stored preflop mix that is flat where his hand never gets (the solve's placeholder) is not an answer. New records
// carry rec.unreached; old ones are recognised from the mix plus his own reach on the stored path.
function stepUnreached(d, grid) {
  if (d.unreached) return true;
  if (d.street !== 'preflop' || !d.mix) return false;
  return isUnreached(d.mix, { reach: grid && grid.reach && d.cls != null ? grid.reach[d.cls] : null });
}
// B-047: every replay chip says which answer it was graded against. With a table answer and a Balanced grade that differs,
// two chips ("Mistake · vs this table", "Best · Balanced"); the two grades never merge into one unlabelled chip.
function gradeChipsHTML(d) {
  // HEAL W1-GRADE: words re-read from the record on the one scale (grade.js recordGrade), so old records never show the old words
  // ("Close", "Good", "Rare", "Wrong size") and every Mistake row carries its BB (B-118). Stored words are a fallback only.
  const chip = (g, c, lab) => `<span class="gchip"><span class="grade ${c || 'n'}">${g}</span>${lab ? `<small class="glab">${lab}</small>` : ''}</span>`;
  const rg = G.recordGrade(d);
  const tbl = d.br ? rg.table : null, bal = rg.balanced;
  const fromWord = G.wordFromStored;
  const balChip = (lab) => bal ? chip(bal.label, bal.cls, lab) : chip(...fromWord(d.grade, d.gcls), lab);
  if (d.mode !== 'clubwpt') return balChip(''); // 6-max: one answer (the solver), nothing to tell apart
  if (d.br) return tbl ? chip(tbl.label, tbl.cls, 'vs this table') : chip(...fromWord(d.grade, d.gcls), 'vs this table');
  if (G.roughRecord(d) && bal) return balChip('not counted');
  if (d.side) return chip(R.sideLabel(d.side), sideCls(d.side), 'not in your record');
  if (d.pool) {
    const pw = fromWord(d.pool.grade, d.pool.gcls || d.gcls);
    const same = bal && pw[0] === bal.word;
    return chip(pw[0], pw[1], same ? 'vs this table · Balanced agrees' : 'vs this table') + (same ? '' : balChip('Balanced'));
  }
  if (d.gcls === 'n' || d.grade === 'Estimate') return chip(G.WORDS.none, 'n', 'no table answer');
  return balChip('Balanced');
}
// B-023: with a table answer, both labelled blocks; without one, ONE Balanced block and one note (the old fallback repeated
// the same bar twice plus "nothing to compare" on every step).
function replayAnswersHTML(d) {
  if (d.tmix) { // B-061: the reason is built from the model's per-seat numbers on this line, not a canned sentence
    const S = strategies[d.n];
    const why = exploitReason({ n: d.n, path: d.path, nodeId: d.nodeId, tbl: d.tmix, bal: d.mix }, S && S.strat, S && S.pool && S.pool.strat);
    if (!(S && S.strat && S.pool) && d.why) why.text = d.why; // answers not loaded yet: the reason stored when he played
    return answerBlocksHTML({ mix: d.tmix, tbl: d.tmix, bal: d.mix, pick: d.pool ? { label: d.pool.pick } : null, estimateSpot: !!d.estimate, estimate: d.quality === 'estimate' }, { why: false }) + exploitReasonHTML(why);
  }
  const top = [...d.mix].sort((a, b) => b.freq - a.freq)[0];
  const est = d.estimate || d.quality === 'estimate' ? ' <em data-estimate>estimate</em>' : '';
  const how = d.quality === 'estimate' || d.estimate ? 'an estimate of Balanced' : d.quality === 'approx' ? 'an approximate Balanced answer' : 'Balanced';
  return `<div data-answer="balanced" class="ans-block" data-fallback><h5 class="ans-lab">Balanced${est}</h5>${mixRows(d.mix, top ? top.label : d.pick)}</div>`
    + `<p class="why-diff" data-why-diff data-dir="same" data-no-table>No table answer here, so this step is graded against ${how}.</p>`;
}
// HEAL W2-DECIDER B-244: every replay step says what to do next time (verdict -> reason -> next-time), from the record
function stepReasonHTML(d, h) {
  const rs = d.br ? R.recordReason(d, h.cards) : d.rs; // READING: rebuilt from the kept options so the step gets the full card
  if (!rs || !rs.line) return '';
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // READING: a step with a table answer gets the same spot card as the Why sheet (verdict bar, you vs best, rows, rule)
  if (rs.decider && d.br) {
    const tg = G.recordGrade(d).table;
    const g = tg ? { label: tg.label, cls: tg.cls, note: tg.note } : { label: G.wordFromStored(d.grade, d.gcls)[0], cls: G.wordFromStored(d.grade, d.gcls)[1] };
    return `<div class="replay-why rv-card" data-step-reason>${R.headHTML(rs, { g, follow: false })}</div>`;
  }
  return `<div class="why-head replay-why" data-step-reason>${rs.verdict ? `<p class="why-verdict small" data-verdict>${esc(rs.verdict)}</p>` : ''}<p class="why-reason small" data-step-line>${esc(rs.line)}</p>${R.ruleMiniHTML(rs.next)}</div>`;
}
// choices of his this orbit with no grade: said out loud, never folded into "no mistakes"
function orbitGaps(hs) {
  const st = hs.flatMap(h => AH.recapSteps(h, (d) => latePending.has(d))), miss = st.filter(s => s.state === 'none' && s.side && s.side.verdict === 'miss'), n = st.filter(s => s.state !== 'graded').length;
  return `${miss.length ? ` By the price: ${miss.slice(0, 2).map(s => `${s.street} ${s.act}. ${R.sideLine(s.side)}`).join(' ')}` : ''}${n ? ` ${n} choice${n > 1 ? 's' : ''} had no trusted answer.` : ''}`;
}
function handRecapHTML(h) { // B-257: which choices cost this hand
  const rc = R.handRecap(AH.recapSteps(h, (d) => latePending.has(d)), h.net / h.bb); // the same rule as the live end-of-hand line
  return rc.long ? `<p class="small recap-line" data-recap>${rc.long}</p>` : '';
}
const unreachedHTML = (d) => `<p class="unreached" data-unreached>${d.hand ? UNREACHED_WORDS.replace('this hand', d.hand) : UNREACHED_WORDS}</p>`;
/* playtest 2026-12-18: every step shows its verdict and the BB it lost at a glance, so he can weigh which to review */
function stepVerdictHTML(d) {
  const g = AH.gradeOf(d).table;
  return g && g.word ? `<span class="grade ${g.cls || 'n'}">${esc(g.word)}</span>` : '';
}
function stepCostHTML(d) {
  const g = AH.gradeOf(d), x = g.table || g.balanced;
  if (!x || x.bb == null || (d.br && d.br.dep)) return ''; // "Depends on the table" has no firm price
  /* playtest note 5: red BB is for his mistakes only; a right move gets only green */
  if (AH.isMistake(d) && x.bb > 0.05) return `<b class="rstep-cost loss" data-step-cost="${x.bb}">−${x.bb.toFixed(1)} BB</b>`;
  return x.bb > 0.05 ? `<b class="rstep-cost fine" data-step-cost="${x.bb}">−${x.bb.toFixed(1)} BB</b>` : '<b class="rstep-cost ok" data-step-cost="0">✓ Right</b>';
}
function replayHTML(h) {
  const steps = h.decisions.map((d, k) => {
    const grid = d.street === 'preflop' ? storedPreflopGrid(strategies, d) : null;
    const balGone = stepUnreached(d, grid);
    if (balGone && d.tmix && !isUnreached(d.tmix)) { // B-021: Balanced never gets here, the table answer does: grade vs the table only
      const top = d.pool && d.pool.pick ? d.pool.pick : [...d.tmix].sort((a, b) => b.freq - a.freq)[0].label;
      return `<div class="rstep" data-k="${k}">
      <div class="rstep-head"><span class="gchip"><span class="grade ${d.pool ? G.wordFromStored(d.pool.grade, d.pool.gcls)[1] : 'n'}">${d.pool ? G.wordFromStored(d.pool.grade, d.pool.gcls)[0] : 'Not graded'}</span><small class="glab">vs this table</small></span><span class="gchip"><span class="grade n">Not graded</span><small class="glab">Balanced</small></span><b>${d.street[0].toUpperCase() + d.street.slice(1)}</b>
        ${d.assisted ? '<span class="tagA">Assisted</span>' : ''}<span class="you rline">${replayLine(d)}</span></div>
      <div class="rstep-body"><div data-answer="table" class="ans-block"><h5 class="ans-lab">vs this table</h5>${mixRows(d.tmix, top)}</div>${unreachedHTML(d)}${d.facts && d.facts[0] ? factList([d.facts[0]]) : ''}${grid ? gridHTML({ mixes: grid.mixes, mark: d.cls, reach: grid.reach }) : ''}</div></div>`;
    }
    if (balGone) {
      return `<div class="rstep" data-k="${k}">
      <div class="rstep-head"><span class="grade n">Not graded</span><b>${d.street[0].toUpperCase() + d.street.slice(1)}</b>
        ${d.assisted ? '<span class="tagA">Assisted</span>' : ''}<span class="you rline">${replayLine(d)}</span></div>
      <div class="rstep-body">${unreachedHTML(d)}${d.facts && d.facts[0] ? factList([d.facts[0]]) : ''}${grid ? gridHTML({ mixes: grid.mixes, mark: d.cls, reach: grid.reach }) : ''}</div></div>`;
    }
    return `<div class="rstep" data-k="${k}">
      <div class="rstep-head">${d.br && d.mode === 'clubwpt' ? stepVerdictHTML(d) + '<small class="glab" data-no-gl>vs this table</small>' : gradeChipsHTML(d)}<b>${d.street[0].toUpperCase() + d.street.slice(1)}</b>${stepCostHTML(d)}
        ${d.assisted ? '<span class="tagA">Assisted</span>' : ''}<span class="you rline">${replayLine(d)}</span>
        ${d.board && d.board.length ? `<span class="rboard">${cardsTxt(d.board)}</span>` : ''}</div>
        ${AH.likelyHTML(d)}
      <div class="rstep-body">${stepReasonHTML(d, h)}${d.br ? sizeLessonHTML(d, cardsTxt) : ''}${d.br ? '' : d.mode === 'clubwpt' ? replayAnswersHTML(d) : mixRows(d.mix, d.pick)}
        ${priceApplies(d) && !d.br ? `<p class="dim small">${d.eq != null ? `You win about ${pctTxt(d.eq)}, you need ${pctTxt(d.need)}` : `You need to win ${pctTxt(d.need)} to call`}</p>` : ''}
        ${AH.costLineHTML(d)}
        ${d.facts ? factList(factsFor(d)) : ''}
        ${grid ? gridHTML({ mixes: grid.mixes, mark: d.cls, reach: grid.reach }) : ''}
        ${d.quality !== 'exact' && d.quality !== 'solved' && !d.br && !(d.mode === 'clubwpt' && !d.tmix) ? `<p class="dim small">Graded against an ${d.quality === 'estimate' ? 'estimate' : 'approximate solution'}.</p>` : ''}
      </div></div>`;
  }).join('') || '<p class="dim">No decisions logged for this hand.</p>';
  const shown = (h.shown || []).map(x => `<span>${x.pos || 'Opponent'} ${cardsTxt(x.cards)}</span>`).join(' · ');
  const head = `<div class="rp-head"><span class="rp-cards">${cardsTxt(h.cards)}</span><span>${h.pos}</span><span class="rp-net ${h.net >= 0 ? 'up' : AH.handMistake(h) ? 'down' : 'cards'}"${h.net < 0 && AH.allCards(h) ? ' title="The cards, not a mistake"' : ''}>${bbTxt(h.net / h.bb)} BB</span></div>
    ${h.board && h.board.length ? `<div class="rp-board">${cardsTxt(h.board)}</div>` : ''}${shown ? `<p class="dim small">Shown: ${shown}</p>` : ''}${handRecapHTML(h)}`;
  return head + `<div class="rsteps">${steps}</div>`;
}
function openReplay(h) {
  const done = openPanel(`Hand ${h.no}`, replayHTML(h));
  // B-061: a table answer's reason needs the 8-seat answers; older records stored none, so load them and redraw this view once
  const n = (h.decisions.find(d => d.tmix && !d.why && d.n) || {}).n;
  if (n && !(strategies[n] && strategies[n].strat && strategies[n].pool)) {
    const view = panelView();
    if (!strategies[n]) loadStrategy(n);
    (async () => {
      for (let i = 0; i < 240 && !(strategies[n] && strategies[n].strat && strategies[n].pool); i++) { if (strategies[n] === 'missing') return; await new Promise(r => setTimeout(r, 250)); }
      if (!(strategies[n] && strategies[n].pool) || !view.isConnected) return;
      const open = [...view.querySelectorAll('.rstep')].findIndex(x => x.classList.contains('open'));
      view.innerHTML = replayHTML(h);
      if (open >= 0) { const st = view.querySelectorAll('.rstep')[open]; if (st) st.classList.add('open'); }
    })();
  }
  return done;
}
$('panelBody').addEventListener('click', (e) => {
  const st = e.target.closest('.rstep-head');
  if (st) { // B-023: one step open at a time, so a hand stays one screen on a phone
    const step = st.parentElement, opening = !step.classList.contains('open');
    if (opening) step.parentElement.querySelectorAll('.rstep.open').forEach(x => { if (x !== step) x.classList.remove('open'); });
    step.classList.toggle('open', opening);
  }
  const hr = e.target.closest('[data-hand]');
  if (hr) { const h = H.findHand(hr.dataset.hand); if (h) openReplay(h); }
});

// B-033: a short text tag replaces the colour-only dot (mistake / likely mistake / close / not graded); B-046: a priced mistake shows
// its cost with its kind (vs this table or Balanced, never summed); B-019: the likely-mistake flag gets its own words, no BB claimed.
// Reads the one grade rule in js/all-hands.js (AH.handDot / isMistake / costOf); placeholder spots never colour the hand (B-021).
function handTag(h) {
  const ds = (h.decisions || []).filter(d => !stepUnreached(d, null));
  const dot = AH.handDot({ decisions: ds });
  if (dot === 'r') {
    const graded = ds.filter(d => { const g = AH.gradeOf(d); return g.balanced?.mistake || g.table?.mistake; });
    if (!graded.length) return '<span class="htag l" data-tag="likely" title="Not graded, but Balanced folds 90% or more and your equity was far under the price. No BB price.">likely mistake</span>';
    const worst = graded.map(AH.costOf).filter(c => c.bb != null && c.bb >= G.ZERO_BB).sort((a, b) => b.bb - a.bb)[0]; // B-167: never "−0.0 BB"
    const cost = worst ? `−${worst.bb.toFixed(1)} BB ${worst.kind === 'table' ? 'vs this table' : 'Balanced'}` : 'no BB price';
    return `<span class="htag r" data-tag="mistake">mistake</span><span class="htag r htag-cost" data-cost="${worst ? worst.bb : ''}">${cost}</span>`;
  }
  if (dot === 'y') { // the stored grade word of the amber decision ('rare' on 6-max, 'close' on the table tier), never one word for both
    const g = ds.map(AH.gradeOf).find(x => x.table?.cls === 'y' || x.balanced?.cls === 'y');
    const w = String((g && (g.table?.cls === 'y' ? g.table.word : g.balanced.word)) || 'close').split(/[,(]/)[0].trim().toLowerCase();
    return `<span class="htag y" data-tag="amber">${{ size: 'size off', rare: 'rare play' }[w] || w}</span>`;
  }
  if (dot === 'n') return '<span class="htag n" data-tag="ungraded" title="Only estimates in this hand: nothing was graded.">not graded</span>';
  return '';
}
function handRows(hands) {
  return hands.map(h => {
    const sub = `Pot ${(+H.potOf(h)).toFixed(1).replace(/\.0$/, '')} BB · ${h.street || (h.board && h.board.length >= 5 ? 'river' : h.board && h.board.length === 4 ? 'turn' : h.board && h.board.length === 3 ? 'flop' : 'preflop')}${h.mode === 'clubwpt' ? '' : ' · 6-max'}`;
    const tg = handTag(h);
    return `<button class="hrow" data-hand="${H.handKey(h)}"><span class="hcol"><span class="rp-cards">${cardsTxt(h.cards)}</span><span class="hsub">${sub}</span>${tg ? `<span class="htags">${tg}</span>` : ''}</span><span class="hpos">${h.pos}</span>
      ${h.decisions.some(d => d.assisted) ? '<span class="tagA">Assisted</span>' : ''}<span class="rp-net ${h.net >= 0 ? 'up' : AH.handMistake(h) ? 'down' : 'cards'}">${bbTxt(h.net / h.bb)}</span></button>`;
  }).join('');
}

// Orbit review: the orbit's hands (strongest first), then one pivotal spot with two calibration questions and the verdict
// Pick the orbit's most instructive call decision: big pot and a close price-vs-equity gap.
const spotScore = (d) => (d.pot || 1) * (0.3 + (d.eq != null ? 1 - Math.min(1, Math.abs(d.eq - d.need) / 0.25) : 0.4));
// HEAL W2-DECIDER B-161: the orbit's worst priced decision (the biggest BB loss on the one scale, his own choices only)
function worstOfOrbit(hands) {
  const items = [];
  for (const h of hands) h.decisions.forEach((d, i) => { if (!d.assisted && !d.auto) items.push({ h, d, i }); });
  return R.worstStep(items, (d) => (d.br && d.br.tier !== 'best' ? d.br.lossBB : null));
}
function pivotalSpot(hands) {
  const w = worstOfOrbit(hands); // B-161: calibration runs on the spot where the BB went, when it has a price to ask about
  if (w && w.d.need != null) return { h: w.h, d: w.d, i: w.i, score: 1e9, reason: `Your costliest decision this orbit (about ${G.r1(w.loss)} BB on average)` };
  let best = null;
  for (const h of hands) h.decisions.forEach((d, i) => {
    if (d.need == null) return;
    const score = spotScore(d), close = d.eq != null ? 1 - Math.min(1, Math.abs(d.eq - d.need) / 0.25) : 0.4;
    if (!best || score > best.score) best = { h, d, i, score, close };
  });
  if (!best) return null;
  best.reason = best.d.eq != null && Math.abs(best.d.eq - best.d.need) < 0.08 ? 'Your closest call this orbit' : 'Your biggest call decision this orbit';
  return best;
}

// opts (B-026): { key, label, club } for a ClubWPT orbit (block of 8 hands, review key 'c<n>'); default = the 6-max orbit
async function openOrbitReview(hands, opts = {}) {
  const orbit = opts.key ?? hands[0].orbit, oLabel = opts.label || `Orbit ${orbit}`, club = !!opts.club;
  const net = hands.reduce((s, h) => s + h.net / h.bb, 0);
  const ranked = hands.slice().sort((a, b) => H.strengthOf(b.cards) - H.strengthOf(a.cards));
  const reviews = (H.history.reviews ||= {});
  let rv = reviews[orbit];
  if (!rv) {
    const sp = STAGE.calibOn(settings.calibration) ? pivotalSpot(hands) : null; // B-248: calibration follows the stage ('auto')
    rv = reviews[orbit] = { hand: sp ? sp.h.no : null, i: sp ? sp.i : null, reason: sp ? sp.reason : '', answers: {} };
    H.save();
  }
  const h0 = rv.hand != null ? hands.find(h => h.no === rv.hand) : null;
  const d0 = h0 ? h0.decisions[rv.i] : null;
  // spots of this orbit: the pivotal one first, then the other call decisions by the same score ("Next spot" walks them)
  const spots = [];
  if (d0) {
    spots.push({ h: h0, d: d0, i: rv.i, reason: rv.reason, answers: rv.answers });
    const rest = [];
    for (const h of hands) h.decisions.forEach((d, i) => { if (d.need != null && !(h === h0 && i === rv.i)) rest.push({ h, d, i, score: spotScore(d) }); });
    rest.sort((x, y) => y.score - x.score);
    for (const sp of rest.slice(0, 5)) { const key = `${sp.h.no}:${sp.i}`; spots.push({ ...sp, reason: 'Another call decision from this orbit', answers: ((rv.more ||= {})[key] ||= {}) }); }
    // a short orbit (as few as one hand) tops up with real call decisions from your recent hands that no review has asked about yet
    if (spots.length < 4) {
      const asked = new Set(Object.entries(reviews).filter(([k]) => String(k)[0] === 'c' ? club : !club).flatMap(([, r]) => [r.hand != null ? `${r.hand}:${r.i}` : '', ...Object.keys(r.more || {})]));
      const older = [], inOrbit = new Set(hands);
      for (const h of (club ? H.clubHands() : H.history.hands).slice(-40)) if (!inOrbit.has(h)) h.decisions.forEach((d, i) => { if (d.need != null && !asked.has(`${h.no}:${i}`)) older.push({ h, d, i, score: spotScore(d) }); });
      older.sort((x, y) => y.score - x.score);
      for (const sp of older.slice(0, 4 - spots.length)) spots.push({ ...sp, reason: `Another call decision, from orbit ${club ? Math.ceil(sp.h.no / 8) : sp.h.orbit}`, answers: ((rv.more ||= {})[`${sp.h.no}:${sp.i}`] ||= {}) });
    }
  }
  let cur = 0;
  const qsFor = (sp) => {
    const d = sp.d, n = spotNums(d), out = [];
    const numsTxt = `Pot ${n.pot} BB, call ${n.call} BB.`;
    out.push({ kind: 'need', truth: d.need, ask: `${numsTxt} How often did you need to win to make calling break even?` });
    if (d.eq != null) out.push({ kind: 'eq', truth: d.eq, ask: `${numsTxt} How often does your hand win against the hands they play like this${d.street === 'preflop' ? ' (all-in equity, before position effects)' : ''}?` });
    return out;
  };
  const c0 = () => H.history.calib;
  const calibLine = () => { const c = c0(); return c.n ? `Your low-high guesses have caught the truth ${c.hits} of ${c.n} times (${Math.round(100 * c.hits / c.n)}%), on average ${Math.round(c.width / c.n)} points wide. Aim for 9 in 10 with guesses as narrow as you can.`
    : 'For each question, set a low and a high number you are 90% sure the truth falls between. Over time, aim to be right 9 in 10 times with guesses as narrow as you can.'; }; // B-217: "range" only for hands
  const chosen = (d) => d.chosen === 'f' ? 'fold' : d.chosen === 'r' ? 'raise' : d.facing ? 'call' : 'check';
  const resultText = (a) => `${a.hit ? '<b class="up">Inside your guess.</b>' : '<b class="down">Outside your guess.</b>'} The answer was ${a.truth}%.`;
  function verdictHTML(sp) {
    const qs = qsFor(sp), n = sp.answers.need, e = sp.answers.eq, d = sp.d;
    if (!n || (qs.length > 1 && !e)) return '';
    const kind = AH.gradeOf(d).table ? ' (vs this table)' : d.gcls === 'n' ? '' : ' (Balanced)'; // B-026: the grade says its kind
    const grade = `The coach graded your ${chosen(d)} <span class="grade ${d.gcls}">${d.grade}</span>${kind}.`;
    if (!e) return `<p class="verdict">${grade}</p>`;
    // B-026: on a ClubWPT record the pick the verdict quotes is the Balanced mix (rec.mix), so it is named Balanced, never "the
    // coach" beside a grade that may be vs this table
    const v = renderVerdict(d, n.truth, e.truth, grade);
    return d.mode === 'clubwpt' ? v.replace(/\band the coach (\w+)/, 'and Balanced $1') : v;
  }
  function calInner() {
    const sp = spots[cur], d = sp.d, qs = qsFor(sp);
    const spotHTML = `<div class="spot">
      <p class="small up-dim">${sp.reason}${spots.length > 1 ? ` · spot ${cur + 1} of ${spots.length}` : ''}</p>
      <p class="spot-line"><b>${d.street[0].toUpperCase() + d.street.slice(1)}</b> · ${sp.h.pos} · ${cardsTxt(sp.h.cards)}${d.board && d.board.length ? ' · board ' + cardsTxt(d.board) : ''}</p>
      <p class="small dim">${d.facingText || ''}</p></div>`;
    // one question at a time: the equity question appears once the price question is answered
    const firstOpen = qs.findIndex(q => !sp.answers[q.kind]);
    const qHTML = qs.map((q, k) => ({ q, k })).filter(({ k }) => firstOpen < 0 || k <= firstOpen).map(({ q, k }) => {
      const a = sp.answers[q.kind];
      const lo = a ? a.lo : 20, hi = a ? a.hi : 45;
      // an answered question is no longer an open prompt: it carries no data-judgment, only its result and explanation
      return `<div class="calq${a ? ' answered' : ''}" data-k="${k}"${a ? '' : ' data-judgment="calibration"'}><p>${q.ask}</p>${coachBlocks(q, d, isExpert(H.history.calib))}
      <div class="dual"><div class="dual-track"><i class="dual-fill"></i><i class="dual-truth${a ? ' on' : ''}" style="left:${a ? a.truth : 0}%"></i></div>
        <input type="range" min="0" max="100" value="${lo}" class="lo"${a ? ' disabled' : ''}><input type="range" min="0" max="100" value="${hi}" class="hi"${a ? ' disabled' : ''}></div>
      <div class="calrow"><span class="calval">${lo}% – ${hi}%</span><button class="btn small-btn reveal"${a ? ' disabled' : ''}>Reveal</button></div>
      <p class="calres small">${a ? resultText(a) : ''}</p><p class="small" data-coach="explain">${a ? explainText(q, d, a) : ''}</p></div>`;
    }).join('');
    return `<h4>Calibration · low-high guesses</h4><p class="small dim calib-line">${calibLine()}</p>${spotHTML}${qHTML}<div class="verdict-box">${verdictHTML(sp)}</div>
      <button class="btn wide spot-replay" data-hand="${H.handKey(sp.h)}">Replay this hand</button>
      ${spots.length > 1 ? `<button class="btn wide next-spot">Next spot · ${(cur + 1) % spots.length + 1} of ${spots.length}</button>` : ''}`;
  }
  // B-161: the orbit opens on its worst priced decision (its BB and one next-time rule); the hands list and calibration below
  const W = worstOfOrbit(hands);
  const wRs = W ? W.d.rs || R.recordReason(W.d, W.h.cards) : null;
  const worstHTML = W ? `<section class="orbit-worst" data-orbit-worst><h4>Where the BB went</h4>
      ${wRs && wRs.decider ? `<p class="spot-line"><b>${W.d.street[0].toUpperCase() + W.d.street.slice(1)}</b> · ${W.h.pos} · ${cardsTxt(W.h.cards)}${W.d.board && W.d.board.length ? ' · board ' + cardsTxt(W.d.board) : ''}</p><div class="rv-card">${R.headHTML(wRs, { g: { label: 'Mistake', cls: 'r' }, follow: false })}</div>`
        : `<p class="spot-line"><span class="grade r">Mistake −${G.r1(W.loss)} BB</span> <b>${W.d.street[0].toUpperCase() + W.d.street.slice(1)}</b> · ${W.h.pos} · ${cardsTxt(W.h.cards)}${W.d.board && W.d.board.length ? ' · board ' + cardsTxt(W.d.board) : ''}</p>
      ${wRs && wRs.verdict ? `<p class="small" data-verdict>${wRs.verdict}</p>` : ''}${wRs && wRs.next ? R.ruleMiniHTML(wRs.next) : ''}`}
      <button class="btn wide spot-replay" data-hand="${H.handKey(W.h)}">Replay this hand</button></section>`
    : `<section class="orbit-worst" data-orbit-worst><p class="small dim">No priced mistakes this orbit in the choices we could grade.${orbitGaps(hands)}</p></section>`;
  const html = `${worstHTML}<section><h4>${oLabel}, strongest hand first</h4><div class="hrows">${handRows(ranked)}</div></section>
    ${d0 ? `<section class="cal-sec">${calInner()}</section>` : ''}`;
  const done = openPanel(oLabel, html, `<span class="${net >= 0 ? 'up' : 'down'}">${bbTxt(net)} BB</span>`);
  const view = panelView();
  function wire() {
    const sp = spots[cur], qs = qsFor(sp);
    view.querySelectorAll('.calq').forEach(el => {
      const lo = el.querySelector('.lo'), hi = el.querySelector('.hi');
      const sync = () => {
        if (+lo.value > +hi.value) [lo.value, hi.value] = [hi.value, lo.value];
        el.querySelector('.calval').textContent = `${lo.value}% – ${hi.value}%`;
        const f = el.querySelector('.dual-fill'); f.style.left = lo.value + '%'; f.style.width = (hi.value - lo.value) + '%';
      };
      const ht = el.querySelector('[data-coach="hint-toggle"]'), hb = el.querySelector('[data-coach="hint"]');
      ht.addEventListener('click', () => { hb.hidden = !hb.hidden; });
      lo.addEventListener('input', sync); hi.addEventListener('input', sync); sync();
      el.querySelector('.reveal').addEventListener('click', (ev) => {
        const q = qs[+el.dataset.k];
        const truth = Math.round(q.truth * 100);
        const hit = H.recordCalibration(+lo.value, +hi.value, truth);
        const a = sp.answers[q.kind] = { lo: +lo.value, hi: +hi.value, truth, hit };
        H.save();
        const t = el.querySelector('.dual-truth'); t.style.left = truth + '%'; t.classList.add('on');
        // the answered card is rebuilt without data-judgment (retired, not an open prompt) and the next question, if any, appears
        view.querySelector('.cal-sec').innerHTML = calInner(); wire();
      });
    });
    const nx = view.querySelector('.next-spot');
    if (nx) nx.addEventListener('click', () => { cur = (cur + 1) % spots.length; view.querySelector('.cal-sec').innerHTML = calInner(); wire(); });
  }
  if (d0) wire();
  return done;
}

// leaks still open (a spot whose leak closed is listed in its own section)
// HEAL B-177 / B-198: the one ranked list (js/ledger.js preLeaks) that Analysis > Leaks shows too; at ClubWPT the table-graded list, Balanced only when no table-graded leak exists
const openLeakList = (n) => (isClub() ? (LEDGER.preLeaks('clubwpt', { kind: 'table' }).length ? LEDGER.preLeaks('clubwpt', { kind: 'table' }) : LEDGER.preLeaks('clubwpt', { kind: 'balanced' })) : LEDGER.preLeaks('six')).slice(0, n);
// B-011: what Drills aim at, one answer for the "Drill this leak" button, the home Drills tile and the session itself.
// 6-max: the leak shown on top (openLeakList), passed to startDrills as its focus (same shape as drill-plan focusOf), or, when
// the drills have no spot for it, the top leak they can serve. ClubWPT: Drills run the ClubWPT postflop warm-up drills, which
// aim at the top ClubWPT postflop leak (CP.topLeak), so the button and tile name that leak, never the preflop one on the panel.
const CLUB_DRILL_NAMES = { 'club-post-fold-river': 'calling big river bets with medium hands', 'club-post-no-bluff-station': 'playing air against a calling station', 'club-post-thin-value': 'checking back thin value', 'club-post-mw-cbet': 'c-betting into several players', 'club-post-call-maniac': 'folding too much to a maniac', 'club-post-pot-control': 'playing one pair too big multiway', 'club-post-light-call': 'calling flop and turn bets too light', 'club-post-over-fold': 'folding to flop and turn bets too much', 'club-post-big-hand-check': 'checking your very strong hands', 'club-post-river-call': 'calling river bets with one pair' };
const PRE_FOCUS = /^(UTG1|UTG|HJ|LJ|MP|CO|BTN|SB|BB) (first in|vs open|vs 3-bet)$/, POST_FOCUS = /^(flop|turn|river) (facing a bet|acting first|checked to|first to act)$/;
function focusForLeak(l) {
  const where = l.key.split('|')[0], post = POST_FOCUS.exec(where);
  const leak = { ...l, rank: 1, post: !!post, bb: l.ev || 0 };
  if (post) return { leak, key: l.key, post: true, street: post[1], facing: post[2] === 'facing a bet', where };
  if (PRE_FOCUS.test(where) && where !== 'BB first in') return { leak, key: l.key, post: false, preKey: where, where };
  return null;
}
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lowFirst = (t) => t.charAt(0).toLowerCase() + t.slice(1);
function drillAim() {
  if (isClub()) {
    const top = CP.drillTop(), first = CP.topLeak(); // drills exist for all 10 leak types (over-fold since 2026-12-14, big-hand-check and river-call since v12-drills)
    return top ? { club: true, id: top.id, name: CLUB_DRILL_NAMES[top.id] || lowFirst(top.words), button: `Drill your ${first && first.id === top.id ? 'top' : 'top drillable'} postflop leak: ${CLUB_DRILL_NAMES[top.id] || lowFirst(top.words)}` }
      : { club: true, id: null, name: '', button: first ? 'Postflop drills (no drill spots for your top leak yet)' : 'Postflop drills (no postflop leak recorded yet)' };
  }
  const shown = openLeakList(1)[0];
  let focus = shown ? focusForLeak(shown) : null, same = !!focus;
  if (!focus) { const f = focusOf(H); focus = f || null; }
  const name = focus ? lowFirst(leakSentence(focus.leak).replace(/\.$/, '')) : '';
  return { club: false, focus, name, button: !focus ? 'Drills (no leak to aim at yet)' : same ? 'Drill this leak' : `Drill your top drillable leak: ${name}` };
}
function closedLeakRows() {
  if (isClub()) return []; // 6-max leak-closed state (pc-leakstate-v1) never shows on the ClubWPT screen (B-009)
  return LS.closedList().map(c => {
    const lk = Object.values(H.history.leaks).filter(l => LS.whereOf(l.key) === c.where).sort((a, b) => (b.ev || b.cost) - (a.ev || a.cost))[0];
    return lk ? { c, lk } : null;
  }).filter(Boolean);
}
// HEAL W2-CLIMB B-115 a / B-220: at ClubWPT the panel leads with the postflop top leak (the priority, the same leak as home's goal):
// its sentence, cost, bar, skill line, a short "Drill it" button with the leak named above it, and where it happened. Preflop
// follows as "Preflop, also seen" (5+ times only). No static close footer at ClubWPT.
function openClubLeaks() {
  CP.evaluate();
  const news = CP.pendingReopened(), firm = CP.progressRows().filter(r => r.strong);
  const moments = CP.pendingClosed().map(m => closedMomentHTML({ ...m, price: CP.priceOf(m.id) })).join('') + news.map(reopenMomentHTML).join('');
  const top = CP.topLeak(), aim = drillAim(), pre = openLeakList(8).filter(l => (l.n || 0) >= 5);
  const ex = top ? LEDGER.leakHands(top.id, 3) : [];
  const also = top && top.id === 'club-post-over-fold' ? alsoBigHands(AH.hands({ mode: 'clubwpt', live: false }).flatMap(h => h.decisions || [])) : null;
  const preHTML = pre.length ? `<div class="sec-h">Preflop, also seen</div><div class="leaks">${pre.map((l, k) => `<div class="leak" data-leak-state="open" data-leak="${l.key}"><b>${k + 1}</b><span>${leakSentence(l)} <small>(${l.kind === 'balanced' ? 'Balanced' : 'vs this table'})</small></span><em>${l.ev ? `−${l.ev.toFixed(1)} BB` : `${l.n}×`}</em></div>`).join('')}</div>` : '';
  const head = top ? `<div class="wl-top" data-leak-state="open" data-club-leak="${top.id}"><div class="wl-rank">Top leak · postflop · vs this table</div>${leakPanelHTML(top, CP.chances(top.id), CP.eqSummary(), whyFor(top.id, AH.hands({ mode: 'clubwpt', live: false })), news.some(r => r.id === top.id) ? null : CP.backOf(top.id))}${also ? `<p class="small" data-leak-also>${esc(also.words)}</p>` : ''}
      ${aim.id ? `<p class="small dim wl-aim" data-drill-name>Drills: ${esc(aim.name)}</p>` : ''}${drillBtn(aim.id ? 'Drill it' : 'Practice mixed spots', aim.id || '')}</div>` : `<div class="wl-top"><div class="wl-sent">${firm.length || CP.closed().length ? 'No open leaks' : 'No leak found yet'}</div><p class="small">${firm.length || CP.closed().length ? 'Nothing to fix right now. Keep playing.' : 'Play some hands without the coach on: only your own choices count. Your first leak shows up here.'}</p>${drillBtn('Practice mixed spots')}</div>`;
  const told = RG.news();
  const html = `<div class="why-lose">${moments}${told ? `<p class="small" data-regrade-news>${told}</p>` : ''}${head}${strongHTML(firm)}<button class="dr-quiet" type="button" data-club-quick><span>Just 4 spots, about 2 minutes</span></button>${diagBlockHTML(symptomsOf(CP))}${ex.length ? `<div class="sec-h">Where it happened</div><div class="hrows" data-no-gl>${handRows(ex)}</div>` : ''}${clubBbTrend()}${preHTML}${shapeBlockHTML(AH.hands({ mode: 'clubwpt', live: false }))}${DOORS.leakRowsHTML()}</div>`;
  const done = openPanel('What to fix first', html);
  markClubMoments(); CP.pendingReopened().forEach(m => CP.markReopenSeen(m.id)); // a fixed or returned leak is news once (a returned one only shows here)
  defineIn(panelView());
  return done;
}
const drillBtn = (label, aim = '') => `<button class="btn primary wide" type="button" id="modeDrills" data-route="drills" data-drill-aim="${esc(aim)}">${esc(label)}</button>`;
function openLeaks() {
  if (isClub()) return openClubLeaks();
  LS.evaluate(H.history.leaks);
  const leaks = openLeakList(8), closed = closedLeakRows();
  const closedHTML = closed.length ? `<div class="sec-h">Closed leaks</div><div class="leaks">${closed.map(({ c, lk }) => `<div class="leak leak-done" data-earned="leak-closed" data-leak-state="closed" data-leak="${lk.key}" data-acc-before="${c.before.pct}" data-acc-now="${c.now.pct}"><b>&#10003;</b><span>${leakSentence(lk)}</span><em>${c.before.pct}% to ${c.now.pct}%</em></div>`).join('')}</div>` : '';
  const firm = LS.strongList().map(c => ({ c, lk: Object.values(H.history.leaks).filter(l => LS.whereOf(l.key) === c.where).sort((a, b) => (b.ev || b.cost) - (a.ev || a.cost))[0] })).filter(x => x.lk);
  const firmHTML = firm.length ? `<div class="sec-h">Strong now</div><div class="leaks">${firm.map(({ c, lk }) => `<div class="leak lk-strong" data-leak-state="strong" data-leak="${lk.key}"><b>&#9679;</b><span>${leakSentence(lk)}<small class="cp-verdict">${c.text}</small></span></div>`).join('')}</div>` : '';
  const backTag = (l) => (LS.isBack(LS.whereOf(l.key)) ? `<small class="cp-verdict" data-leak-back>${BACK_K}.</small>` : '');
  const title = 'What to fix first', fl = TD.firstLeak();
  if (!leaks.length) return openPanel(title, `<div class="why-lose"><div class="wl-top"><div class="wl-sent">${closed.length || firm.length ? 'No open leaks' : fl ? `First leak found: ${esc(fl.text)}` : 'No leak found yet'}</div><p class="small">${closed.length || firm.length ? 'Nothing to fix right now. A leak comes back if it costs you again.' : fl ? 'From your placement round. Practice aims at it.' : 'Play some hands without peeking at the coach: only your own choices count.'}</p>${drillBtn('Practice')}</div>${firmHTML}${closedHTML}${DOORS.leakRowsHTML()}</div>`);
  const [top, ...rest] = leaks, aim = drillAim();
  const ex = leakHands(AH.hands({ mode: 'six', live: false }), top.key); // the table this leak list is for (B-009)
  const html = `<div class="why-lose">
    <div class="wl-top" data-leak-state="open" data-leak="${top.key}"><div class="wl-rank">${leakRank(top)}</div><div class="wl-sent">${leakSentence(top)}${backTag(top)}</div><div class="wl-cost">${leakCost(top)}</div>
      ${aim.focus && aim.button !== 'Drill this leak' ? `<p class="small dim wl-aim" data-drill-name>Drills: ${esc(aim.name)}</p>` : ''}${drillBtn(aim.focus ? 'Drill it' : 'Practice', aim.focus ? aim.focus.key : '')}</div>
    ${ex.length ? `<div class="sec-h">Where it happened</div><div class="hrows">${handRows(ex)}</div>` : ''}
    ${bbTrend()}
    ${rest.length ? `<div class="sec-h">Next on the list</div><div class="leaks">${rest.map((l, k) => `<div class="leak" data-leak-state="open" data-leak="${l.key}"><b>${k + 2}</b><span>${leakSentence(l)}${backTag(l)}</span><em>${l.ev ? `−${l.ev.toFixed(1)} BB` : `${l.n}×`}</em></div>`).join('')}</div>` : ''}
    ${firmHTML}${closedHTML}
    <p class="small dim">Counts only your own decisions on solver-checked spots where you picked an action the solver uses under 15% of the time. Ranked by BB lost where the solver priced it, otherwise by how often. A leak is strong when you play it right at least 80% of the time over your latest table chances, clearly better than when you started. It closes when you still play it right a week later.</p>${DOORS.leakRowsHTML()}</div>`;
  const done = openPanel(title, html);
  defineIn(panelView());
  return done;
}
// gold earned moment for leaks that just closed (end of the hand), numbers straight from the store
async function showClosedMoments() {
  LS.evaluate(H.history.leaks);
  for (const c of LS.pendingClosed()) {
    const lk = Object.values(H.history.leaks).filter(l => LS.whereOf(l.key) === c.where).sort((a, b) => (b.ev || b.cost) - (a.ev || a.cost))[0];
    LS.markShown(c.where);
    if (!lk) continue;
    await openPanel('Leak closed', LS.momentHTML(c, leakSentence(lk), lk.key));
  }
}
// B-038 (a): Hands opens the one hand list (filters, sort, orbit groups), the same list Analysis > History shows
function openHands() {
  const done = openPanel('My hands', `${orbitCardHTML(orbitCard())}${DOORS.handRowsHTML(retryRow())}<div class="hl-host" data-hl-host></div>`);
  mountHandList(analysisCtx(), panelView().querySelector('[data-hl-host]'));
  return done;
}
$('panelBody').addEventListener('click', (e) => {
  if (e.target.closest('[data-orbit-x]')) { STAGE.patchClimb({ orbit: null }); e.target.closest('.orbit-card').remove(); return; }
  if (e.target.closest('[data-orbit-go]')) { const o = STAGE.loadClimb().orbit; STAGE.patchClimb({ orbit: null }); e.target.closest('.orbit-card').remove(); const hs = o ? orbitHands(H, o.key) : []; if (hs.length) openOrbitReview(hs); return; }
  const oh = e.target.closest('[data-orbit]');
  if (oh && !oh.disabled) { // B-026: 's<orbit>' = 6-max orbit, 'c<n>' = ClubWPT hands (8 per orbit)
    const k = oh.dataset.orbit, hs = orbitHands(H, k), club = k[0] === 'c', n = k.replace(/^[sc]/, '');
    if (hs.length) openOrbitReview(hs, club ? { key: k, label: `Orbit ${n} · ClubWPT`, club } : {});
  }
});
const drillCtx = () => ({ strategies, loadStrategy, seats: settings.seats, openPanel: (t, h) => openPanel(t, h, '', { replace: true }), panelView, closePanel, H, gridHTML, nodeMixes, BB });
function openPractice() { // B-011: aim at the leak the screen names
  closePanel(); if (isClub()) { CLUBL.openDrills(); return; }
  const dctx = drillCtx(); installPostflopDrills(dctx, openDrills); const aim = drillAim(); startDrills(dctx, aim.focus ? { focus: aim.focus } : {});
}
const LAD = installLadder({ openPanel: (t, h) => openPanel(t, h, '', { replace: true }), panelView, H, gridHTML, nodeMixes, strategies, loadStrategy });
// B-049: the warm-up / Today exits ("Play at the ClubWPT table", Skip to play) sit him at a fresh table, like the Play tile (joinTable)
const CLUBL = installClubLessons({ openPanel: (t, h) => openPanel(t, h, '', { replace: true }), panelView, H, playTable: () => { closePanel(); joinTable(); }, joinTable: () => { closePanel(); joinTable(); } });
CP.init(); // data/pool-check.json + persona hash: ClubWPT postflop chances count only when the pool model is in band
// old marks from before the pooled answer are checked again while he is not in a hand, and only once this visit's sync has settled:
// a rewrite before the newer copy is loaded would look like play on two devices
const bootISO = new Date().toISOString();
import('./sync.js').then(SY => {
  const synced = () => { const s = SY.getState(); return !(s.token || s.pendingSignup) || (!SY.pendingAction() && !s.lastError && (s.lastSync || '') >= bootISO); };
  SY.setQuiet(RG.busy);
  RG.run({ client: createBrClient({ timeoutMs: 40000 }), free: () => paused && CP.gradingOn() && document.visibilityState === 'visible' && synced(), onDone: queueHome });
}).catch(() => {});
// ---------- W1-WARM: warm up before you play (SPEC #11) ----------
// one sheet (table, stake, what the table looks like, minutes), a set picked by js/warmup.js, played on the Drills item screen,
// then "Warmed up: X of N", three reminders for tonight and one button back home. Nothing here is reachable from a live hand.
// the warm-up reads only the drill pool, and check-up spots live in their own file (their ids overlap drill ids), so there is
// nothing to exclude; excluding by id dropped drill spots that happen to share an id (wave-2 report)
async function loadCheckup() { return []; }
const WU_STAKES = [['micro', '0.01/0.02'], ['low', '0.02/0.05 to 0.10/0.20'], ['mid', '0.20/0.50 up']];
function openWarm() {
  closePanel();
  const p = WU.loadPrefs(), st = { table: p.table || (isClub() ? 'clubwpt' : '6max'), types: [], seats: p.seats || null, minutes: p.minutes, stake: p.stake || settings.stake || 'low' }; // Levi 2026-12-14: he picks the game, players and stakes, never the opponents (the pool model covers who they are)
  const btn = (k, v, label, on) => `<button type="button" data-wu-${k}="${v}" aria-pressed="${on}">${esc(label)}</button>`;
  const paint = () => {
    const club = st.table === 'clubwpt', SEATS = club ? [6, 8, 9] : [6, 9];
    if (!SEATS.includes(st.seats)) st.seats = club ? 8 : 6;
    openPanel('Warm up', `<div class="rung-screen wu-sheet" data-wu-sheet data-wu-table-now="${st.table}">
      <h3 class="rung-title">What table are you sitting at?</h3>
      <div class="wu-row" role="group" aria-label="Table">${btn('table', 'clubwpt', 'Loose table', club)}${btn('table', '6max', 'Tight table', !club)}</div>
      <p class="wu-q">Players at the table</p><div class="wu-row" role="group" aria-label="Players">${SEATS.map(n => btn('seats', n, `${n} players`, st.seats === n)).join('')}</div>
      ${club ? `<p class="wu-q">Stakes</p><div class="wu-row" role="group" aria-label="Stakes">${WU_STAKES.map(([v, l]) => btn('stake', v, l, st.stake === v)).join('')}</div>
` : ''}
      <p class="wu-q">How long?</p>
      <div class="wu-row" role="group" aria-label="Minutes">${WU.MINUTES.map(m => btn('min', m, `${m} min`, st.minutes === m)).join('')}</div>
      <button class="btn primary wide wu-start" type="button" data-wu-start>Start</button></div>`, '', { replace: true });
    const v = panelView();
    v.querySelectorAll('[data-wu-table]').forEach(b => b.addEventListener('click', () => { st.table = b.dataset.wuTable; paint(); }));
    v.querySelectorAll('[data-wu-stake]').forEach(b => b.addEventListener('click', () => { st.stake = b.dataset.wuStake; paint(); }));
    v.querySelectorAll('[data-wu-min]').forEach(b => b.addEventListener('click', () => { st.minutes = +b.dataset.wuMin; paint(); }));
    v.querySelectorAll('[data-wu-seats]').forEach(b => b.addEventListener('click', () => { st.seats = +b.dataset.wuSeats; paint(); }));
    v.querySelector('[data-wu-start]').addEventListener('click', () => startWarm(st));
  };
  paint();
}
function setSeg(key, v) { const b = document.querySelector(`#settingsSheet .seg[data-key="${key}"] button[data-v="${v}"]`); if (b) b.click(); }
async function startWarm(st) {
  WU.savePrefs(st);
  if ((settings.table || '6max') !== st.table) setSeg('table', st.table); // the warm-up is for the table he is about to play
  if (st.table === 'clubwpt' && (settings.stake || 'low') !== st.stake) setSeg('stake', st.stake);
  closeSheets();
  if (st.table !== 'clubwpt') { // 6-max: the existing drill source aimed at his top 6-max leak
    openPractice(); return;
  }
  const [spots, checkup] = await Promise.all([CLUBL.warmSpots(), loadCheckup()]);
  const leaks = CP.rankedLeaks().filter(l => CLUB_LEAK_IDS.includes(l.id) && !l.unproven).map(l => l.id);
  const day = dayOf(), plan = WU.planWarmup(st, { spots, leaks, due: PD.dueIds(day), shown: PD.load().shown, today: day, checkup, pace: measuredPace() });
  if (!plan.length) { openPanel('Warm up', '<p>No warm-up spots could be loaded. Try again in a moment.</p>', '', { replace: true }); return; }
  CLUBL.runWarm(plan, { topLeak: leaks[0] || null, onEnd: (R, o = {}) => warmEnd(R, leaks, o.moment || '') });
}
function warmEnd(R, leaks, moment = '') {
  const n = R.length, right = R.filter(r => !r.miss).length, rem = WU.reminders(R, leaks);
  openPanel('Warm up', `<div class="rung-screen wu-end" data-wu-end data-wu-right="${right}" data-wu-n="${n}">
    <h3 class="rung-title" data-wu-score>Warmed up: ${right} of ${n}.</h3>${moment}
    <p class="wu-q">3 reminders for tonight</p>
    <ul class="wu-rem">${rem.map(r => `<li data-wu-reminder="${r.id}"${r.missed ? ` data-wu-missed="${r.missed}"` : ''}>${esc(r.text)}</li>`).join('')}</ul>
    <button class="btn primary wide wu-start" type="button" data-wu-go>Go play</button></div>`, '', { replace: true });
  panelView().querySelector('[data-wu-go]').addEventListener('click', () => { closePanel(); showMenu(); });
}
// ---------- PHASE-B W2: Table Rating on Home, the placement test, the weekly check-up (SPEC "The high score" #1-#4, #7, #8) ----------
// Every number is read from pc-rating-v1 (js/rating.js) or pc-checkup-v1 (js/rating-ui.js). ClubWPT Home only.
const nowMs = () => (window.__pcNow ? window.__pcNow() : Date.now()); // tests fake the date (next ISO week)
async function startPlacement() {
  closePanel();
  const spots = await CLUBL.warmSpots(), o = PD.load(), seen = new Set([...Object.keys(o.shown), ...Object.keys(o.items)].map(String));
  const ratings = PD.spotRatingSets ? (PD.spotRatingSets() || {}).drills : null;
  const plan = RU.pickPlacement(spots, ratings, { seen: { has: (id) => seen.has(String(id)) } });
  if (!plan.length) { openPanel('Placement test', '<p>The placement spots could not be loaded. Try again in a moment.</p>', '', { replace: true }); return; }
  CLUBL.runSet(plan, { kind: 'placement', noHint: true, onEnd: placementEnd });
}
// one screen: his first number placed among the rivals, and the one way on (Home, where the marker stands)
function placementEnd(R, o = {}) {
  const p = RT.get('table');
  openPanel('Placement test', `<div class="rung-screen pl-end" data-placement-end data-n="${R.length}"${p ? ` data-start-rating="${Math.round(p.r)}"` : ''}>
    ${o.road || `<h3 class="rung-title">${p ? `Your starting score: ${Math.round(p.r)}` : 'No score yet'}</h3>${p ? '' : '<p>These spots have no score of their own yet, so no number could be set.</p>'}`}
    <button class="btn primary wide" type="button" data-road-see>See it on the road</button></div>`, '', { replace: true });
  ROAD.playMoment(panelView(), matchMedia('(prefers-reduced-motion: reduce)').matches);
}
async function startCheckup() {
  closePanel();
  const spots = await CLUBL.checkupSpots(), wk = RU.isoWeek(nowMs()), ck = RU.loadCheckup();
  if (!spots.length) { openPanel('Weekly test', '<p>The weekly test spots could not be loaded. Try again in a moment.</p>', '', { replace: true }); return; }
  let w = ck.weeks[wk];
  if (!w) { w = ck.weeks[wk] = { ids: RU.pickCheckup(spots, wk, ck).map(s => s.id), answers: [] }; RU.saveCheckup(ck); }
  const byId = new Map(spots.map(s => [s.id, s])), done = new Set(w.answers.map(a => a.id));
  const plan = w.ids.filter(id => !done.has(id)).map(id => byId.get(id)).filter(Boolean);
  if (!plan.length) return checkupEnd([], {});
  const seenBefore = new Set(); for (const [k, x] of Object.entries(ck.weeks)) if (k !== wk) x.answers.forEach(a => seenBefore.add(a.id));
  CLUBL.runSet(plan, { kind: 'checkup', noHint: true, onEnd: checkupEnd, onAnswer: (sp, a) => {
    const c = RU.loadCheckup(), cw = c.weeks[wk];
    if (!cw.answers.some(x => x.id === sp.id)) cw.answers.push({ id: sp.id, key: a.key, ok: a.ok, lossBB: Math.round(100 * (a.lossBB || 0)) / 100 });
    RU.saveCheckup(c);
    if (!a.close && !seenBefore.has(sp.id)) CP.laterCheck(sp.leak, { src: 'test', t: nowMs(), right: a.ok, bb: a.lossBB, spot: sp, chose: a.key }); // GD-54
    const rating = a.close ? { skipped: 'too close to call' } : RT.rateDecision({ track: 'table', id: 'ck' + sp.id, spot: PD.spotRating(sp), ok: a.ok, kind: 'checkup', first: !seenBefore.has(sp.id), day: dayOf() }); // D24
    return { ok: a.ok, first: !seenBefore.has(sp.id), fixed: null, retired: false, rating };
  } });
}
async function checkupEnd(R, o = {}) {
  const wk = RU.isoWeek(nowMs()), ck = RU.loadCheckup(), w = ck.weeks[wk];
  let won = null;
  if (w && w.answers.length >= w.ids.length) { // exams (js/exams.js): stamp the finished week once, then read the passes
    const before = EX.passed(ck.weeks);
    if (!w.stamp) { w.stamp = EX.stampWeek(w, await CLUBL.checkupSpots(), RT.get('table')); RU.saveCheckup(ck); }
    const at = EX.passed(ck.weeks); won = EX.EXAMS.find(e => at[e.n] === wk && before[e.n] == null) || null;
  }
  const cur = RU.checkupScore(w), lw = RU.lastWeek(ck, wk), prev = lw ? RU.checkupScore(ck.weeks[lw]) : null;
  const left = w ? w.ids.length - w.answers.length : 0, opened = won && ROAD.ARENAS.find(a => a.exam === won.n);
  openPanel('Weekly test', `<div class="rung-screen ck-end" data-checkup-end data-left="${left}">${left ? '' : o.road || ''}
    ${left ? `<h3 class="rung-title">Saved: ${w.answers.length} done</h3><p class="small">Pick it up any time this week. It starts where you stopped.</p>` : RU.checkupResultHTML(cur, prev)}
    ${won ? `<p class="ex-pass" data-exam-passed="${won.n}"><b>${opened ? `You passed. ${opened.name} is behind you now.` : 'You passed: you beat pressing the same button every time.'}</b></p>` : ''}
    <button class="btn primary wide" type="button" data-road-see>See it on the road</button></div>`, '', { replace: true });
  ROAD.playMoment(panelView(), matchMedia('(prefers-reduced-motion: reduce)').matches);
}
// F: "See it on the road" on any moment closes the screen and shows Home, where the marker climbs from where he last saw it
document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-road-see]')) { e.stopPropagation(); closePanel(); showMenu(); } });
// Progress: the rating history (#10) first, then the leak progress
async function openProgress() {
  const ck = RU.loadCheckup(); let byId = new Map();
  if (Object.values(ck.weeks).some(w => w.stamp)) { try { byId = new Map((await CLUBL.checkupSpots()).map(s => [s.id, s])); } catch { /* heads fall back to ids */ } }
  let wr = ''; try { wrDoc = wrDoc || await (await fetch('data/winrate.json')).json(); wr = WR.cardHTML(WR.estimate(wrDoc, (CP.data() || {}).ids || {}), esc); } catch { /* no model file: no card */ }
  const wk = RU.isoWeek(nowMs()), w = ck.weeks[wk], due = isClub() && RT.get('table') && !RU.weekDone(ck, wk);
  const test = `<section class="pg pg-club" data-weekly-test><h4 class="pg-sec">Weekly test</h4>${EX.examLineHTML(EX.passed(ck.weeks))}${due ? `<button class="btn wide" type="button" data-route="checkup">${w && w.answers.length ? 'Finish this week\'s test' : 'Take this week\'s test'}</button>` : ''}</section>`;
  openPanel('Am I winning?', RU.historyHTML(RT.load().log, ck.weeks, EX.passed(ck.weeks), (id) => byId.get(id)) + wr + progressPanelHTML() + (isClub() ? test : '') + clubProgressHTML());
}
let wrDoc = null;
// Today (js/today.js): the daily session
const todayCtx = {
  H, openPanel: (t, h) => openPanel(t, h, '', { replace: true }), panelView, closePanel,
  drillCtx,
  installPostflopDrills, openDrills, startDrills,
  playTable: () => { closePanel(); play(); }, // between the hands of a running Today session: same table
  joinTable: () => { closePanel(); joinTable(); }, // B-049: a fresh table (Play tile path), for exits that start play
  backToToday: () => { showMenu(); TD.afterHands(true); },
};
TD.install(todayCtx); TD.wireBar();
// HEAL W2-WIRE: Why -> Concepts. A [data-concept] link (the rule tap's next layer, the More links) opens that card on top of the sheet; back returns
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-concept]'); if (!b) return; e.preventDefault(); e.stopPropagation(); openConceptCard({ openPanel: (t, h, o = {}) => openPanel(t, h, '', o), panelView, H, closePanel }, b.dataset.concept); });
/* v12-diag: a [data-diag-start] button on the leaks screen opens that gap's five questions; the intro is pushed, so Back returns to the leaks */
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-diag-start]'); if (!b) return; e.preventDefault(); e.stopPropagation(); openDiag({ openPanel: (t, h, o = {}) => openPanel(t, h, '', o), panelView, H, closePanel }, b.dataset.diagStart); });
$('status').addEventListener('click', (e) => { if (e.target.closest('.why-btn')) { e.stopPropagation(); openCoachPanel(); } });

// ---------- menu ----------
// ClubWPT home card + Progress rows: numbers straight from the club-post store (js/club-post.js); ClubWPT table only
function clubProgressHTML() {
  if (!isClub()) return '';
  CP.evaluate();
  return progressRowsHTML(CP.progressRows()); // R1 B-007: only leaks he committed, worded from what he chose; HEAL: priced per 100 hands, the bar, closed since (ledger data)
}
// the gold leak-closed moment stays on the home card until he starts a session or plays: it shows once, then lives on Progress
function markClubMoments() { if (isClub()) CP.pendingClosed().forEach(m => CP.markShown(m.id)); }
// B-248 a: an orbit that just closed is offered on home (never a panel over Next); auto = from stage 2
/* playtest 2026-12-17: On = the review opens between hands (his choice, so not a surprise); Auto = a card in My hands */
async function offerOrbit(hands) {
  if (!STAGE.orbitOn(settings.orbitReview) || !hands || !hands.length) return;
  if (settings.orbitReview === true) { await openOrbitReview(hands, hands[0].mode === 'clubwpt' ? { club: true, key: 'o' + hands.at(-1).no, label: 'Your last orbit' } : {}); return; }
  STAGE.patchClimb({ orbit: { key: hands[0].mode === 'clubwpt' ? 'o' + hands.at(-1).no : 's' + hands[0].orbit, n: hands.length, at: Date.now() } });
}
const orbitCard = () => { const o = STAGE.loadClimb().orbit; return o && STAGE.orbitOn(settings.orbitReview) ? o : null; };
// ---------- ROADMAP F.2: Home = the Table Road (js/road.js; Levi 2026-12-17: D Table Road + G path + F moment) ----------
// Every number from js/rating.js (pc-rating-v1), js/exams.js (pc-checkup-v1), the club-post store and the Today plan.
const ROAD_SEEN = 'pc-road-seen-v1'; // the rating he last saw on the road: the marker climbs from there (Trophy Road)
function roadNow() {
  const p = RT.get('table'), ck = RU.loadCheckup(), at = EX.passed(ck.weeks);
  let fixed = [];
  if (isClub()) { try { CP.evaluate(); fixed = STAGE.families().filter(f => f.closed).map(f => { const id = f.ids.find(i => CP.closed().includes(i)); return { id, name: goalName(id, '') }; }); } catch { fixed = []; } }
  let stage = ''; try { const g = STAGE.getStage(); stage = g && STAGE.NAMES[g.stage] ? `Stage: ${STAGE.NAMES[g.stage]}` : ''; } catch { stage = ''; }
  return { p, ck, m: ROAD.roadModel({ r: p ? p.r : null, peak: RT.peak('table'), provisional: RT.provisional(p), examsAt: at, gate: RU.weekDone(ck, RU.isoWeek(nowMs())) ? 'wait' : 'test', fixed, stage, fixedOf: isClub() ? STAGE.families().length : 0 }) };
}
// today's one step, in order: a number first, then today's practice (or its rest), then the weekly test, then a quick set
function roadStep(p, ck) {
  if (!p) return { kind: 'placement', go: () => startPlacement() };
  if (!isClub()) return { kind: 'today', label: 'practice', go: () => TD.openToday(todayCtx) };
  const ts = clubTodayState(), top = CP.topLeak(), label = top ? goalName(top.id, top.words).toLowerCase() : 'mixed spots', cost = top && !top.early ? top.bb : 0;
  if (ts.resume) return { kind: 'resume', label, cost, min: ts.plan.min, go: () => CLUBL.startToday() };
  if (!ts.done) return { kind: 'today', label, cost, min: ts.plan.min, go: () => CLUBL.startToday() };
  const wk = RU.isoWeek(nowMs());
  if (!RT.provisional(p) && !RU.weekDone(ck, wk)) return { kind: 'checkup', go: () => startCheckup() };
  const again = RETRY.setToday(nowMs()) ? [] : retryDue(); if (again.length) return { kind: 'retry', ...retryStep(again), go: () => startRetry() };
  return { kind: 'more', label, cost, min: ts.plan.min, go: () => { PD.clearRun('today'); CLUBL.startToday(); } }; // a new set (the end screen's Again): new spots, so the number can move
}
let roadGo = null;
// Play it again (js/retry.js): his costliest table mistakes, once today's hands are done, or any time from My hands
const retryDue = () => { try { return isClub() ? RETRY.due(CLUB.hands(), { now: nowMs(), skip: RG.needs }) : []; } catch { return []; } };
const retryStep = (l) => ({ n: l.length, cost: l.reduce((a, s) => a + s.was.bb, 0) });
const retryRow = () => { const l = retryDue(); if (!l.length) return null; const t = ROAD.stepText({ kind: 'retry', ...retryStep(l) }); return { t: t.t, sub: t.sub }; };
function startRetry() {
  const l = retryDue(); closePanel(); if (!l.length) return showMenu();
  CLUBL.runSet(l, { kind: 'retry', onEnd: retryEnd, onAnswer: (sp, a) => { // practice: the first grade stays, nothing is rated or scheduled
    if (!a.close) RETRY.note(sp.id, a.ok, sp.was.bb, nowMs());
    return { ok: a.ok, first: false, fixed: a.ok && !a.close ? { bb: sp.was.bb } : null, retired: false, rating: { skipped: 'practice' } };
  } });
}
function retryEnd(R) {
  const won = R.filter(r => !r.miss && r.tier !== 'close'), bb = won.reduce((a, r) => a + r.spot.was.bb, 0), log = RETRY.load().t, left = R.filter(r => !won.includes(r) && !(log[r.spot.id] && log[r.spot.id].n >= RETRY.MAX_TRIES)).length; // a third miss is left alone
  openPanel('Play it again', `<div class="rung-screen" data-retry-end data-n="${R.length}" data-fixed="${won.length}">
    <div class="done-score"><b>${won.length}</b><span>${won.length === 1 ? 'hand' : 'hands'} played right this time</span></div>
    ${won.length ? `<p class="rv-fixed"><b>Fixed it!</b> The first time, ${won.length === 1 ? 'that choice' : 'those choices'} cost you ${bb.toFixed(1)} BB.</p>` : ''}
    ${left ? `<p class="small retry-back">${left === 1 ? 'One hand comes' : `${left} hands come`} back tomorrow.</p>` : ''}
    <button class="btn primary wide" type="button" data-retry-play>Play at the table</button></div>`, '', { replace: true });
  panelView().querySelector('[data-retry-play]').addEventListener('click', () => { closePanel(); joinTable(); });
}
// the next rival names his top leak (js/rival-says.js); a leak just fixed is said once instead, until he plays or opens My leak
function saysNow(m) {
  const who = m.nextRival || (m.r == null ? m.ahead[0] : ROAD.RIVALS[ROAD.RIVALS.length - 1]);
  if (isClub()) return { who, ...rivalSays(who.id, CP.topLeak(), { fixed: CP.pendingClosed().length > 0 }) };
  const lk = openLeakList(1)[0]; return { who, ...(lk ? { text: leakSentence(lk), leak: lk.key, kind: 'leak' } : rivalSays(who.id, null)) };
}
function paintRoad() {
  const el = $('homeRoad'); if (!el) return;
  const { p, ck, m } = roadNow(), step = roadStep(p, ck);
  roadGo = step.go;
  el.innerHTML = ROAD.homeHTML(m, step, { streak: streakDays(), week: weekDays(), lit: practicedToday(), met: rivalsMet(), says: saysNow(m) });
  const you = el.querySelector('.rd-you');
  // the climb since he last looked: count the number up and lift the marker (reduced motion: the end state at once)
  let seen = null; try { seen = JSON.parse(localStorage.getItem(ROAD_SEEN)); } catch { /* first look */ }
  const r = p ? Math.round(p.r) : null;
  if (r != null && seen && Number.isFinite(seen.r) && seen.r !== r && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const num = el.querySelector('[data-road-num]'), big = el.querySelector('[data-road-r]'), t0 = performance.now(), a = seen.r;
    if (r > a && you) you.classList.add('rise');
    const tick = (t) => { const k = Math.min(1, (t - t0) / 900), v = Math.round(a + (r - a) * (1 - (1 - k) ** 3)); if (num) num.textContent = v; if (big) big.textContent = v; if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  if (!seen || seen.r !== r) try { localStorage.setItem(ROAD_SEEN, JSON.stringify({ r })); } catch { /* memory only */ } // only when it changed: a restore reloads equal
}
function roadTip(text) {
  let t = document.getElementById('roadTip');
  if (!t) { t = document.createElement('div'); t.id = 'roadTip'; t.className = 'rd-tip'; t.setAttribute('role', 'status'); document.body.appendChild(t); t.addEventListener('click', () => { t.hidden = true; }); }
  t.textContent = text; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 5000);
}
// v117: the regulars. A rival's card (face, bio, how to beat, look-alikes from his own roster) opens from his face on the road or
// from the regulars list (the arena); the first look clears his "New" tag. pc-rivals-met-v1 is a device-only marker (backup: never play).
const RIVALS_MET = 'pc-rivals-met-v1';
function rivalsMet() { try { const o = JSON.parse(localStorage.getItem(RIVALS_MET)); return Array.isArray(o && o.ids) ? o.ids : []; } catch { return []; } }
function meetRival(id) { const ids = rivalsMet(); if (!ids.includes(id)) { ids.push(id); try { localStorage.setItem(RIVALS_MET, JSON.stringify({ ids })); } catch { /* memory only */ } } }
function lookAlikes(persona) { // his own returning regulars of that type, the ones he has sat with first
  try { const r = JSON.parse(localStorage.getItem(ROSTER_KEY)); return (r && r.players || []).filter(p => p.persona === persona).sort((a, b) => (b.seen || 0) - (a.seen || 0)).slice(0, 3).map(p => p.name); } catch { return []; }
}
function closeRoadCard() { document.querySelectorAll('.rj-card').forEach(c => c.remove()); }
function openRoadCard(html) {
  closeRoadCard();
  const w = document.createElement('div'); w.innerHTML = html; const card = w.firstElementChild; document.body.appendChild(card);
  card.addEventListener('click', (e) => {
    const mean = e.target.closest('[data-meaning]'); if (mean) { e.stopPropagation(); roadTip(mean.dataset.meaning); return; }
    const op = e.target.closest('[data-open-rival]'); if (op) { openRival(op.dataset.openRival); return; }
    if (e.target.closest('[data-open-regulars]')) { openRoadCard(ROAD.regularsHTML(roadNow().m)); return; }
    if (e.target.closest('[data-card-chase]')) { closeRoadCard(); $('roadStep')?.click(); return; } /* same path as Home's gold button */
    if (e.target === card || e.target.closest('[data-card-close]')) closeRoadCard();
  });
  card.querySelector('.rj-go, .rj-btn')?.focus({ preventScroll: true });
}
function openRival(id) {
  const x = ROAD.RIVALS.find(r => r.id === id); if (!x) return;
  openRoadCard(ROAD.rivalCardHTML(x, roadNow().m, lookAlikes(x.persona)));
  meetRival(id); paintRoad();
}
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('.rj-card')) closeRoadCard(); });
$('homeFace').addEventListener('click', (e) => {
  const op = e.target.closest('[data-open-rival]');
  if (op && !e.target.closest('.rj-badge')) { openRival(op.dataset.openRival); return; }
  if (e.target.closest('[data-arena-test]')) { markClubMoments(); startCheckup(); return; }
  if (e.target.closest('[data-open-regulars]')) { openRoadCard(ROAD.regularsHTML(roadNow().m)); return; }
  const mean = e.target.closest('[data-meaning]');
  if (mean) { e.stopPropagation(); roadTip(mean.dataset.meaning); return; }
  if (e.target.closest('#roadStep')) { markClubMoments(); closePanel(); roadGo?.(); return; }
  if (e.target.closest('#roadHero')) { openProgress(); return; }
});
$('homeFace').addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"]')) { e.preventDefault(); e.stopPropagation(); e.target.click(); } });
// B-152 / B-105: the Play button names the game he will sit at
function paintPlayTile() { $('modeTitle').textContent = isClub() ? `ClubWPT ${settings.seats}‑Max` : settings.seats === 6 ? '6‑Max Cash' : `${settings.seats}‑Handed Cash`; } // R1 B-066: non-breaking hyphen
// Home with today's numbers: after any panel closes, after a table, and on every visit
let homeQ = 0;
function refreshHome() { cancelAnimationFrame(homeQ); homeQ = 0; paintPlayTile(); paintRoad(); desk.sync(); cons.paint(); }
function queueHome() { cancelAnimationFrame(homeQ); homeQ = requestAnimationFrame(() => { homeQ = 0; if ($('menu').classList.contains('on') && !$('panel').classList.contains('on')) refreshHome(); }); } // waits a frame: a screen that opens the next one never replays the climb behind it
function showMenu() {
  paused = true;
  closeSheets();
  LS.evaluate(H.history.leaks);
  $('menu').classList.add('on');
  refreshHome();
}
// ROADMAP B.1 (AUDIT #1) home notice retired (playtest 2026-12-16 #5): it repeated a choice he made on purpose, every visit. The coach-on
// toast (coachOnNote, 'Coach on: not counted') says it once, at the moment he turns the coach on; assisted decisions still never count.
function play() {
  markClubMoments();
  $('menu').classList.remove('on');
  paused = false;
  render();
  resumeGate?.(); resumeGate = null;
}
$('backBtn').addEventListener('click', showMenu);
// Joining from Home is a new table every time (Levi, 2026-12-06): new players, everyone at 100 BB, this table's count at zero.
// Same path as Settings > New table; an unfinished hand is dropped without logging a decision.
function joinTable() { resetRequested = true; heroResolve?.({ type: 'fold' }); nextResolve?.(); play(); }
$('modeCash').addEventListener('click', joinTable);

// ---------- desktop shell (js/desk.js): docked panes at >= 1000x600, inert below ----------
let desk = { sync() {}, decided() {} };
let cons = { paint() {}, toggle() {} };
function setCoachMode(v) { const b = document.querySelector(`#settingsSheet .seg[data-key="coach"] button[data-v="${v}"]`); if (b) b.click(); }
// ---------- boot ----------
seatTable(saved.table);
applySettings();
showMenu();
/* v178 Home music: plays only while Home is the top screen (the menu is up and no panel covers it). */
{ const hm = () => SFX.wantMusic($('menu').classList.contains('on') && !$('panel').classList.contains('on'));
  for (const id of ['menu', 'panel']) new MutationObserver(hm).observe($(id), { attributes: true, attributeFilter: ['class'] });
  hm(); }
loop();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// test hook
installGlossary(() => STAGE.getStage().stage); // HEAL W2-CLIMB B-077 / B-236: tap a dotted word anywhere
// READING.md Wave 4 (R12, Slay the Spire keywords): every panel, including text a screen adds later (reveals), gets the glossary
// words dotted and tappable. Answer buttons are left alone so a tap on "Calling station" answers instead of opening the word.
{
  let busy = false, t = 0;
  const run = () => { t = 0; const b = $('panelBody'); if (!b) return; busy = true;
    try { b.querySelectorAll('button:not([data-no-gl]), [role="tab"]:not([data-no-gl]), summary:not([data-no-gl]), .sc-k:not([data-no-gl])').forEach(x => x.setAttribute('data-no-gl', '')); defineIn(b);
      // Wikipedia's rule: link a term on its first mention only; later mentions go back to plain text
      for (const v of b.querySelectorAll('.pview')) { const seen = new Set(); v.querySelectorAll('.gl-term').forEach(t => { const k = t.dataset.term; if (!seen.has(k)) { seen.add(k); return; } const x = document.createElement('span'); x.setAttribute('data-no-gl', ''); x.textContent = t.textContent; t.replaceWith(x); }); } // marked, so the next pass doesn't wrap it again
    } finally { busy = false; } };
  new MutationObserver(() => { if (!busy && !t) t = setTimeout(run, 30); }).observe($('panelBody'), { childList: true, subtree: true });
}
window.__poker = { go: DOORS.go, routes: DOORS.routeNames, stage: { get: () => STAGE.getStage(), gates: () => STAGE.stageGates(), set: (v) => { settings.stageOverride = v; save(); showMenu(); } }, liftSheets, openProfile, clubPost: CP.api(), forceBrFail: (v) => { brClient.force = v || null; }, br: { get client() { return brClient; }, job: () => brJob, lateBusy: () => lateRun.size + lateQ.length > 0 }, today: TD, reread: () => { if (!heroTurn) return null; cs = readSpot(); refreshCoach(); return cs; }, forceCoach: (mix) => { if (!heroTurn) return false; const base = cs && !cs.off && !cs.loading ? cs : { pos: 'BB', hand: 'JTo' }; cs = withRoll({ ...base, mix: mix.map(m => ({ ...m })), live: null, solved: true }); $('status').innerHTML = coachHTML(); return true; }, game: () => game, leaks: openLeaks, closedMoments: showClosedMoments, render, settings, play, coach: () => cs, assisted: () => assisted, markAssisted, act: (t, to) => heroAct(t, to), analysis: { rankInSet, ownRange, state: analysisState }, three: { last: () => pf.lastThree, budget: pf.budget3 } };

// ---------- feature screens: spot library, hand review, report, export (lane b2) ----------
const featCtx = () => ({ strategies, loadStrategy, seats: settings.seats, openPanel, panelView, H });
$('menuData').addEventListener('click', () => { closeSheets(); import('./backup.js').then(m => m.openData(featCtx())); });

// ---------- Analysis: one button that gathers the analysis tools (playtest note 7) ----------
const analysisCtx = () => ({
  game: () => game, settings, session, H, strategies, loadStrategy, bb: BB, openPanel, panelView,
  heroTurn: () => heroTurn, cs: () => cs, markAssisted, sitOf: preflopSit, handRows,
  tools: {
    coach: () => { if (heroTurn && cs) openCoachPanel(); }, hands: openHands, leaks: openLeaks,
    progress: () => openProgress(),
    library: () => openLibrary(featCtx()), lab: () => openLab(featCtx()), review: () => openReview(featCtx()),
    report: () => openReport(featCtx()), export: () => openExport(featCtx()),
  },
});
$('analysisBtn').addEventListener('click', () => DOORS.go('analysis'));

// ---------- the four doors (js/doors.js): every screen that opens a tool goes through here ----------
const showSheet = (id) => { closeSheets(); $(id).classList.add('on'); $('sheetBg').classList.add('on'); };
const over = () => { if ($('panel').classList.contains('on')) openPanel('', ''); }; // a screen that replaces itself gets its own layer, so Back returns to the door
const conceptCtx = () => ({ openPanel: (t, h, o = {}) => openPanel(t, h, '', o), panelView, H, closePanel });
DOORS.setRoutes({
  more: () => showSheet('moreSheet'),
  leaks: openLeaks, hands: openHands, look: () => openPanel('Look it up', DOORS.lookUpHTML()), settings: () => { applySettings(); showSheet('settingsSheet'); },
  drills: openPractice, quick: () => { closePanel(); CLUBL.startQuick(); }, warm: openWarm, progress: () => openProgress(), checkup: () => { markClubMoments(); startCheckup(); }, retry: () => startRetry(),
  today: () => { if (isClub()) { closePanel(); CLUBL.startToday(); } else TD.openToday(todayCtx); }, play: () => { closePanel(); joinTable(); },
  review: () => openReview(featCtx()), library: () => openLibrary(featCtx()), concepts: () => openConcepts(conceptCtx()),
  expert: () => openPanel('Expert tools', DOORS.expertHTML()), analysis: () => openAnalysis(analysisCtx()), lab: () => openLab(featCtx()), report: () => openReport(featCtx()), export: () => openExport(featCtx()),
  ladder: () => { over(); if (isClub()) CLUBL.openLadder(); else LAD.open(); }, quiz: () => { over(); openQuiz({ openPanel: (t, h) => openPanel(t, h, '', { replace: true }), panelView, H }); },
});
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-route]'); if (!b || b.disabled) return; e.stopPropagation(); if (b.dataset.route !== 'more') closeSheets(); DOORS.go(b.dataset.route); });

// ---------- tap your seat box: coach always <-> after I act (Levi, 2026-11-28) ----------
// Turning it on during your decision shows the solver's pick, so that decision counts as assisted.
function toggleCoach() {
  settings.coach = settings.coach === 'always' ? 'after' : 'always';
  if (settings.coach === 'always') { if (heroTurn && !cs) cs = readSpot(); markAssisted(); coachOnNote(); }
  applySettings(); render(); save();
  return true;
}
$('heroBox').addEventListener('click', toggleCoach);

// ---------- keyboard (desktop / laptop) ----------
const keysApi = {
  fold: () => {
    if (!heroTurn) return fastFold();
    const el = $('heroCards');
    el.style.transition = 'transform .24s ease-in, opacity .24s ease-in';
    el.style.transform = 'translate(0, -140%) rotate(-6deg)'; el.style.opacity = '0';
    setTimeout(() => { el.style.transition = ''; heroAct('fold'); }, 200);
    return true;
  },
  allin: () => {
    if (!heroTurn) return false;
    const L = game.legal();
    if (L.canRaise) { heroAct('raise', L.maxTo); return true; }
    const b = document.querySelector('#actions [data-a="call"]'); if (b) { b.click(); return true; }
    return false;
  },
  openPanel: (t, h) => openPanel(t, h, '', { replace: $('panel').classList.contains('on') && $('panelTitle').textContent === 'Keyboard' }),
  panelView,
  openKeys: () => { closeSheets(); openKeys(keysApi); },
  toggleCoach,
};
installKeys(keysApi);
desk = installDesk({
  game: () => game, settings, session, H, heroTurn: () => heroTurn, cs: () => cs, lastHand: () => lastHandRec,
  replayHTML, handRows, coachDetail: deskCoachDetail, mixRows, setCoachMode, bbTxt, bbTrend, leakSentence, leakCost,
  clubTop: () => (isClub() ? CP.topLeak() : null), clubRanked: () => (isClub() ? CP.rankedLeaks() : []),
});
desk.sync();
cons = installConsole({
  now: nowMs, road: roadNow, step: roadStep, goalName, isoWeek: RU.isoWeek, streak: () => streakDays(), lit: () => practicedToday(),
  today: () => (isClub() ? clubTodayState() : null), usd: () => bbUsd(), tableName: () => (isClub() ? `ClubWPT ${settings.seats}-max` : `${settings.seats}-max cash`),
  go: (st) => { markClubMoments(); closePanel(); st.go(); },
  openRival,
});
cons.paint();
$('keysBtn').addEventListener('click', () => keysApi.openKeys());
// sign-in + sync (Gear → Your data); never waits on the network, does nothing until he signs in
/* I-531 The Locker Has Your Name: an account before the first hand. Sync loads lazily; the gate needs it only on a tap. */
try { ACCT.gate({ signIn: (...a) => import('./sync.js').then(m => m.signIn(...a)), registerPending: (o) => import('./sync.js').then(m => m.registerPending(o)), startPlacement: () => { if (!RT.get('table')) startPlacement(); } }); } catch (e) { /* never block boot */ }
import('./sync.js').then(m => m.start()).catch(() => {});
import('./backup.js').then(m => m.watchMilestones()).catch(() => {});
// Keep his play: ask the browser not to clear storage, and on an iPhone browser tab (where Safari can wipe a site's data after
// about 7 days without a visit) suggest Add to Home Screen once, until he dismisses it or opens the installed app.
try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) { /* nothing */ }
try {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (ios && !installed && !localStorage.getItem('pc-a2hs-v1')) {
    const bar = document.createElement('div'); bar.id = 'a2hsHint'; bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:61;display:flex;align-items:center;gap:10px;padding:12px 14px;background:#15120f;border:1px solid #d9b86a;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.6);font-size:15px;line-height:1.35';
    bar.innerHTML = '<span style="flex:1">Add Poker Coach to your Home Screen so your progress is kept: tap <b>Share</b>, then <b>Add to Home Screen</b>.</span><button class="btn" type="button" style="min-height:44px;padding:0 14px;flex:none;width:auto">Got it</button>';
    bar.querySelector('button').addEventListener('click', () => { try { localStorage.setItem('pc-a2hs-v1', '1'); } catch (e) { /* hide anyway */ } bar.remove(); });
    document.body.appendChild(bar);
  }
} catch (e) { /* no hint */ }
// gauge v25-session: how a session goes and how it ends (js/session-log.js). Measurement only
try {
  const ua = navigator.userAgent, dev = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : 'computer';
  SESS.start({ dev, av: APP_VERSION, table: () => (heroTurn ? 'hand' : game && game.handOver ? 'hand-end' : 'hand-wait'), dayDone: () => CLUBL.dayDone() });
} catch (e) { /* never block boot */ }
// gauge v14-pull M1: log opens (cold start, or back after 5+ min away). Measurement only; nothing reads it on screen.
try { OPENS.noteOpen(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') OPENS.noteOpen(); }); window.__poker = Object.assign(window.__poker || {}, { opens: OPENS.summary }); } catch (e) { /* never block boot */ }

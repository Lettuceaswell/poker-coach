// The next rival says your top leak out loud (Levi 2026-12-21: "a quote from the better rival player you're chasing and that player
// points out your weakness"). Pure strings, node-importable (tools/doors-test.mjs checks every line). The leak is club-post.js
// topLeak(): the same one the gold button drills and the leak page opens on. The action is read from the leak's own sentence, so a
// line never says the opposite of the data. A line describes what YOU do; only the tail and the OWN lines are the rival's flavour.
import { LEAK_ACT_WORDS, HABIT_WORDS, OTHER } from './club-post-leaks.js';

const LC = 'club-post-light-call', OF = 'club-post-over-fold';
export const LINES = {
  'club-post-fold-river': { call: 'You pay off big river bets with so-so hands.', raise: 'You raise big river bets with so-so hands.', fold: 'You fold the river when the call is cheap.', size: 'Your river raises are the wrong size.' },
  'club-post-no-bluff-station': { bet: 'You bluff players who never fold.', check: 'You check with nothing when a bet would work.', size: 'You bluff with the wrong size.' },
  'club-post-thin-value': { check: 'You check one pair when a bet gets paid.', bet: 'You bet one pair when you should check.', size: 'You bet one pair the wrong size. Go small.' },
  'club-post-mw-cbet': { bet: 'You bet the flop into a crowd too often.', check: 'You check to a crowd when you should bet.', size: 'You bet the wrong size into a crowd.' },
  'club-post-call-maniac': { fold: 'You fold too much to wild bettors.', call: 'You just call wild bettors. Raise good hands.', raise: 'You raise wild bettors with so-so hands.', size: 'You raise wild bettors the wrong size.' },
  'club-post-pot-control': { bet: 'You bet one pair too big into a crowd.', raise: 'You raise one pair into a crowd.', call: 'You call a crowd too much with one pair.', fold: 'You fold one pair too fast in a crowd.', check: 'You check one pair when a small bet wins.', size: 'You bet one pair the wrong size in a crowd.' },
  [LC]: { call: 'You call bets with hands that are too weak.', raise: 'You call bets with hands that are too weak.' },
  [OF]: { fold: 'You fold when it\'s cheap to stay in.', call: 'You just call with hands worth a raise.', raise: 'You raise when a call is better.', size: 'Your raises are the wrong size.' },
  'club-post-big-hand-check': { check: 'You check your huge hands. Bet them.', bet: 'You bet huge hands when a check wins more.', size: 'You bet huge hands the wrong size.' },
  'club-post-river-call': { call: 'You pay off river bets with just one pair.', fold: 'You fold one pair when the river call is cheap.', raise: 'You raise the river with just one pair.', size: 'Your river raises are the wrong size.' },
  [OTHER]: { _: 'Your small mistakes add up.' },
};
export const HABIT_LINES = {
  'ft-draw': { [LC]: { call: 'You pay too much to chase a draw.', raise: 'You raise with only a draw. They call.' }, [OF]: { fold: 'You fold draws when the call is cheap.' } },
  'ft-nothing': { [LC]: { call: 'You call with no pair and no draw.', raise: 'You raise with nothing. They call.' } },
  'ft-weak-pair': { [LC]: { call: 'You call bets with a weak pair. Fold more.' }, [OF]: { fold: 'You fold a pair to small bets. Call those.' } },
  'ft-top-big': { [LC]: { call: 'You call big bets with just top pair.', raise: 'You raise big bets with just top pair.' }, [OF]: { fold: 'You fold top pair to big bets too often.', call: 'You just call with top pair. Raise it.' } },
  'ft-big-hand': { [OF]: { call: 'You just call with huge hands. Raise them.', fold: 'You fold huge hands. Stop that.', raise: 'You raise huge hands too soon. Just call.' } },
  'ft-raised': { [LC]: { call: 'You bet, I raise, you call with one pair.' }, [OF]: { fold: 'You bet, get raised, and fold too fast.' } },
  'ft-behind': { [LC]: { call: 'You call weak pairs with players behind you.' } },
  'station-flop': { 'club-post-no-bluff-station': { bet: 'You bluff the flop at a player who always calls.' } },
  'station-later': { 'club-post-no-bluff-station': { bet: 'You keep bluffing a player who always calls.' } },
};
// the most common leaks get a line of the rival's own
const OWN = {
  kim: { [OF + ':fold']: "You fold when it's cheap. I bet small, you leave. Fix that.", [LC + ':call']: 'You call with weak hands. I count on it. Fix that.' },
  bea: { [OF + ':fold']: 'I bet, you fold, every time. Even when it\'s cheap!', [LC + ':call']: 'You call me with junk! Even I bet real hands sometimes.' },
  al: { 'club-post-no-bluff-station:bet': "You bluff me. I don't fold. Why keep doing it?", [LC + ':call']: 'You call too much. And I should know!' },
  sam: { [LC + ':call']: 'I bet big with real hands. You call with weak ones.', 'club-post-river-call:call': 'I bet the river with real hands. You pay with one pair.' },
  carl: { 'club-post-fold-river:call': 'I bet the river, I have it. You pay me anyway.', [OF + ':fold']: "You fold when it's cheap. That's my job." },
};
const TAIL = { bea: 'More for me!', al: 'Works for me.', sam: 'Easy money.', carl: 'Hmph. I noticed.', kim: 'Fix that.' };
const INVITE = { bea: "Play me a few hands! I'll spot your weak side.", al: 'Come play. Then I can tell you what you do wrong.', sam: 'Play some hands first. Then I\'ll know your habits.', carl: "Haven't seen you play yet. Sit down.", kim: 'Play a few hands. I\'ll be watching.' };
const FIXED = { bea: 'Hey, you fixed one! Now I need a new trick.', al: 'Huh. You stopped doing that one.', sam: 'You fixed that? Okay, I noticed.', carl: 'Hmph. You fixed one. About time.', kim: 'You fixed one. Good. Now the next.' };

// which leak and action a sentence is: the stored words are the key (club-post-leaks.js), so this can never drift from the leak page
export function actOf(top) {
  if (!top) return null;
  for (const [h, H] of Object.entries(HABIT_WORDS)) for (const [act, w] of Object.entries((H.open || {})[top.id] || {})) if (w[0] === top.words) return { habit: h, act };
  const own = Object.entries(LEAK_ACT_WORDS[top.id] || {}).find(([, w]) => w === top.words);
  return own ? { habit: null, act: own[0] } : null;
}
// rival id + top leak ({id, words} or null) -> { text, leak, act, kind: 'leak' | 'invite' | 'fixed' }
export function rivalSays(rival, top, { fixed = false } = {}) {
  const who = TAIL[rival] ? rival : 'kim';
  if (fixed) return { text: FIXED[who], leak: null, act: null, kind: 'fixed' };
  if (!top) return { text: INVITE[who], leak: null, act: null, kind: 'invite' };
  const a = actOf(top) || { habit: null, act: null };
  const own = !a.habit && OWN[who][`${top.id}:${a.act}`];
  const line = a.habit ? ((HABIT_LINES[a.habit] || {})[top.id] || {})[a.act] : (LINES[top.id] || {})[a.act] || (LINES[top.id] || {})._;
  // a sentence with no line of its own is said as the leak page says it, never guessed
  const text = own || (line ? `${line} ${TAIL[who]}` : String(top.words).split(/(?<=\.)\s/)[0]);
  return { text, leak: top.id, act: a.act, kind: 'leak' };
}

#!/usr/bin/env node
// HEAL W2-CURRICULUM (R4): writes data/rules-curriculum.json, this lane's part of the rules registry (schema: W2-DECIDER,
// data/rules.json: id, says, worksWhen, stopsWhen, nextLayer, proof {kind, basis, proven}, stage). Rungs, lessons and Concepts
// cards quote these ids (js/rulebook.js). The rules marked owner W2-DECIDER are copies of its registry, kept as they are in the
// current file; on merge tools/heal/rebuild-all-data.js folds this file into data/rules.json and the DECIDER copy wins.
// Usage: node tools/build-rules-curriculum.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = path.join(ROOT, 'data/rules-curriculum.json');
const copies = JSON.parse(fs.readFileSync(FILE, 'utf8')).rules.filter(r => r.owner === 'W2-DECIDER');
const M = (basis, proven = true) => ({ kind: 'math', basis, proven });
const mine = [
  // ---- floor rungs ----
  { id: 'rung.hand-class', stage: 0, says: 'Name your hand with the board, in one of seven classes: nothing yet, a draw, a weak pair, one decent pair, a strong hand, a very strong hand, a monster.',
    worksWhen: 'Every hand on every street: read your two cards together with the board cards.',
    stopsWhen: 'The name is not the whole story: a pair that is good against one player can be behind when several players bet. A pair that only uses the board\'s pair is one pair, not two.',
    nextLayer: 'card:handaction', proof: M('The hand evaluator names the best five cards (js/handclass.js); counted, not estimated.') },
  { id: 'rung.position', stage: 0, says: 'Acting last after the flop is worth chips: you see what they do first.',
    worksWhen: 'After the flop, every street: the button acts last, then the cutoff, then the seats to its right. The blinds act first.',
    stopsWhen: 'Position does not make a weak hand strong: it lets you play a few more hands from late seats, not every hand.',
    nextLayer: 'card:position', proof: { kind: 'solver', basis: 'The 8-handed preflop solve plays about 1 hand in 10 from the first seat and about 4 in 10 from the button (data/preflop-8.bin).', proven: true } },
  { id: 'rung.outs', stage: 1, says: 'Count your outs, each card once. One card to come: outs x 2. Two cards and no more bets: outs x 4.',
    worksWhen: 'With a draw: a flush draw has 9 outs, an open-ended straight draw 8, a gutshot 4.',
    stopsWhen: 'Facing a bet on the flop you only buy one card for that price: use x 2, not x 4. An out that also gives him a better hand (a flush card when he could hold a bigger flush) is worth less.',
    nextLayer: 'card:equity', proof: M('Exact: outs / unseen cards per card to come; x 2 and x 4 are within 2 to 3 points of the exact count up to about 12 outs.') },
  { id: 'rung.whos-who', stage: 1, says: 'Name each player by what he does: how many hands he plays, and whether he bets or just calls.',
    worksWhen: 'After you have seen him play a few hands: plays many hands and calls = calling station; almost every hand, calling even big bets = big fish; many hands, betting and raising = maniac; some hands (3 to 5 in 10), calling more than betting = casual player; few or some hands, raising instead of calling = regular.',
    stopsWhen: 'A read from a few hands is a guess. When you are under 5 in 10 sure, play him as the table average: loose and passive.',
    nextLayer: 'read.unsure', proof: { kind: 'model', basis: 'The table model\'s five player types and its read from each action (js/bots.js, poolbr readsFor).', proven: true } },
  { id: 'rung.light-call', stage: 1, says: 'Facing a flop or turn bet: call when your chance to be best after the next card (outs x 2 for a draw, plus 3 outs for each of your cards above the board) beats the price, call / (pot + call); fold when it does not. A weak pair often does not, even against a small bet.',
    worksWhen: 'Against one or two passive players who bet with a pair or better, when you count only the next card.',
    stopsWhen: 'Against a calling station a big draw can call a little more: he pays you when you hit. A weak pair facing a big bet with more streets to come loses more later than the price shows.',
    nextLayer: 'price.later', proof: M('Counted for the next card against the hands that bet: a call pays when it wins more often than call / (pot + call). Later bets not included.') },
  { id: 'rung.pot-control', stage: 2, says: 'One middling pair: call small bets, fold big ones, never raise.',
    worksWhen: 'Against loose players: a small bet (about a third of the pot) comes from a wide range; a big bet from a passive player means two pair or better.',
    stopsWhen: 'Two pair or better is not one pair: it can raise for value. Against a maniac a big bet is wide too: call one decent pair (the maniac rung).',
    nextLayer: 'price.call', proof: { kind: 'math', basis: 'Counted for the next card against the hands that bet each size (data/floor-items.json pot-control pairs); the rung\'s simulated value does not clear zero yet.', proven: false } },
  { id: 'rung.stop-loss', stage: 0, says: 'Set a stop-loss before you sit down, and leave when you hit it or feel tilted.',
    worksWhen: 'Every session: decide the number (in buy-ins) before the first hand, not after a bad beat.',
    stopsWhen: 'A stop-loss caps a bad day; it does not fix bad play. Leaving while tilted matters more than the exact number.',
    nextLayer: 'card:ev', proof: { kind: 'rule', basis: 'Bankroll practice, not simulated here: losses grow fastest after a run of bad beats (tilt).', proven: false } },
  { id: 'rung.multiway-numbers', stage: 3, says: 'A bluff into several players needs all of them to fold: each one cuts your chance.',
    worksWhen: 'With two or more players to beat: if each folds half the time, two fold together 1 in 4, three 1 in 8.',
    stopsWhen: 'Players do not fold independently: when one calls, the others often fold behind. Value bets go the other way: more players, more chances to get paid.',
    nextLayer: 'multiway.strong-only', proof: M('Probability: the chance all N fold is the product of each one\'s fold chance; a bluff needs bet / (pot + bet).') },
  // ---- concept cards (B-253: every card that states a rule quotes one) ----
  { id: 'card.ev', stage: 1, says: 'Judge a choice by what it wins on average, not by this one hand.', worksWhen: 'Every decision with a price and a chance to win.',
    stopsWhen: 'EV is only as good as the guesses inside it: if your read of their hands or your chance to win is wrong, the EV is wrong too.', nextLayer: 'card:potodds', proof: M('EV = win chance x what you win - lose chance x what you lose.') },
  { id: 'card.equity', stage: 0, says: 'Your equity is your chance to win the pot from here, against the hands he could hold.', worksWhen: 'Any street, when you can say which hands he holds.',
    stopsWhen: 'It assumes the hand is played to the end with no more bets: a weak hand out of position wins less than its equity.', nextLayer: 'card:realize', proof: M('Counted: wins (ties half) over every hand he could hold and every card to come.') },
  { id: 'card.outs', stage: 1, says: 'Outs are the cards that make your hand best: x 2 per card to come for a rough win chance.', worksWhen: 'With a draw, against a made hand that will not improve much.',
    stopsWhen: 'Some outs are dirty: a card that makes your flush can also make him a full house or a bigger flush.', nextLayer: 'card:potodds', proof: M('outs / unseen cards per card to come.') },
  { id: 'card.potodds', stage: 1, says: 'Call when your chance to win is above call / (pot + call); fold when it is below.', worksWhen: 'On the river, or when no more bets are likely before showdown. Pot = everything in the middle, his bet included.',
    stopsWhen: 'It ignores the money still to come. You may win more later (implied odds), and out of position or with a weak hand you will not collect all your equity, so you need more than the number says.', nextLayer: 'card:implied', proof: M('A call breaks even when it wins call / (pot + call) of the time.') },
  { id: 'card.position', stage: 1, says: 'Play fewer hands from early seats and more from the button: acting last after the flop is worth chips.', worksWhen: 'Before the flop at a full table, and after the flop when you act last.',
    stopsWhen: 'The blinds act first after the flop in every hand, so they play fewer hands, not more, even though they already paid.', nextLayer: 'card:spr', proof: { kind: 'solver', basis: 'The 8-handed preflop solve opens about 10% from the first seat and about 46% from the button.', proven: true } },
  { id: 'card.playertypes', stage: 1, says: 'Adjust to the player: value-bet stations, call maniacs lighter, bluff only players who fold.', worksWhen: 'When your read on him is fairly sure (about 6 in 10 or better).',
    stopsWhen: 'A wrong read flips the answer: unsure, play him as the table average (loose and passive), and against thinking players use Balanced.', nextLayer: 'read.unsure', proof: { kind: 'model', basis: 'The table model\'s player types; best responses priced per type.', proven: true } },
  { id: 'card.handaction', stage: 2, says: 'How strong your hand is depends on who bets and how many players are in.', worksWhen: 'Every street: one pair is often best heads-up when checked to you, and often behind when a passive player bets big or three players stay in.',
    stopsWhen: 'Very strong hands (two pair of your own, a set, a straight) stay strong almost whatever the action; weak hands stay weak.', nextLayer: 'card:combos', proof: { kind: 'model', basis: 'Counted against the hands that bet or call this way (club-post items, equity counts).', proven: true } },
  { id: 'card.texture', stage: 2, says: 'Wet boards (suited, connected) help many hands: bet strong hands bigger, bluff less.', worksWhen: 'Flop and turn, when many draws are possible.',
    stopsWhen: 'On a dry board (rainbow, far apart) a small bet does the same job; and a draw that completes on the river changes who is ahead.', nextLayer: 'card:rangeadv', proof: { kind: 'solver', basis: 'Solver flop libraries bet larger and less often on wet boards (data/club-flop-lib).', proven: true } },
  { id: 'card.multiway', stage: 3, says: 'Multiway, bluffs need everyone to fold and defence is shared: bet strong hands, check the rest.', worksWhen: 'With three or more players in the pot.',
    stopsWhen: 'Players do not fold independently, and a very small bet can still take a pot nobody wants. Heads-up the four bet numbers apply as they are.', nextLayer: 'multiway.strong-only', proof: M('All fold = product of each one\'s fold chance; each defender carries only part of the defence.') },
  { id: 'card.mdf', stage: 3, says: 'Against a balanced bettor, keep pot / (pot + bet) of your hands to stop bluffs from profiting.', worksWhen: 'Against players who bluff about as often as the bet size allows.',
    stopsWhen: 'Against players who rarely bluff (most loose passive players), fold more than this; against maniacs, call more. It is a floor against good players, not a target.', nextLayer: 'fold.passive-big-bet', proof: M('MDF = pot / (pot + bet).') },
  { id: 'card.alpha', stage: 2, says: 'A pure bluff of B into pot P must work B / (P + B) of the time.', worksWhen: 'A bluff with no chance to win if called.',
    stopsWhen: 'Draws win some of the time when called, so they need fewer folds; and players who never fold make every bluff lose.', nextLayer: 'bluff.no-station', proof: M('alpha = bet / (pot + bet).') },
  { id: 'card.bluffshare', stage: 3, says: 'A balanced river bet holds bet / (pot + 2 x bet) bluffs.', worksWhen: 'Balanced play on the river with a polarized range.',
    stopsWhen: 'Loose passive players bluff far less than this, so the number tells you what Balanced does, not what your table does.', nextLayer: 'card:mdf', proof: M('Bluff share = bet / (pot + 2 x bet): it makes the caller indifferent.') },
  { id: 'card.implied', stage: 2, says: 'With a draw you can call below the price when you win a lot more after you hit.', worksWhen: 'Deep stacks, a hidden draw, and an opponent who pays off (a calling station).',
    stopsWhen: 'Obvious draws (three to a flush on board) get paid less, and short stacks leave nothing to win later.', nextLayer: 'card:realize', proof: M('Call when chance to hit x (pot + later winnings) > call.') },
  { id: 'card.realize', stage: 3, says: 'You only win part of your equity when you are out of position or your hand is weak.', worksWhen: 'Flop and turn, when more bets will come.',
    stopsWhen: 'All-in, or on the river, you win exactly your equity.', nextLayer: 'card:spr', proof: { kind: 'solver', basis: 'Solver EV / pot over equity by position and hand class.', proven: true } },
  { id: 'card.spr', stage: 3, says: 'Low stack-to-pot ratio: commit with top pair; high: one pair plays small pots.', worksWhen: 'Deciding how much to put in on the flop.',
    stopsWhen: 'Against players who call far too much, even one pair can build a big pot for value.', nextLayer: 'card:shape', proof: M('SPR = effective stack / pot on the flop.') },
  { id: 'card.combos', stage: 3, says: 'Count his possible hands by combos: pairs have 6, suited hands 4, offsuit 12.', worksWhen: 'Putting him on a range after the flop.',
    stopsWhen: 'Cards on the board and in your hand remove combos: a pair already on the board leaves only 3 combos of trips with one card.', nextLayer: 'card:blockers', proof: M('Counting card combinations.') },
  { id: 'card.blockers', stage: 4, says: 'Holding a card he needs makes his best hands less likely.', worksWhen: 'Choosing which hands to bluff or hero-call with on the river.',
    stopsWhen: 'A blocker changes only a few combos: it never turns a bad call into a good one by itself.', nextLayer: 'card:mixed', proof: M('Card removal counted by combos.') },
  { id: 'card.rangeadv', stage: 4, says: 'The player whose hands hit this board more often can bet more often.', worksWhen: 'Flop strategy, heads-up, against thinking players.',
    stopsWhen: 'Loose players do not track ranges: against them, bet your hand strength, not your range.', nextLayer: 'card:shape', proof: { kind: 'solver', basis: 'Solver flop libraries: betting frequency follows range and nut advantage.', proven: true } },
  { id: 'card.shape', stage: 4, says: 'Polarized ranges bet big; merged ranges bet small.', worksWhen: 'Choosing a size in Balanced play.',
    stopsWhen: 'Against calling stations, size by your own hand instead: strong big, thin small (size.by-strength).', nextLayer: 'size.by-strength', proof: { kind: 'solver', basis: 'Solver sizing by range shape.', proven: true } },
  { id: 'card.mixed', stage: 4, says: 'Balanced play mixes when two choices earn the same: either is fine.', worksWhen: 'In Balanced answers, when the solver splits between actions.',
    stopsWhen: 'Against a weak player one choice usually earns more: pick it, do not mix.', nextLayer: 'card:ev', proof: M('Indifference: equal EV makes any mix of the two equally good.') },
  { id: 'card.foldeq', stage: 2, says: 'A semi-bluff wins when he folds now or when you hit later.', worksWhen: 'Draws on the flop and turn against players who fold sometimes.',
    stopsWhen: 'Against calling stations there is little fold equity: check or call your draws and bet when you hit.', nextLayer: 'draw.semi-bluff', proof: M('EV = fold chance x pot + call chance x (equity x final pot - bet).') },
];
for (const r of mine) { r.owner = 'W2-CURRICULUM'; if (!r.nextLayer) throw r.id; }
const out = { v: 1, owner: 'HEAL W2-CURRICULUM part of the rules registry. Schema: W2-DECIDER (data/rules.json). Rules marked owner W2-DECIDER are copies of its WIP file (2026-12-09) so the curriculum can quote them before the merge; on merge, tools/heal/rebuild-all-data.js folds this file into data/rules.json and the DECIDER copy of a shared id wins.', rules: [...copies, ...mine] };
fs.writeFileSync(FILE, JSON.stringify(out, null, 1) + '\n');
console.log(`wrote ${FILE}: ${out.rules.length} rules (${copies.length} W2-DECIDER copies, ${mine.length} curriculum)`);

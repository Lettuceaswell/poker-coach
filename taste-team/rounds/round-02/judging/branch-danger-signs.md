# Branch: Danger signs

# next

## I-158 · Danger signs
**Danger Mark On The Raise** (next)
Pitch: The one move that kills top pair in a loose pool, a raise from a player who only ever calls, gets a red mark the first time it happens, and the counter (fold one pair) is taught exactly once.
The moment: Stage 1, Levi bets top pair into four callers and Cal, the station whose card says "calls everything, folds almost nothing", raises. For half a second a red mark flashes on Cal's bet chip before the buttons wake up, and a single card says "A caller raised. One pair folds here." From that hand on, every time a station raises into him, at the table, in Today, in review, the same red mark flashes, and by Stage 3 he finds he's folding before it lands.
Grows from: The bet chip on each seat ("6 / 80%" on BTN, 03-table-flop-facing-bet), the rival type tags (STATION, Cal's tip "Never bluff him") and the OUR READ pills (ROADMAP C: BB/100 lost to "calls a passive player's raise with one pair")
Borrowed from: Sekiro: the red perilous-attack kanji that flashes before a thrust, and the Mikiri counter taught once in the tutorial and then used for the rest of the game.
First slice: When a seat whose read is station or casual raises postflop and the hero holds one pair, flash a red mark on that chip and show the one-time counter card the first time only; count marks seen and folds after them in the ledger.

## I-205 · Danger signs
**The Word That Flips** (next)
Pitch: A top-pair spot's status word changes on screen when the hand changes it: "Alive" on the flop turns into "Dead" when a caller raises, and the red mark is that change.
The moment: Stage 1, Today replay of a four-caller pot: Levi's A-J on J-7-3 reads "Alive" in green over BET. On the next decision Cal, the station, raises. The word gets a red line through it, "Dead" drops in under it, and the one-time card says "A caller raised. Your pair just died." By Stage 2 he sees "Standoff" flip to "Dead" on a paired turn the same way, and he learns his spot by which events flip which word, not by how many rules he remembers.
Grows from: the NEXT TIME DO / BUT IF card on the Today reveal, the rival type tags (STATION, Cal's "Never bluff him"), and the per-action EV gap that sets the status word. The word is worked out again from the engine's own EVs at each decision. Nothing new is graded. Shown only in the app's own table and review, never during a real ClubWPT hand. (ROADMAP C: right-rate on one-pair multiway spots after a passive player's raise)
Borrowed from: I-200 + I-158
First slice: In hand replay for one-pair 3+ player pots, show the Stage 1 status word on each of his decisions. When it moves from Alive to Dead between two decisions and the event in between was a raise from a station or casual seat, draw the red strike and keep a count of flips seen in the ledger.

## I-215 · Danger signs
**The Colour Of The Door** (next)
Pitch: When a Stage 1 danger-sign fold is right, the reveal shows a small coloured door for the cases where that fold becomes wrong, coloured by the stage that will open it and naming the skill that opens it, so the exception is visible long before he can use it.
The moment: Levi folds top pair to Bea's raise and gets "Right". Under BUT IF there's a small amber hatch, shut: "Some of these are calls. Opens at Stage 3, with: who raised, and how big." He can't open it, but he knows it is there, and the first time an amber hatch lights up after his Stage 3 promotion he recognises it from across the room.
Grows from: the NEXT TIME card's DO / BUT IF lines and the amber "DEPENDS ON THE TABLE" mark that already sits on 40 fragile Ladder spots (ROADMAP C: danger-sign exceptions answered right at Stage 3)
Borrowed from: Metroid, door hatches whose colour tells you which weapon opens them before you own that weapon
First slice: A shut hatch line under BUT IF on the reveal of the two pooled signs (a caller raises, a lead into the field), amber for Stage 3, with one fixed sentence naming the opening skill.

# stretch

## I-209 · Danger signs
**The Mark Goes Quiet** (stretch)
Pitch: Two steps past the danger mark: at Stage 2 every mark carries the BB his fold saved, and at Stage 3 the mark stays hidden on half the station raises in Today so the app can check whether he still folds when nothing flashes.
The moment: Stage 2: the red mark on Cal's raise now leaves a small "+6.2 BB" on the chip after Levi folds, and the ledger line reads "Marks obeyed: 14, saved 61 BB." Stage 3: Dot raises his top pair, and nothing flashes. He folds anyway. That night the warm-up says "Folded 9 of 10 with no mark, 10 of 10 with it." When the two numbers match over 20 raises the mark is retired from his screens, and the only sign is one line on the stage's diploma: "Reads a caller's raise without help."
Grows from: the bet chip on each seat ("6 / 80%"), the STATION / casual OUR READ pills, the I-158 counter card and its ledger count. Which raises are hidden is decided by a coin frozen before the set starts. The grade is the same with or without the mark. (ROADMAP C: BB/100 lost to "calls a passive player's raise with one pair")
Borrowed from: I-158
First slice: In Stage 3 Today sets, hide the mark on a frozen half of station postflop raises against his one pair, and show marked and unmarked fold rates next to each other on the Leaks screen.

## I-211 · Danger signs
**Inked At The Bench** (stretch)
Pitch: The danger signs that kill top pair get a map: Stage 1 hands him a rough outline of the few signs with one counter each, and each time a sign fires at the table it's pencilled in, then inked with his own count and the pool's real numbers only after the session ends.
The moment: Levi finishes 40 minutes at the loose table and lands on Home's after-session moment. The danger map unrolls and three pencil pins from tonight darken into ink one at a time: "Turn lead into the field: met 4 times, you folded 3, the leader showed two pair or better in 11 of 14 pots like this." One corner, "the quiet player bets big on the river", is still rough coach's outline because he has never been there, and he wants to go.
Grows from: the after-session moment on Home and the Leaks "WHERE IT HAPPENED" hand list, plus the per-decision ledger in js/ledger.js that already stores each spot and its cost but never tells it as a place he has been (ROADMAP C: danger-sign spots answered right, Stage 1 to 3)
Borrowed from: Hollow Knight, Cornifer's bought map that is only an outline, and the rule that the map inks what you explored only when you rest at a bench
First slice: One map card on the after-session screen for the top-pair 4-way family: the two signs already in the pool (a caller raises, a lead into the field), each pin pencilled during play and inked after with "met N, right M" from the ledger.

## I-212 · Danger signs
**One Sign, Three Forms** (stretch)
Pitch: At Stage 3 the Stage 1 sign "someone leads into the field" evolves into different forms depending on the condition (who led, what card just came, how big the lead was), each with its own counter, while the Stage 1 counter stays the plain default.
The moment: Stage 3, Levi holds A-J on J-8-3 four-way and the turn brings the third heart; Sam, who checked the flop, leads big into everyone. The sign glows and changes shape on screen into its "flush card + big lead" form: "Fold one pair. This form was a made flush or better in 9 of 10 here." Two hands later Bea leads small on a blank turn and the same sign changes into a different form: "Maniac, small lead: call once."
Grows from: the "LOOK AT" and "OUR READ" pills on the Today spot (Sam "casual player 3 in 10", Bea "maniac") and the BUT IF line on the reveal, which today carries only one exception (ROADMAP C: danger-sign spots answered right at Stage 3)
Borrowed from: Pokémon, Eevee branching into a different evolution depending on the condition it meets (stone, friendship, time of day)
First slice: The lead sign only, with three forms keyed on two things the app already knows: leader's type from OUR READ and whether the turn completed a flush; one Today set that deals all three forms and one Stage 1 plain lead.

## I-213 · Danger signs
**The Door Behind The Raise** (stretch)
Pitch: Once Levi has folded top pair to a turn raise enough times, a door opens backward onto the flop of those same hands, where the raiser had already told him by calling a bet and a raise cold, and from then on that earlier sign shows on his flops too.
The moment: Stage 2, he folds A-Q on Q-9-5 to Cal's turn raise for the sixth time, right each time. The reveal adds a door marked "opens from this side now", he taps it, and the hand rewinds to the flop: Levi bet, Bea raised, and Cal called both bets cold. "This was the first sign. 7 of your 8 turn raises came after this." Next week, on a flop where a station cold-calls two bets, a small open door sits on Cal's chip before Levi acts on the turn.
Grows from: hand replay with grades and cost, the "Next time fold: one decent pair facing a big flop bet" line on the table, and the Danger Mark On The Raise item already in the pool, which marks only the moment the raise lands (ROADMAP C: BB lost per 100 top-pair multiway hands)
Borrowed from: Dark Souls, the door that "will not open from this side" until you reach the far side and kick it open, after which the shortcut back stays open for good
First slice: For the turn-raise sign only: after 5 right folds, the reveal offers a one-tap rewind to that hand's flop with the cold-call highlighted, and a count of how often the cold-call came first in his stored hands.

## I-214 · Danger signs
**The Frigate Hand** (stretch)
Pitch: The danger-signs lesson at Stage 1 opens with one hand played with full Stage 3 sight (every caller's hands shown, the real count of how often this sign is a monster in this pool, every exception lit), and then that sight is taken away, leaving only the one counter, so he knows what he is climbing back to.
The moment: A brand-new player gets top pair four-way and the table looks unlike anything he's seen: Cal's range glows across the felt, a small number floats over his raise ("two pair or better 83%"), and a gold line reads "Stage 3 players call here when Cal raises small on a paired board." He folds, it's right, and then the glow drains out of the room one piece at a time until only the red mark and "Fold one pair" are left. At each promotion, one piece comes back.
Grows from: the range grid and opponent range peek on the coach reveal, and the Ladder's rung 1 lesson (idea, worked example, fading drills), which today fades help but never shows the end state first (ROADMAP C: Stage 1 to 3 promotions on the top-pair family)
Borrowed from: Metroid Prime, the opening on the frigate where you play with the full suit and then lose it, so the climb is a recovery of things you have already held
First slice: One scripted top-pair four-way hand in the danger-signs rung with the range peek and pool count forced on, then a 3-second strip-away to the Stage 1 reveal; one "regained at Stage 2" line on promotion.

# leap

## I-164 · Danger signs
**Three Telegraphs** (leap)
Pitch: Postflop at a loose table, from Stage 1 to Stage 3, is re-cut as reading three telegraphs a passive pool gives when one pair is beaten (a caller raises, someone leads into the field, the quiet player bets big on the river), each with one counter, so the app becomes a telegraph reader, not a spot grader.
The moment: A player who has never thought about ranges sits down with top pair against four callers. Nothing flashes on the flop: bet. The turn, a fish who checked twice leads into everyone, and the screen gives him one beat: telegraph two. He folds, and at the end of the night the only number on the summary is "3 telegraphs, 3 read." At Stage 3 the same three telegraphs carry their truth rates and the rare spots where the counter is wrong.
Grows from: The OUR READ type pills (casual, big fish, maniac, station), the "Depends on the table" marks and the approved truth-rate rules, and the top leak "You call flop and turn bets with no pair and no draw" (ROADMAP C: Stage 1 to Stage 3 transfer: BB/100 vs passive aggression in multiway pots)
Borrowed from: Sekiro: perilous attacks come in only three kinds, each signalled by the same red kanji and each with one counter (Mikiri the thrust, jump the sweep, dodge the grab).
First slice: Tag every multiway decision in the ledger as telegraph 1/2/3 or none; show a telegraph count and read rate on the table's end-of-session line.

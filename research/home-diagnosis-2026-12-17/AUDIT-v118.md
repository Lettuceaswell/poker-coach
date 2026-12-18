# Dopamine audit of v118 (2026-12-17, /dopamine-audit; ROADMAP F.2, gauge v14-pull)

What was audited: one real loop on the returning-player fixture with ClubWPT on (Home → Chase Sam → 4 spots → Stop → end
screen), plus the timing and sound code (`js/road.js` playMoment, `js/sfx.js`, `js/drill-coach.js`, `js/club-lessons-ui.js` finish).
Screens at 390x844. Motion and sound are read from code, not felt (see "Needs a human").

**Core loop:** open Home → see Sam ahead → tap Chase Sam → answer spots → the number moves and Sam gets closer → come back.

## Verdict
Home now promises a game: a rival with a face, a distance ("76 to pass Sam"), a gold button with his face on it. The tap breaks the
promise. The session is the old black tool screen, Sam is never seen again, and the distance to him never moves where Levi can watch
it. The one real payoff (the rating moving, a rival passed) waits for the end of a 20-spot set and doesn't show at all on a set he
stops early or on spots he's seen before. So the strongest anticipation in the app (Sam, 76 points away) has no visible progress
and no payoff in the session it starts. The v118 sounds are on the right beats, but every right answer gets the same chime, and
Levi's iPhone gets no haptics (iOS Safari has no `navigator.vibrate`).

## Top three fixes
1. **Sam rides along: a chase strip in the session header** (mechanisms 3, 11, 6, 2).
   - Under the session title: Sam's face (28 px), "76 to pass", and a thin gold bar from the last passed rival to Sam.
   - On each **rated** reveal (a new spot; repeat spots don't move the rating, so the strip doesn't move either), the distance
     counts down from old to new (400 ms, ease-out) with the existing `tick` sound, pitch rising as the gap closes. A miss
     counts it back up in grey with no sound.
   - When the distance hits 0 mid-set: the strip flips gold and the `pass` fanfare plays, plus "Passed Sam" for 1.2 s, then the
     set goes on with the next rival in the strip. The full beat card stays at the set's end.
   - Earned: the numbers are the rating log's per-decision moves (`RT.since(S.i0)`); nothing new is computed.
   - Moves: v14-pull R1/K1 (the rival exists after the tap), L1.
2. **Every set ends on one hero moment, never a ledger** (mechanisms 9, 7, 5).
   - Now: "Stopped after 4 of 20", two tiles, a loss line, the misses list, and four stacked buttons, all at similar weight. On a
     stopped set or a set of repeat spots there's no road moment at all.
   - Fix, in priority order, show exactly one hero:
     1. a rival passed (the existing beat card);
     2. the Sam distance before → after ("76 → 61 to pass Sam", count-down 600 ms + `land`);
     3. "Fixed it" when he got right a spot he missed before (it's real, and it's the best thing that happened in this set);
     4. otherwise "2 right today" with the honest line "Spots you'd seen before: practice, the road doesn't move."
   - One primary button: **Keep chasing Sam (16 left)** when the set is unfinished, **Back to the road** when it's done.
     Play at the table, new set and leak card go under More.
   - Misses stay one tap away (they are the lesson), under the hero, not above it.
3. **iPhone senses: make the v118 beats reach his actual phone** (mechanism 6).
   - Haptics: iOS has no Vibration API. Safari 17.4+ plays the system haptic when an `<input type="checkbox" switch>` is
     toggled. A hidden switch clicked on `right`, `land` and `pass` would give his iPhone a tap. *Speculative: a known
     workaround, not an API; check it on the 17e before relying on it.*
   - Sound: WebAudio on iPhone follows the ring/silent switch. If his phone is on silent, he has never heard v118. Setting
     `navigator.audioSession.type = 'playback'` (Safari 16.4+) is meant to let it play anyway, but only while Sound is On in Settings.
     *Ask Levi first whether he heard anything.*

## Moment by moment
| Moment | Now | Mechanism at stake | Fix |
|---|---|---|---|
| Cold open, Home | the number counts up from last seen (900 ms), the marker rises; Sam has a red NEW tag | 1, 3: good when the rating moved; otherwise identical to last open | the "since last time" beat (planned step 3), only from real events |
| Tap Chase Sam | goes straight into spot 1 (one tap, good). The world switches from navy/gold to the black tool screen | 6 congruence, 2 anticipation | the chase strip (fix 1); a navy header on the session so the world carries over |
| Answering | 4 pill buttons, cards, the read | 12 agency: fine | none |
| Right reveal | green bar "Right +2.9 BB", "29 right · +239 BB today", two-note chime + 12 ms buzz (Android only) | 1 prediction error: same chime every time | scale it: repeat spot = soft tick; a new spot right = the chime; a spot missed before, now right = a 3-note rise (the "Fixed it" sound) |
| "+239 BB today" | a running sum of every right answer's gain vs the alternative, next to "Cost of misses 56.6 BB" on the end screen | 4 earned, 5 proportion | label it ("gained vs the other play") or drop the running sum; an inflated number teaches him to ignore numbers |
| Progress "1 of 20" | thin bar at the bottom | 11 goal gradient: present but long | a halfway beat at 10 (the bar pulses once, no sound) |
| Miss reveal | red, the price in BB, the rule | 4: honest and specific | keep |
| First right of the day | the flame lights on Home silently (`notePractice`) | missing ceremony | in the session: the flame flies to the header once with a soft `land` (first right of the day only) |
| Stop / set end | ledger + 4 buttons; no road moment on a stopped or repeat-only set | 9 peak-end, 7 pruning | fix 2 |
| Rival passed | beat face, defeat line, fanfare at 1.1 s, gold ribbon | 1, 5, 6: the best moment in the app | keep; also play it mid-set (fix 1) |
| Back on Home after a set | the button still reads "Chase Sam · Keep climbing" when today is done | 9, 10 | a "day complete" state on the button: the 5 pips full, "Next: Sam, 61 to go" |

## Missing moments
- **Sam getting closer during a session** (fix 1). The single biggest missing ceremony.
- **Day pips:** the first 5 new spots right each day, lit on the gold button (Levi said yes on 2026-12-17; not built).
- **A review cleared:** a spot he missed before, now right, gets the same weight as any right answer during the set.
- **The streak lighting** (fires silently today).
- **Day complete:** no end state on Home.

## Needs a human (feel)
- Did he hear any sound on his iPhone? (ring/silent switch; fix 3)
- Does the switch from the gold Home to the black session jar him, or does it read as "now it's work"?
- Chime volume and the tick's pitch climb; whether a mid-set pass fanfare is too much in the middle of thinking about a hand.
- A Dopamine Lab (each moment alone, with sliders) would settle these in one sitting; build only if he wants it.

## Shipped alongside (v119, Levi's two reports)
- **Home didn't fit on the iPhone 17e home-screen app.** Full-screen layers reach 80 px under the home bar (`html.ios-pwa .menu
  { bottom: -80px }`), and Home laid out on that extra 80 px, so its bottom row (Play / All tools) was off screen and the gold
  button sat under the home bar. Fix: `html.ios-pwa .home-face { min-height: calc(100% - 80px) }`. Checked at 390x844 with the
  17e's safe areas emulated (top 47, bottom 34): the bottom row now ends at 810, above the home bar.
- **Bea missing from the road.** `roadModel` kept only 2 "behind" stones and put fixed habits first; Home doesn't draw habits,
  so one fixed habit pushed Bea off. Passed rivals now keep their 2 slots (`tools/road-test.js`).

## Shipped (v121, 2026-12-17)
Fixes 1 (chase strip), 2 (one button at set end, counted-up head) and 3 (tap unlock, audioSession playback, switch haptic). Still to feel on the 17e: the haptic stand-in.

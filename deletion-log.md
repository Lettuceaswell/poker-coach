# Deletion log

What was taken out of Poker Coach, where its job went, and what would bring it back.
Rule: nothing comes back on a hunch. The trigger has to happen first. Old code is in git: `git show ef561544:<file>`.

## 2026-12-22: the four doors

Why: "nothing here is ever taken away" (tester swarm). "All tools" was the previous Home, still furnished, and about eight scoreboards competed.
Now: Home says one number, the rivals, the streak and one leak. "More" is four doors: My leak, My hands, Look it up, Settings.

| What | Cut or converted | Where its job is now | Bring it back if | Status |
|---|---|---|---|---|
| "All tools" screen (`#menuAll`, its back button, the test-only `#menu.legacy`) | cut | More (`#moreSheet`) | never; add a row to a door instead | gone |
| Climb strip, stage tile, "N of 7 leaks fixed", rung counter on Home | cut | rivals road on Home; fixed leaks on Am I winning? | Levi asks what stage he is on | gone |
| Old hero button, start card, first-run cards (`#clubHome`, `#sixClimb`) | cut | the gold button on the road | the gold button stops covering a first visit | gone |
| Leak tile on the old home | converted | the rival's speech bubble on Home, and My leak | never | converted |
| Table Rating card on the old home | cut | the number at the top of Home; the graph on Am I winning? | never | gone |
| Win-rate line on the Play tile | cut | Am I winning? | never | gone |
| Today tile (`#modeToday`) | cut, duplicate | the gold button starts the same set | never | gone |
| Quick 2 minutes tile | converted | quiet row on My leak | he stops doing full sets | converted |
| One-tap club warm-up (`#modeClubWarmup`) and its "refresher" item | cut, duplicate | Warm up for a real game (`#modeWarm`) on My leak | he uses Warm up and says the setup is in the way | gone |
| Weekly test tile | converted | a button on Am I winning?; the arena on Home when the test is what is left | tests get skipped two weeks running | converted |
| Trend strip on the old home (`#menuTrend`) | cut, duplicate | Am I winning? | never | gone |
| Ladder, Quiz, Analysis, Lab, Report, Export | converted | Look it up > Expert tools | one is opened most weeks: move that one up to Look it up | converted |
| Orbit review card on Home | converted | My hands | never | converted |
| Settings gear on Home | converted | More > Settings | never | converted |
| Every count of owed work: "due today", "still due", "waiting", "days to catch up", "comes back tomorrow" (`backlogLine`, `leftLine`, `dueLine`, `nextDueText`, `comeBackTomorrow`, `#dueSub`, `#todayDue`) | cut | nowhere. The schedule itself is unchanged: missed spots still come back | never | gone |
| Session end: set score line, one-button comparison, BB saved, served text, extra buttons, best and worst move lines | cut | one rating moment, Fixed it, one leak line, the misses folded, one gold button | he asks why the rating moved: put the best move back in the fold | gone |
| Placement result printed a second time | cut | said once on the road moment | never | gone |
| The old rating moment, home rating card and spark line in `js/rating-ui.js` | cut | `js/road.js` moment; the history graph | never | gone |
| Progress mini on the desktop table rail | cut, duplicate | My leak card on the same rail | never | gone |
| The CSS that only served these (about 20 KB, 238 rules cut or trimmed) for the above | cut | nowhere | never | gone |

Kept on purpose: the desktop console still has its "Am I winning?" tile, because the frozen v17 checks require five questions there. The phone has one screen for that question.

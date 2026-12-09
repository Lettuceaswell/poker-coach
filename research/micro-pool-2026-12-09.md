# Micro-stakes pool research (2026-12-09)

Scope: real-money online NLHE micro stakes (NL2–NL25), plus ClubWPT Gold. The job is to replace ASSUMPTION/UNVERIFIED bands in `tools/score/v7/POOL.md`, `tools/score/v8/POOL.md` and `tools/score/v8/claims.md` with sourced numbers.
Confidence levels:
- **HIGH**: a database study that states its sample.
- **MED**: a credible coach or vendor stat with no sample, or a vendor database that doesn't disclose its sources.
- **LOW**: a forum post, an anecdote or an SEO page.

Every number below was read from the source page on 2026-12-09 unless marked otherwise.

## 1. Plain-words summary
1. No published database splits postflop stats by archetype (fish, station, maniac) at micro stakes. Every per-archetype postflop number we use is still a heuristic.
2. pokermda's figures are confirmed exactly: fish 35.9/19.7, big fish 55.5/19.1, NL10 VPIP 28.2%, fish fold to a 3-bet 41.9%, big fish 29.3%. These are 6-max, from 360M hands. In pokermda's terms, "fish" means VPIP 30–45 and "casual" means VPIP under 30. Neither label means loose-passive or calling station.
3. Online micro 6-max isn't as limp-heavy as our band: limp is 5.4% at NL10 (pokermda). It's only live and very soft rooms where 12–25% open-limp is plausible, and none of that is measured.
4. Micro regs fold *less* to flop c-bets than our reg band says: 41.9% (GG NL10–50, regs heads-up, 3.2M spots). They also fold more as bets get bigger. On the river they fold 49.7% to a half-pot bet and 73.3% to a 175% overbet.
5. River raises are rare. Regs raise 3.7% when facing a third barrel (n=90,806). Nobody publishes the value/bluff split of micro river raises, so "river raise = nuts" stays folk wisdom.
6. Under-bluffing rivers is measured only at high stakes (Upswing, NL500+ regs). Their heads-up river bets hold about 12–25% weak hands, against 18–37% at GTO. Multiway, a half-pot river bet is about 9% bluffs against 25% at GTO. No micro-rec number exists.
7. Fish aren't less aggressive on the river by AFQ. pokermda river AFQ is fish 52.1%, big fish 55.3% and reg 49.7%. That works against our "passive river aggression ≤ 25" premise, though the two measures define the stat differently (see section 3).
8. Everyone c-bets less in multiway pots: 71.7% heads-up against 59.6% multiway at $0.10/$0.25, over 21M hands. Fish donk-lead flops about 14% of the time, regs 2.5%.
9. ClubWPT Gold's rake caps are 4–6 BB at 5+ players for 0.02/0.05 through 0.50/1, and 3 BB or less heads-up. Our 8 BB cap is too high at every stake except 0.01/0.02.
10. An unresolved structural fact: one review says every ClubWPT table has an ante and straddle, while another says straddles are optional. Levi can settle it by looking at his lobby.

## 2. Evidence table
| stat | value | archetype | stake / format | sample | source | quote | conf |
|---|---|---|---|---|---|---|---|
| VPIP / PFR | 25.5 / 20.2 | reg | NL10–NL2000+ online 6-max, 8 rooms | 360M hands, 1.04M players | https://pokermda.com/mass-data-analysis-nlh | reg = "VPIP 20-30%, PFR 15-25% … limp up to 3%" | HIGH |
| VPIP / PFR | 24.3 / 16.6 | "casual" (non-reg, VPIP<30) | same | same | same | Casual = VPIP under 30% | HIGH |
| VPIP / PFR | 35.9 / 19.7 | fish (VPIP 30–45) | same | same | same | Fish 35.9 / 19.7 | HIGH |
| VPIP / PFR | 55.5 / 19.1 | big fish (VPIP ≥45) | same | same | same | "Big Fish play 56% of hands and fold to a 3-bet only 29%" | HIGH |
| Fold to 3-bet | reg 57.0, casual 48.4, fish 41.9, big fish 29.3, all 51.0 | by type | same | same | same | (table) | HIGH |
| River AFQ (bet+raise)/(bet+raise+call+fold) | reg 49.7, casual 47.7, fish 52.1, big fish 55.3 | by type | same | same | same | (table) | HIGH |
| Pool VPIP / PFR / 3-bet / F3B / limp | 28.2 / 17.6 / 7.3 / 46.8 / 5.4 | pool | NL10 6-max | (part of 360M) | same | "limp 5.4% at NL10, 2.1% at NL1000" | HIGH |
| Same, NL25 | 28.2 / 18.1 / 7.7 / 49.2 / 5.0 | pool | NL25 6-max | same | same | (table) | HIGH |
| Share of hands by type | reg 36.1, casual 38.0, fish 17.6, big fish 7.9 | mix | NL10 6-max | same | same | (table) | HIGH |
| VPIP / PFR | ~26 / ~14 | pool | Ignition NL5, about 6 years old | 15k hands | https://www.runitonce.com/nlhe/ignition-0205-5nl-population-report/ | "Average VPIP/PFR is around 26/14." | LOW |
| Fold to 3-bet | ~30 | pool | Ignition NL5 | 15k hands | same | "folding only around 30% on average to 3Bet" | LOW |
| VPIP | 37 | pool | live Vegas $1/$2 | 4 card rooms, no hand count | https://www.pokernews.com/strategy/donkey-poker-do-you-play-too-many-hands-27182.htm | average $1/$2 player VPIP of 37%, against 22% at NL100 online | MED |
| Multiway flop share | heads-up 45, 3-way 24, 4+ way 31 (55% multiway) | from a TAG hero's seat | live $2/5–$100/200 | ~500k hands, 242 players | https://hand2note.com/Blog/Databases/online-vs-live-poker-insights | "2 players 45% … 3 players 24% … 4+ 31%" | HIGH (live, not online) |
| Straddle / ante prevalence | straddle 85% at lower stakes; no ante 60% | live tables | live | same | same | (text) | MED |
| Flop c-bet, heads-up / multiway | 71.7 / 59.6 | pool | $0.10/$0.25 online, site not named | 1.50M c-bet opportunities (21M hands total) | https://www.pokrshark.com/research/c-bet-frequency-by-stake/ | "Multiway c-bet frequency at micros is 59.6%" | HIGH |
| Double / triple barrel | 54.5 / 60.5 | pool | $0.10/$0.25 | same | same | (table) | HIGH |
| Flop c-bet SRP | 58.2 | regs, heads-up | GG NL10–50 | 6,889,103 flops | https://gtokiller.com/population-report/gg-nl10-50/ | "the preflop aggressor bets 58.2% of the time" | MED-HIGH (vendor, sources undisclosed) |
| Fold to flop c-bet | 41.9 (call 50, raise 8) | regs, heads-up | GG NL10–50 | 3,175,480 | same | "folds 41.9%, calls 50% and raises 8%" | MED-HIGH |
| Fold to c-bet by size | 39.3 vs 1/3 pot; 46.0 vs 1/2 pot | regs | GG NL10–50 | subset | same | "Against a third-pot bet the fold rate is 39.3%" | MED-HIGH |
| Fold to c-bet on K84r, 1/3 pot | pool 35 vs GTO 23 | regs, SB vs BB | GG NL10–50 | not stated | https://gtokiller.com/blog/cbet-overfold-exploit/ | "the pool folds twelve points more than GTO" | MED |
| Flop raise vs c-bet by texture | 13.1 low connected, 11.4 low unconnected, 5.1 A-high Broadway | regs | GG NL10–50 | 99k / 235k / 358k | gg-nl10-50 report | (texture table) | MED-HIGH |
| Donk bet (flop) | 2.5 | regs | GG NL10–50 | 4,596,950 | same | "betting into the aggressor only 2.5%" | MED-HIGH |
| Fold to turn barrel | 47.5 overall; 40.1 vs 1/2 pot, 49.9 vs 80%, 68.3 vs 175% | regs | GG NL10–50 | 588,083 | same | "Facing a second barrel … folds 47.5%" | MED-HIGH |
| River third barrel (bettor) | 47.2 | regs | GG NL10–50 | 247,385 | same | "bets the river 47.2% of the time" | MED-HIGH |
| Fold to river third barrel | 56.5 (call 39.8, **raise 3.7**) | regs | GG NL10–50 | 90,806 | same | "folds 56.5% … calls 39.8% and raises 3.7%" | MED-HIGH |
| Fold to river bet by size | 49.7 vs 1/2 pot, 57.9 vs 80%, 73.3 vs 175% (n=5,931) | regs | GG NL10–50 | 90,806 | same | (response table) | MED-HIGH |
| Fold to river triple barrel | 59.42 (54.7 at 50% pot … 70.6 at 175%) | pool | GG NL100–200, BTN vs BB | 18,639 | https://gtokiller.com/blog/river-triple-barrel-overfold/ | "11,139 folds out of 18,639 opportunities" | MED |
| Fold to third barrel | 56 | low-WTSD (<20%) players who called the flop and turn | "micro-stakes", site not named | not stated | https://hand2note.com/Blog/Features/when-and-how-to-bluff-at-micro-stakes | "these players fold to a third barrel 56% of the time" | MED |
| Fold to a bet after a missed c-bet (IP stab) | 61 | pool | micro | not stated | same | "opponents fold to a bet 61% of the time" | MED |
| Fish flop donk bet | 14 (47% of them weak hands) | fish (VPIP-PFR gap ≥11, ≥500 hands) | stake not stated | player count not stated | https://poker-smartev.com/en/hand2note4-fishdonkbet/ | "fish is donkbetting 14% with 47% of weak hands" | MED |
| Fish river lead after check-call, check-call | ~30% weak hands (derived) | fish | same | same | same | "7% less of weak hands" than the triple donk line (37%) | MED |
| Fish overbet donks | 28–37% weak hands | fish | same | same | same | "37% of weak hands on all overbets" | MED |
| River bet weak-hand share against GTO, heads-up river after a multiway flop | 12/16/19/22/25 against GTO 18/25/30/33/37 (10–39% … overbet sizes) | regs | NL500–NL10000 online, 2025 | not stated | https://upswingpoker.com/3-cash-game-exploits-regs-backed-by-data/ | (text) | MED (high stakes, not micro) |
| River bet weak-hand share against GTO, multiway river | block 7 vs 18; 1/2 pot 9 vs 25; pot 29 vs 33 | regs | same | not stated | same | (text) | MED (high stakes) |
| Low-stakes turn probe range | ~56% unmade hands (over-bluffed) | pool | "low stakes" | not stated | https://blog.gtowizard.com/calling-down-the-over-bluffed-lines-in-lower-limits/ | "~56% unmade hands" | MED |
| Pool fold to c-bet | 48 | pool | NL25, older | not stated | 2+2 "Population Tendencies and Exploits" thread (blocked to the fetcher; seen only in a search snippet) | "doesn't fold enough to c-bets: 48% fold" | LOW |
| Station heuristic | VPIP>35, PFR<10, WTSD>32, fold to flop c-bet <40 | station definition | n/a | none | 2+2 "Classifying Different Player Types" (search snippet only) | (heuristic) | LOW |
| WTSD, regs | 27–32 | reg | n/a | none | https://hand2note.com/Blog/Features/essential-postflop-stats | "For regular players, this stat usually ranges from 27% to 32%." | MED (no data) |
| River raise = value | "calling the river raise is a significant error at NL10" | pool | NL10 | 1 hand | https://railbird.gg/public-hand/10238868 (search snippet) | (text) | LOW |

Not found anywhere, despite extended searches: per-archetype fold to c-bet, WTSD or W$SD with a sample; the value/bluff split of micro river raises or check-raises; any NL2/NL5 postflop database; the online multiway-flop share; over-limp rate; cold-call %; fold-to-bet by size for recs specifically; limped-pot behaviour.

## 3. Against our current bands

### v7 / v8 preflop
| band | verdict | evidence |
|---|---|---|
| Seat mix: fish 36/20, big fish 55/19 | **CONFIRMED** (35.9/19.7, 55.5/19.1) | pokermda, HIGH. **Caveat:** pokermda's fish is defined by VPIP alone (30–45). It isn't a "calling station", so reusing the label for `fish` = station is our own mapping. |
| Seat mix: casual 30/9 "loose-passive" | **CONTRADICTED / unsourced** | pokermda's "casual" is 24.3/16.6 (VPIP under 30, not passive). No source gives a 30/9 archetype. |
| Seat mix: reg 22/17 | close; pokermda reg is 25.5/20.2 (6-max) | HIGH. 8-max would run slightly tighter, so 22/17 is defensible. |
| Seat mix weights (reg .15, casual .30, fish .30, bigfish .15, maniac .10) | **STILL UNSOURCED** | Only reference: NL10 share of hands is reg 36, casual 38, fish 18, big fish 8 (pokermda). ClubWPT is claimed softer but publishes no numbers. Maniac share isn't found anywhere. |
| VPIP 32–40 | **STILL UNSOURCED** for ClubWPT; bracketed | Online NL10 6-max is 28.2 (below the band); live Vegas $1/$2 is 37 (inside). The band is a bet that ClubWPT plays like live. |
| PFR 12–18 | **CONFIRMED (weak)** | NL10 17.6 (HIGH, 6-max); Ignition NL5 ~14 (LOW). |
| Open-limp 12–25 | **CONTRADICTED for regulated online micro** | NL10 limp 5.4% (pokermda; its denominator may differ). The only higher figure ("30–50% of entries by limping") is an unsourced SEO page. Still unsourced for ClubWPT. |
| Multiway flops 40–60 | **STILL UNSOURCED online**; live analogue supports it | Live hero sample: 55% of flops multiway (Hand2Note, ~500k hands, $2/5+). No online micro figure found. |
| Fish fold to 3-bet 30–45 | **CONFIRMED** | fish 41.9, big fish 29.3, so the pooled figure is about 38 (pokermda, HIGH). Ignition NL5 pool ~30 (LOW). |
| Passive river aggression ≤25 | **CONTRADICTED in premise, not directly comparable** | pokermda river AFQ: fish 52.1, big fish 55.3, casual 47.7, reg 49.7. Fish are not less aggressive on the river than regs. Our stat (`tools/pool-stats.js` and `postflop-stats.js`) is raise-type actions over *all* river actions, checks included, while AFQ leaves checks out, so the two numbers can't be equated. The ordering, though, says passive types shouldn't be modelled as clearly less river-aggressive than regs. |

### v8 postflop
| band | verdict | evidence |
|---|---|---|
| Fold to flop c-bet, reg 45–65 | **CONTRADICTED (too high)** | GG NL10–50 regs heads-up: 41.9% overall (n=3.18M), 39.3 vs 1/3 pot, 46.0 vs 1/2 pot. A band of about 36–50 fits. A 2+2 NL25 pool figure of 48 (LOW) also sits at the low end. |
| Fold to flop c-bet, casual 35–55 | **STILL UNSOURCED** | No rec split found. |
| Fold to flop c-bet, fish 20–40 | **STILL UNSOURCED** (consistent with heuristics) | The 2+2 station heuristic is under 40 (LOW); one Hand2Note single-player example is ~33. |
| Fold to flop c-bet, bigfish 15–35 | **STILL UNSOURCED** | — |
| Fold to flop c-bet, maniac 25–45 | **STILL UNSOURCED** | — |
| WTSD table 28–38 | **STILL UNSOURCED, and the cited source is wrong** | The pokermda page has **no WTSD at all**, so "pokermda NL10 WTSD ~27–30%" can't be traced to it. |
| WTSD reg 24–32 | **CONSISTENT with coach guidance** (Hand2Note 27–32, no data) | MED |
| WTSD casual / fish / bigfish / maniac | **STILL UNSOURCED** | Heuristic only: a station is anything above 32–35. One fish line (check-call, donk, donk) shows 51% WTSD (Smart EV), but that's specific to the line. |
| River raise freq, passive types 1–8 | **STILL UNSOURCED for recs**; the reg analogue fits | Regs facing a third barrel raise 3.7% (n=90,806, GG NL10–50). |
| Turn aggression (unscored) | Data now exists for regs | Turn barrel 49.1%; fold to turn barrel 47.5% (by size 40.1 / 49.9 / 68.3). Recs: not found. |

### Claims C1–C8
| claim | verdict | evidence |
|---|---|---|
| C1 bet thinner for value vs a station | **STILL UNSOURCED (population)**; theory and coach consensus agree | No published station calling range by hand class. Smart EV fish data only shows they lead with weak hands. |
| C2 bluff less vs a station | **STILL UNSOURCED numerically**; true by definition of a low fold rate | The measured pool is regs, who *overfold*: 56.5% to a third barrel, 73.3% to a 175% overbet. Bluffing regs and passive low-WTSD players pays (Hand2Note: 56% fold to a third barrel). |
| C3 fold medium hands vs a passive river raise | **STILL UNSOURCED** (direction plausible) | River raises are rare (3.7% for regs). The value-heavy claim rests on anecdotes (railbird NL10, pokernewsdaily, BlackRain79). No value/bluff split for raises exists. Upswing shows high-stakes regs under-bluff river *bets*, not raises. |
| C4 call down wider vs a maniac | **STILL UNSOURCED** | Theory only. The GTO Wizard "low limits" article says wide-range lines are over-bluffed at low stakes (~56% unmade in turn probes), which is indirect support. |
| C5 c-bet less multiway than heads-up | **CONFIRMED as what players do** | 71.7 against 59.6 at $0.10/$0.25; 69.2 against 55.6 overall (21M hands). This is population behaviour; it agrees with solver theory but doesn't prove hero's best response. |
| C6 value-bet bigger vs a station | **STILL UNSOURCED** | No rec fold-by-size data. Regs fold much more as size rises (river 49.7 → 73.3), which argues the opposite against regs. |
| C7 fold more to a passive turn + river barrel | **STILL UNSOURCED for micro recs**; partial support from high stakes | Upswing NL500+: heads-up river bets 12–25% weak against GTO 18–37%; multiway half pot 9 against 25. A Smart EV fish river lead (check-call, check-call, donk) is ~30% weak hands, which is *not* clearly under-bluffed for a half-pot bet. Mixed. |
| C8 check one-pair hands more multiway | **STILL UNSOURCED** (theory) | Population c-bets 12 points less multiway (pokrshark). There's no source for one-pair turn behaviour. |

## 4. ClubWPT Gold facts
- **Rake rate:** sources disagree.
  - The operator's last published table (archived 2025-08-13, page since deleted) says **4%** flat. It's quoted at https://crush-cards.com/guides/clubwpt-gold-rake-structure/, and PokerCoaching (updated 2026-10-05, https://pokercoaching.com/poker-sites/clubwpt-gold-review/) and Pokerfuse (2025-03-17, https://pokerfuse.com/news/poker-room-news/221960-why-clubs-poker-better-choice-clubwpt-gold-most/) repeat it.
  - WorldPokerDeals (checked 2026-11-13, https://worldpokerdeals.com/rakeback-deals/clubwpt-gold-review) says **"5% through 0.50/1 and 4% from 1/2"**. A player report of 2026-04-16 (via CrushCards, unverified) agrees.
  - Verdict: 5% at micro is the more recent claim, but it isn't confirmed from a primary source. MED.
- **Caps, 5+ players** (operator table / WPD), with the BB equivalent:

| stake | cap | in BB |
|---|---|---|
| 0.01/0.02 | 0.40 (WPD only) | 20 |
| 0.02/0.05 | 0.30 | 6 |
| 0.05/0.10 | 0.60 | 6 |
| 0.10/0.20 | 1.20 | 6 |
| 0.20/0.50 | 2 | 4 |
| 0.50/1 | 4 | 4 |
| 1/2 | 6 or 8 | 3–4 |
| 2/4 | 7–8 | ~2 |
| 5/10 | 10–20 | |

- **Caps, heads-up:** 3 BB at 0.02/0.05 through 0.50/1. The 3–4 handed caps equal the heads-up caps at micro.
- **Our model (5% cap 8 BB) overstates the cap at every stake except 0.01/0.02.** A cap of 6 BB at 5+ players matches 0.02–0.20, and 4 BB matches 0.20/0.50–0.50/1.
- **No-flop-no-drop:** not published.
- **Stakes:** 0.02/0.05 (or 0.01/0.02 per WPD) up to 25/50 Chips. Per the operator table, 3/6, 10/20 and 25/50 are heads-up only.
- **Table sizes:** 8-max ring, plus 6-max and heads-up. No 9-max.
- **Buy-in:** 50–200 BB (WPD, single source).
- **Ante and straddle:** WPD (May 2025, read only through a search summary) says all tables have an ante and straddle. Pokerfuse says "Players can post straddles". CrushCards calls it unresolved. **Levi should check his lobby.** A mandatory ante plus straddle would change preflop ranges and pot sizes a lot.
- **Multi-tabling:** added 2025-05-07 on the downloadable client; the max is likely 4 and mobile stays single-table (https://www.pokerlistings.com/news/clubwpt-gold-is-adding-multi-tabling-and-not-everyones-happy-about-it). Players expected it to make the games "def reduce the softness". Expect a growing reg share.
- **Softness:**
  - PokerCoaching (2026-10): "the competition is extremely soft, reminiscent of the games from ten years ago".
  - Pokerfuse (2025-03): "ClubWPT Gold is a fair bit softer" than Clubs Poker.
  - WPD: players "working on their game rather than grinding it".
  - No published VPIP or pool stats; HUDs are banned and there's no hand-history export.
- **Rakeback:** none.
- **Other sweepstakes sites:**
  - Global Poker: 5% rake with stake- and player-count caps (exact caps unverified).
  - Clubs Poker: 5% with low caps (0.75 SC at 0.01/0.02, 3.5 at 1/2), multi-tabling up to 12 (Pokerfuse 2025-03).
  - No softness data compares the sites.

## 5. Gaps
- Per-archetype postflop stats with a sample: fold to c-bet, WTSD, W$SD, fold to turn and river, by bet size. Every rec band in v8 rests on these, and none is published. The only fix is Levi's own logged hands, or a tracker study on a site that allows HUDs.
- The value/bluff split of river raises and check-raises at micro stakes. Not found. C3's "river raise = nuts" is folk wisdom with one directional high-stakes study (Upswing, bets only).
- The open-limp, over-limp and cold-call rate in a soft 8-max online pool. Only 6-max NL10 limp (5.4%) exists.
- The online multiway-flop share. Only a live figure (55%) exists.
- Recs' fold rate by bet size, which would test "recs call big bets too much" against "recs fold to small bets".
- NL2/NL5-specific database numbers: only Ignition NL5 with 15k hands (LOW).
- The ClubWPT ante/straddle structure and the current rake rate at micro stakes.
- Caveat on GTOkiller: it's a vendor that says outright it doesn't disclose its sample composition, and its NL10–50 report covers **regs heads-up only**; recreational players and multiway pots are excluded.

# Vibe contest brief (shared by all ten contestants)

Levi's Poker Coach (a plain-JS phone PWA, black, built on a reference poker app he likes) is getting a visual identity contest. Ten "vibes" fight for the default look. You are one contestant. Your worktree is yours alone; never touch another worktree or ~/Projects/poker-coach.

## Who it's for
Levi: a recreational NLHE player who wants to become a top player. He plays on ClubWPT Gold, mostly on his iPhone 17e (390x844 CSS px, notch, home bar). What he opens the app for: play a few hands, a fun lesson, and find out why he's losing. He's "not there to look at data." He hates clutter, emojis and costume-y theming. He loved: the black reference-app table, position labels instead of avatars, swipe up to fold, a position ripple, chips flying to the pot, gold winner moments.

## Hard rules (break one and you're disqualified)
1. **CSS and local assets only.** Put your vibe in `css/vibe.css`, linked from index.html right after style.css (one added `<link>` line). You may add local font files under `fonts/` (OFL-licensed only; download them now if you need them, record the license and source in `fonts/LICENSES.md`, and add them to the FILES list in sw.js). No runtime network requests, no CDN. No JS changes, except that a vibe needing one tiny class hook may add at most 15 lines in total. Never change behaviour.
2. **Colour meanings are fixed.** Green means the coach's pick, plus grade chips and +BB results in review panels, and nothing else. Turn cues are white (or your vibe's neutral highlight; never green). Winners are gold. Mistakes and losses are red. You may pick your own shades of green, gold and red.
3. **Legibility floor.** Text at least 13 px. Tap targets at least 44 px. WCAG AA contrast for text. Nothing clipped at 390x844, 430x932 or 360x740. Cards readable at a glance: rank big, suit clear, the 4-colour deck option still works.
4. **No emojis, no mascots, no costume theming** (no Viking, no Wild West, no casino kitsch with dice and slot machines).
5. **Keep the table layout logic.** Seats, chips and card backs are positioned by JS from real rectangles. Restyle them; don't fight the positioning.
6. **Tests must pass:**
   - `node tools/legib-chips.js`
   - `node tools/pt-table-check.js`
   - `node tools/run6-drill-layout-test.js`
   - `node tools/score/v2/app-score-v2.js --no-v1 --only legibility` (report the number; main reads ~19.7/20)

## How you'll be judged
After you finish, `/home/lettuceaswell/Projects/poker-vibes/shots.sh <your worktree> /home/lettuceaswell/Projects/poker-vibes/judge/<your letter>` takes the same 19 screenshots of every contestant: home, table preflop/flop/result, raise sheet, coach and Why card, orbit review, leaks, progress, drill and drill reveal, quiz, Today, ladder, leak closed. Run it yourself as often as you like and look at the PNGs. Judges see only the screenshots, without your name or letter.

Judging, 100 points:
- **Would he open it every day?** (25) Does it feel like a premium poker app, and make a few hands feel exciting?
- **Table at a glance** (20): whose turn, what to call, the pot, his cards, the board, readable in half a second.
- **Learning screens** (20): drill reveal, Why card, leaks, Today. Scannable, calm, clear hierarchy, not a wall of text.
- **Reward moments** (10): winners, leak closed, the drill reward feel earned and exciting.
- **Coherence and craft** (15): one consistent system of type, spacing, shapes and motion; nothing looks unfinished.
- **Distinctiveness** (10): a clear identity rather than a generic dark app.

## Process
1. Read css/style.css, index.html, and the shots from the current look in `/home/lettuceaswell/Projects/poker-vibes/judge/zero/` (when present).
2. Design your vibe's system first (palette with hex values, type scale, radius and shape language, depth, motion), and write it at the top of css/vibe.css as a comment.
3. Build it, take the judge shots, look at every one, and fix what's ugly. Iterate at least 3 times on the shots.
4. Run the tests in rule 6.
5. Commit on your branch.
6. Finish with a short report:
   - your vibe in one sentence;
   - the palette;
   - the best 3 screens, by file name;
   - the test results;
   - the legibility score;
   - anything you couldn't make work.

**CPU:** another heavy overnight job is running. Prefix browser and test commands with `nice -n 10`. Don't start solvers.

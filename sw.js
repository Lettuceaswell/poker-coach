// Network-first so pushes show up right away; cache keeps it playable offline.
const CACHE = 'poker-coach-v189';
const FILES = ['./', 'index.html', 'css/style.css', 'fonts/Inter-latin.woff2', 'fonts/Nunito-latin.woff2', 'js/sfx.js', 'js/bet-drag.js', 'js/move-bar.js', 'audio/menu.mp3', 'fonts/LilitaOne-latin.woff2', 'img/faces/arena.webp', 'img/faces/you.webp', 'img/faces/table.webp', 'js/faces.js', 'js/account.js', 'js/face-pick.js', 'js/player-faces.js', ...['bea', 'cal', 'sam', 'carl', 'kim'].flatMap(k => [`img/faces/${k}.webp`, `img/faces/${k}-beat.webp`]), 'js/app.js', 'js/desk.js', 'js/console.js', 'js/engine.js', 'js/bots.js', 'js/model.js', 'js/roster.js', 'js/cards.js', 'js/coach.js', 'js/preflop-tree.js', 'js/preflop-limp.js', 'js/limp-worker.js', 'js/coverage.js', 'js/reads.js', 'js/ranges.js', 'js/postflop-coach.js', 'js/flop-lib.js',
  'js/postflop/solver.js', 'js/postflop/gain.js', 'js/postflop/wasm-loader.js', 'wasm/kernels.wasm', 'js/postflop/eval7.js', 'js/postflop/poolbr.js', 'data/pool-check.json', 'js/postflop/poolbr-worker.js', 'js/br-view.js', 'js/grade.js', 'js/size-lesson.js', 'js/br-client.js', 'js/postflop/worker.js', 'js/postflop/offtree.js', 'js/postflop/solver3.js', 'js/postflop/worker3.js',
  'js/all-hands.js', 'js/mix-util.js', 'js/safe-boot.js', 'js/tab-guard.js', 'js/retry.js', 'js/preflop-pool.js',
  'js/club-post-ladder.js', 'js/club-post-ui.js', 'js/drill-reads.js', 'data/club-post-lessons.json', 'data/club-post-items.json', 'data/floor-items.json', 'js/rung-value.js', 'js/winrate.js', 'data/winrate.json',
  'js/explain.js', 'js/stage.js', 'js/glossary.js', 'js/decider.js', 'js/reason.js', 'js/say.js', 'js/felt.js', 'js/rules.js', 'data/rules.json', 'js/history.js', 'js/grid.js', 'js/drills.js', 'js/calib-coach.js', 'js/drill-coach.js', 'js/concepts.js', 'js/reward.js', 'js/noise.js', 'js/library.js', 'js/lab.js', 'js/lab-core.js', 'js/lab-worker.js', 'js/review.js', 'js/report.js', 'js/progress.js', 'js/postflop-drills.js', 'js/drill-plan.js', 'data/postflop-drills.json', 'js/strength.js', 'js/handclass.js', 'js/ledger.js', 'js/shape.js', 'js/shape-ui.js', 'js/why.js', 'js/why-text.js', 'js/diag.js', 'data/diag-bank.json', 'js/pool-answer.js', 'js/analysis.js', 'js/quiz.js', 'js/schedule.js', 'js/multiway.js', 'js/skill.js', 'js/leak-words.js', 'js/keys.js', 'js/backup.js', 'js/sync.js', 'js/chances.js', 'js/club-store.js', 'js/club-post.js', 'js/regrade.js', 'js/rebuild-spot.js', 'js/club-home.js', 'js/club-post-leaks.js', 'js/leakstate.js', 'js/help-level.js', 'js/today.js', 'js/prior-action.js', 'js/ladder.js', 'js/ladder-ui.js', 'js/club-lessons.js', 'js/club-lessons-ui.js', 'js/club-post-drills.js', 'js/rating.js', 'js/rating-ui.js', 'js/strata.js', 'js/exams.js', 'js/road.js', 'js/doors.js', 'js/rival-says.js', 'js/opens.js', 'js/session-log.js', 'js/warmup.js', 'data/postflop-club-drills.json', 'data/club-lessons.json', 'data/ladder.json',
  'data/preflop-3.bin.gz', 'data/preflop-3.vis.gz', 'data/preflop-4.bin.gz', 'data/preflop-4.vis.gz', 'data/preflop-5.bin.gz', 'data/preflop-5.vis.gz', 'data/preflop-6.bin.gz', 'data/preflop-6.vis.gz', 'data/preflop-6-limp.bin.gz', 'data/preflop-7.bin.gz', 'data/preflop-7.vis.gz', 'data/preflop-8.bin.gz', 'data/preflop-8.vis.gz', 'data/preflop-8-pool.bin.gz', 'data/preflop-8-pool.vis.gz', 'js/answers.js', 'js/trust-gate.js',
  'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/icon-32.png', 'icons/icon-16.png', 'icons/icon-152.png', 'icons/icon-167.png', 'icons/favicon.ico'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.url.includes('/poker-sync/') || e.request.headers.has('Authorization')) return; // sync server: never cached
  // always revalidate with the server (GitHub Pages sends max-age=600, so a plain fetch could serve a 10-minute-old index.html after a push)
  const same = new URL(e.request.url).origin === self.location.origin;
  const req = !same ? e.request : e.request.mode === 'navigate' ? new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(e.request, { cache: 'no-cache' });
  e.respondWith(fetch(req).then(r => {
    const copy = r.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

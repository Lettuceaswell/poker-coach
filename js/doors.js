// The four doors (Levi 2026-12-21, "old screens out"): Home has one gold step, Play and More. More opens four tiles (index.html
// #moreSheet): My leak, My hands, Look it up, Settings. Everything else is a row inside one of them.
// One table of routes: every key, button and screen that opens a tool calls go('<route>') here, so no caller presses a hidden
// button. Any element with data-route="<route>" is a button for it (one listener, set in app.js).
let ROUTES = {};
export function setRoutes(r) { ROUTES = r; }
export function go(name) { const f = ROUTES[name]; if (!f) return false; f(); return true; }
export const routeNames = () => Object.keys(ROUTES);

const I = (d) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  chart: I('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 10h16M10 4v16"/>'),
  idea: I('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>'),
  win: I('<path d="M4 17l5-5 4 3 7-8"/><path d="M15 7h5v5"/>'),
  warm: I('<path d="M12 3c1 3.4 5 5.4 5 10a5 5 0 0 1-10 0c0-2 1-3.3 2.1-4.3.2 1.6 1 2.7 2.2 3.1C11 8.7 11.3 5.5 12 3z"/>'),
  again: I('<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4 4v4.5h4.5"/>'),
  look: I('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
};
const CHEV = '<svg class="dr-chev" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
// one row: a chunky tile with a name and one plain line. id keeps the old button id on whatever opens that tool now
export const row = (route, id, name, sub, icon = '') => `<button class="dr-row" type="button" id="${id}" data-route="${route}">${icon ? `<i>${ICON[icon]}</i>` : ''}<span><b>${name}</b><small>${sub}</small></span>${CHEV}</button>`;

// at the foot of My leak: the money answer and the warm-up before a real game
export const leakRowsHTML = () => `<div class="dr-rows">${row('progress', 'menuProgress', 'Am I winning?', 'Your score, your chips, your weekly tests', 'win')}${row('warm', 'modeWarm', 'Warm up for a real game', 'A few spots, then 3 reminders for tonight', 'warm')}</div>`;
// on top of My hands
export const handRowsHTML = (again = null) => `<div class="dr-rows">${again ? row('retry', 'menuRetry', again.t, again.sub, 'again') : ''}${row('review', 'menuReview', 'Check my choices', 'Each choice you made next to the best one', 'look')}</div>`;
export const lookUpHTML = () => `<div class="dr" data-door-look><div class="dr-rows">
    ${row('library', 'menuLibrary', 'Charts', 'Which hands to play from each seat', 'chart')}
    ${row('concepts', 'modeConcepts', 'Ideas', 'Pot odds, bluffs and the rest, one card at a time', 'idea')}</div>
  <button class="dr-quiet" type="button" id="menuExpert" data-route="expert">Expert tools${CHEV}</button></div>`;
export const expertHTML = () => `<div class="dr" data-door-expert><p class="small dim">Extra tools for when you want the detail. You never need them to get better.</p><div class="dr-rows">
    ${row('analysis', 'menuAnalysis', 'Analysis', 'Ranges, board and odds for the hand in play')}
    ${row('lab', 'menuLab', 'Lab', 'Set up any spot and solve it')}
    ${row('ladder', 'modeLadder', 'Ladder', 'Lessons in order, each with a short test')}
    ${row('quiz', 'modeQuiz', 'Quiz', 'Quick number questions from your own hands')}
    ${row('report', 'menuReport', 'Report', 'Where your mistakes happen, by seat and street')}
    ${row('export', 'menuExport', 'Export', 'Save a chart or report as a file')}</div></div>`;

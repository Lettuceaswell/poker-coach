// 2026-12-22 FOUR DOORS: the old "All tools" home is gone (deletion-log.md). Tests written before that click its buttons straight from Home
// (#modeDrills, #menuReview...). homeAll(browser) makes page.click / page.waitForSelector on one of those ids open the same screen by its
// route (js/doors.js), the way a tap on its row in a door does. No page code knows about it; the doors themselves are tested in tools/doors-test.mjs.
export const ROUTE_OF = { '#modeToday': 'today', '#modeLadder': 'ladder', '#modeDrills': 'drills', '#modeConcepts': 'concepts', '#modeQuiz': 'quiz', '#modeWarm': 'warm', '#modeClubWarmup': 'warm',
  '#menuLeaks': 'leaks', '#menuHands': 'hands', '#menuProgress': 'progress', '#menuTrend': 'progress', '#menuSettings': 'settings', '#menuReview': 'review', '#menuLibrary': 'library', '#menuLab': 'lab',
  '#menuReport': 'report', '#menuExport': 'export', '#menuAnalysis': 'analysis' };
const ready = () => !!(window.__poker && window.__poker.go && document.getElementById('modeCash'));
export async function goRoute(p, name) {
  await p.waitForFunction(ready);
  await p.evaluate((n) => { const bg = document.getElementById('sheetBg'); if (bg && bg.classList.contains('on')) bg.click(); return void window.__poker.go(n); }, name);
}
function patch(p) {
  const click = p.click.bind(p), wait = p.waitForSelector.bind(p);
  p.click = (sel, ...a) => (ROUTE_OF[sel] ? goRoute(p, ROUTE_OF[sel]) : click(sel, ...a));
  p.waitForSelector = (sel, ...a) => (ROUTE_OF[sel] ? p.waitForFunction(ready) : wait(sel, ...a));
  return p;
}
export function homeAll(browser) {
  const nc = browser.newContext.bind(browser);
  browser.newContext = async (...a) => { const c = await nc(...a), np = c.newPage.bind(c); c.newPage = async () => patch(await np()); return c; };
  browser.newPage = async (o) => (await browser.newContext(o)).newPage();
  return browser;
}

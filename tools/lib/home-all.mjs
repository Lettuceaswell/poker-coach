// ROADMAP F.2 (2026-12-17): Home opens on the Table Road; the old home lives in the "Everything" view (#menuAll). Tests written
// before that reach its buttons straight from Home. homeAll(browser) adds one init script to every new context that sets
// window.__pcHomeAll, and app.js then shows the road and the Everything view together (#menu.legacy). The product never sets it.
export function homeAll(browser) {
  const nc = browser.newContext.bind(browser);
  browser.newContext = async (...a) => { const c = await nc(...a); await c.addInitScript(() => { window.__pcHomeAll = true; }); return c; };
  browser.newPage = async (o) => (await browser.newContext(o)).newPage();
  return browser;
}

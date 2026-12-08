import fs from 'fs';
import { openApp, sleep } from './kit.mjs';
const { page, shot, seen, close, errors } = await openApp({ profile: 'fresh-club', shotDir: process.argv[2] || './map' });
await shot('launch');
const home = await page.evaluate(() => [...document.querySelectorAll('#menu button, #menu [id]')].filter(e => e.offsetParent).map(e => `${e.id || '-'} | ${e.innerText.replace(/\s+/g, ' ').slice(0, 70)}`));
const out = ['LAUNCH (fresh, ClubWPT):', ...home, '', 'SCREENS:'];
const ids = ['modeToday','modeDrills','modeQuiz','modeLadder','modeConcepts','modeClubWarmup','menuLeaks','menuHands','menuProgress','menuAnalysis','menuTrend','menuReview','menuReport','menuLibrary','menuLab','menuExport','menuData','menuSettings'];
for (const id of ids) {
  const ok = await page.click('#' + id, { timeout: 2000 }).then(() => 1, () => 0);
  if (!ok) { out.push(`${id}: not clickable/visible on launch`); continue; }
  await sleep(700); const f = await shot(id); const t = (await seen()).replace(/\s+/g, ' ').slice(0, 220);
  out.push(`${id} -> ${t}`);
  for (let i = 0; i < 4; i++) { const on = await page.evaluate(() => document.getElementById('panel').classList.contains('on') || document.getElementById('settingsSheet')?.classList.contains('on')); if (!on) break; await page.click('#panelClose', { timeout: 1000 }).catch(() => page.click('#sheetBg', { timeout: 1000 }).catch(() => {})); await page.keyboard.press('Escape'); await sleep(300); }
  await page.goto('http://127.0.0.1:8765/'); await page.waitForSelector('#modeCash');
}
out.push('', 'ERRORS: ' + errors.slice(0, 8).join(' || '));
fs.writeFileSync((process.argv[2] || '.') + '/map.txt', out.join('\n')); console.log(out.join('\n'));
await close();

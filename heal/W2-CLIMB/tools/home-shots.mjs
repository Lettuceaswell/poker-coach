// HEAL W2-CLIMB: phone shots of home for the swarm profiles. node heal/W2-CLIMB/tools/home-shots.mjs <outDir> [profile ...]
// KIT_ORIGIN must point at a server on this worktree.
import { openApp, sleep } from '../../../tester-swarm/kit/kit.mjs';
import fs from 'fs';
const out = process.argv[2]; const profs = process.argv.slice(3);
const list = profs.length ? profs : ['fresh', 'fresh-club', 'veteran', 'tester-swarm/kit/profiles/veteran-closed.json'];
for (const p of list) {
  const name = p.replace(/^.*\//, '').replace(/\.json$/, '');
  const app = await openApp({ profile: p, shotDir: `${out}/${name}` });
  await sleep(900);
  await app.shot('home');
  await app.shot('home-full', true);
  const txt = await app.page.evaluate(() => document.getElementById('menu').innerText);
  fs.writeFileSync(`${out}/${name}/text.txt`, txt + '\n\nERRORS:\n' + app.errors.join('\n'));
  await app.close();
  console.log(name, 'errors:', app.errors.length);
}

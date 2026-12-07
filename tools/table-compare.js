// Before / during / after contact sheets for the phone-table work: one PNG per look from shots/table/{before,after2,after}.
//   node tools/table-compare.js  -> shots/table/compare-<look>.png
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { launch } from './score/v2/lib.js';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../shots/table');
const looks = ['classic', 'lounge', 'arcade', 'paper', 'tv'];
const pick = (stage, look, re) => { const d = path.join(dir, stage); if (!fs.existsSync(d)) return null; const f = fs.readdirSync(d).find(x => x.startsWith(look + '-') && re.test(x)); return f ? path.join(d, f) : null; };
const img = (f, cap) => f ? `<figure><img src="data:image/png;base64,${fs.readFileSync(f).toString("base64")}"><figcaption>${cap}</figcaption></figure>` : `<figure class="none"><figcaption>${cap}: none</figcaption></figure>`;
const b = await launch(); const p = await b.newPage({ viewport: { width: 1700, height: 1000 } });
for (const look of looks) {
  const rows = [
    ['8-max, preflop bets', /8p-preflop/], ['8-max, after the flop', /8p-postflop/], ['6-max, preflop', /6p-preflop/], ['Size row', /8p-quick-row/], ['Raise sheet', /8p-raise-sheet/],
  ].map(([t, re]) => `<h2>${t}</h2><div class="row">${img(pick('before', look, re), 'Before (v46)')}${img(pick('after2', look, re), 'During')}${img(pick('after', look, re), 'After (v47)')}</div>`).join('');
  const extra = `<h2>Typed size (after)</h2><div class="row">${img(pick('after', look, /raise-typed/), 'Typed 7.5')}${img(pick('after', look, /raise-below-min/), 'Below the min')}${img(pick('after', look, /raise-slider/), 'Slider fills the box')}</div>`;
  await p.setContent(`<style>body{font:600 22px system-ui;background:#fff;margin:20px}h1{font-size:34px}h2{font-size:24px;margin:22px 0 8px}.row{display:flex;gap:18px}figure{margin:0;width:390px}img{width:390px;border:1px solid #ccc}figcaption{text-align:center;margin-top:4px}.none{height:60px}</style><h1>${look[0].toUpperCase() + look.slice(1)} look</h1>${rows}${extra}`);
  await p.waitForLoadState('load');
  await p.screenshot({ path: path.join(dir, `compare-${look}.png`), fullPage: true });
}
await b.close(); console.log('done');

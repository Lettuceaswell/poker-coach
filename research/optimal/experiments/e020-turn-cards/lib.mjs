// E020: writes engine copies that differ from the app only in how a flop answer picks its turn cards and its 40 stand-in hands.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
export const H = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(H, '../../../..');
export function variant(name, edits) { let s = fs.readFileSync(path.join(ROOT, 'js/postflop/poolbr.js'), 'utf8').replace(/from '\.\.\//g, `from '../../../../js/`).replace(/from '\.\//g, `from '../../../../js/postflop/`);
  for (const [a, b] of edits) { if (s.split(a).length !== 2) throw new Error('match: ' + a); s = s.replace(a, () => b); }
  const f = path.join(H, name + '.gen.mjs'); fs.writeFileSync(f, s); return import(f + '?' + Date.now()); }
export const ALL = ['ctx.turnPool = rest.slice(0, 10);', 'ctx.turnPool = rest.slice();']; // every turn card
export const HANDS = ['for (let k = 0; k < 40; k++) { const w = sampleWorld(ctx, rng0);', 'for (let k = 0; k < 400; k++) { const w = sampleWorld(ctx, rng0);']; // ten times the stand-in hands
// the candidate: every draw deals the turn from the whole deck in turn (a shuffled order, one card per world, next card when it is already in a hand)
export const DEAL = [['ctx.turnPool = rest.slice(0, 10);', 'ctx.turnPool = rest;'],
  ['function sampleWorld(ctx, rng) {', 'function sampleWorld(ctx, rng, deal = -1) {'],
  ['const pool = ctx.turnPool.filter(c => !used.has(c));\n      if (pool.length) { const t = pool[Math.floor(rng() * pool.length)];', 'const T = ctx.turnPool, r = rng(); let t = -1;\n      for (let q = 0, s = deal < 0 ? Math.floor(r * T.length) : deal % T.length; q < T.length; q++) { const c = T[(s + q) % T.length]; if (!used.has(c)) { t = c; break; } }\n      if (t >= 0) {'],
  ['const w = sampleWorld(ctx, mulberry((seed + Math.imul(wi + 1, 2654435761)) >>> 0));', 'const w = sampleWorld(ctx, mulberry((seed + Math.imul(wi + 1, 2654435761)) >>> 0), wi);'],
  ['if (turnTableLists.size >= 16)', 'if (turnTableLists.size >= 64)'],
  ['return cacheSet(tableCache, key, t, 1000);', 'return cacheSet(tableCache, key, t, 1400);']];

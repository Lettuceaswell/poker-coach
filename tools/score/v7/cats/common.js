// Shared helpers for v7 sim categories.
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { mulberry32 } from '../../../pool-stats.js';
export { mulberry32 };
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CFG = await import(pathToFileURL(path.join(HERE, '../pool-config.js')).href);
export const imp = (root, f) => import(pathToFileURL(path.join(root, 'js', f)).href);
export const tryImp = async (root, f) => { try { return await imp(root, f); } catch { return null; } };
export const zero = (id, category, max, reason, raw = {}) => ({ id, category, points: 0, max, reason, raw });
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const r2 = (x) => Math.round(x * 100) / 100;
// Load the table-answer API from <root>; returns null (with reason) when absent.
export async function loadAnswerApi(root) {
  const pa = await tryImp(root, 'pool-answer.js');
  if (!pa || !pa.poolMixAt || !pa.balancedMixAt || !pa.pickOf || !pa.loadPool) return { err: 'js/pool-answer.js API missing' };
  const cov = (await tryImp(root, 'coverage.js')) || pa;
  const readFile = async (p) => new Uint8Array(fs.readFileSync(path.isAbsolute(p) ? p : path.join(root, p)));
  try { await pa.loadPool(8, readFile); } catch (e) { return { err: 'loadPool(8) failed: ' + (e.message || e) }; }
  return { pa, cov, readFile };
}
// Map an action key from pickOf to an engine action. Assumed key forms: 'fold', 'call'|'check', 'raise' or
// 'raise:<n>' / 'raise<n>' / number where n is the raise-to size in BB. Unparseable raise sizes fall back to a standard size.
export function keyToAction(key, g, seat) {
  const L = g.legal();
  const k = typeof key === 'object' && key ? (key.key ?? key.action ?? key.type ?? '') : key;
  const s = String(k).toLowerCase();
  if (s.startsWith('f')) return L.canCheck ? { type: 'check' } : { type: 'fold' };
  if (s.startsWith('c') && !s.startsWith('car')) return { type: L.canCheck ? 'check' : 'call' };
  if (!L.canRaise) return { type: L.canCheck ? 'check' : 'call' };
  const m = s.match(/(\d+(?:\.\d+)?)/);
  let to = m ? +m[1] * g.bb : (L.currentBet > g.bb ? L.currentBet * 3 : g.bb * 3);
  to = Math.max(L.minTo, Math.min(L.maxTo, Math.round(to / g.sb) * g.sb));
  return { type: 'raise', to };
}

// Gauge v4 shared helpers (frozen with the gauge).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SCORE_DIR = path.join(HERE, '..');
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const r3 = x => Math.round(x * 1000) / 1000;
export const now = () => performance.now();
export const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));
export const md5File = f => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
export const sha256File = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
export const importFrom = (root, rel) => import(pathToFileURL(path.join(root, rel)).href);
export const rangesOf = f => [0, 1].map(p => { const w = new Float32Array(1326); for (const [i, x] of f.ranges[p]) w[i] = x; return w; });
export const FIXTURES = {
  v1: () => readJson(path.join(SCORE_DIR, 'fixtures/score-constants.json')),
  postflop: () => readJson(path.join(HERE, 'fixtures/postflop-spots-v4.json')),
};

export { materialize, postReadsOk } from './lazy.js';

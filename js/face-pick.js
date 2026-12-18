// I-509 Pick The Closest Regular: his own face, picked from painted player faces (never a bot's face).
// First the twelve bases ("pick the closest"), then one trait per tap: each tap moves to the painted face that changes
// that trait and keeps the most of the rest. Faces: js/player-faces.js + img/faces/p/<id>.webp (tools/faces/players.py).
import { TRAITS, VALUES, WORDS, BASES, FACES } from './player-faces.js';
export const FACE_KEY = 'pc-face-v1'; // {id}; play data, so it syncs with the account
const ls = () => globalThis.localStorage;
export const traitsOf = (id) => Object.fromEntries(String(id).split('-').map((v, i) => [TRAITS[i], v]));
export const srcOf = (id) => `img/faces/p/${id}.webp`;
export function myFace() { try { const j = JSON.parse(ls().getItem(FACE_KEY) || 'null'); return j && FACES.includes(j.id) ? j.id : null; } catch (e) { return null; } }
export const youSrc = () => { const id = myFace(); return id ? srcOf(id) : 'img/faces/you.webp'; };
export function setFace(id) {
  if (!FACES.includes(id)) return false;
  try { ls().setItem(FACE_KEY, JSON.stringify({ id, at: new Date().toISOString() })); } catch (e) { return false; }
  applyYou(); return true;
}
// the table seat reads a CSS variable, so a picked face shows there too
export function applyYou() { try { const id = myFace(); document.documentElement.style.setProperty('--you-face', id ? `url(${srcOf(id)})` : ''); } catch (e) { /* no document */ } }

// one tap on a trait: the painted face with a different value there, fewest other changes, next value in order first
export function step(id, trait, faces = FACES) {
  const cur = traitsOf(id), vs = VALUES[trait], at = vs.indexOf(cur[trait]);
  let best = null, bestScore = Infinity;
  for (const f of faces) {
    const t = traitsOf(f);
    if (t[trait] === cur[trait]) continue;
    const diff = TRAITS.filter(k => k !== trait && t[k] !== cur[k]).length;
    const ahead = (vs.indexOf(t[trait]) - at + vs.length) % vs.length;
    const score = diff * 100 + ahead;
    if (score < bestScore) { bestScore = score; best = f; }
  }
  return best || id;
}

const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LABEL = { gender: 'Who', skin: 'Skin', hair: 'Hair', color: 'Hair colour', extra: 'On top', top: 'Wearing' };
const img = (id, size, cls = '') => `<img class="fp-img ${cls}" src="${srcOf(id)}" alt="" width="${size}" height="${size}" decoding="async">`;

// draws the picker into box; onDone(id|null) when he keeps a face or backs out
export function mountPicker(box, onDone = () => {}) {
  let cur = myFace();
  const grid = () => {
    box.innerHTML = `<div class="fp" data-fp="grid"><p class="fp-lead">Pick the one closest to you. You can change the details next.</p>
      <div class="fp-grid">${BASES.map(id => `<button class="fp-cell${id === cur ? ' on' : ''}" type="button" data-fp-base="${id}" aria-label="${esc(describe(id))}">${img(id, 96)}</button>`).join('')}</div>
      ${cur ? '<button class="btn wide ghost fp-alt" type="button" data-fp-cancel>Keep my face</button>' : ''}</div>`;
    box.querySelectorAll('[data-fp-base]').forEach(b => b.addEventListener('click', () => { cur = b.dataset.fpBase; tune(); }));
    box.querySelector('[data-fp-cancel]')?.addEventListener('click', () => onDone(null));
  };
  const tune = () => {
    const t = traitsOf(cur);
    box.innerHTML = `<div class="fp" data-fp="tune" data-fp-id="${cur}"><div class="fp-big">${img(cur, 144)}</div>
      <div class="fp-rows">${TRAITS.map(k => `<button class="fp-row" type="button" data-fp-trait="${k}"><span class="fp-k">${LABEL[k]}</span><b>${esc(WORDS[k][t[k]])}</b><span class="fp-next" aria-hidden="true">&#8250;</span></button>`).join('')}</div>
      <button class="btn wide primary fp-go" type="button" data-fp-use>Use this face</button>
      <button class="btn wide ghost fp-alt" type="button" data-fp-all>See all faces</button></div>`;
    box.querySelectorAll('[data-fp-trait]').forEach(b => b.addEventListener('click', () => { cur = step(cur, b.dataset.fpTrait); tune(); }));
    box.querySelector('[data-fp-use]').addEventListener('click', () => { setFace(cur); onDone(cur); });
    box.querySelector('[data-fp-all]').addEventListener('click', grid);
  };
  if (cur) tune(); else grid();
}
export const describe = (id) => { const t = traitsOf(id); return TRAITS.map(k => WORDS[k][t[k]]).join(', '); };

// Gear -> Your data: his face, and the picker under it
export function renderFaceBox(box) {
  if (!BASES.length) { const h = box.previousElementSibling; if (h && h.classList.contains('f-h')) h.remove(); box.remove(); return; } // no reviewed faces shipped yet
  const paint = () => {
    const id = myFace();
    box.innerHTML = `<div class="fp-mine"><img class="fp-img" src="${id ? srcOf(id) : 'img/faces/you.webp'}" alt="" width="64" height="64"><span class="fp-mt">${id ? 'Your face at every table.' : 'Everyone starts with the same face. Pick yours.'}</span><button class="btn f-btn fp-change" type="button" data-fp-open>${id ? 'Change' : 'Pick my face'}</button></div>`;
    box.querySelector('[data-fp-open]').addEventListener('click', () => mountPicker(box, paint));
  };
  paint();
}
applyYou();

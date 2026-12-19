// I-531 The Locker Has Your Name (Taste-Team round 6, SPEC "Taste-Team round 6" #1; ROADMAP F, COMPARISON "Sync across devices").
// Every player has an account before the first hand. The first screen asks one thing, a name; the app hands him a key
// (five plain words) instead of asking him to invent a password, shows it once on a card he can screenshot or let his
// phone save, and deals him in. The account lives on the device at once and registers with Levi's server (js/sync.js
// registerPending) the first time the server can be reached, so a phone off Tailscale still plays and still has a name.
// Sign-in state stays in pc-sync-v1 (a device key: never in backups or synced copies).
import { SYNC_KEY } from './backup.js';

// 281 plain words: 5 words is about 40 bits. The server hashes with scrypt and locks a name after 8 wrong tries per 10 minutes.
export const WORDS = ('ace acorn anchor apple arrow aspen badge bagel banjo barn basil beach beacon bean bear bell bench berry '
  + 'bike birch bison blade blanket bloom boat bolt bone boot bottle bowl brick bridge brook broom bucket buffalo bugle cabin '
  + 'cactus cake camel candle canoe canyon card cargo carrot castle cedar chair chalk cherry chess chimney chip cider circle '
  + 'clay cliff cloud clover coast cobalt coffee comet compass copper coral cotton cougar cowboy crane crayon creek cricket '
  + 'crown cub cupcake daisy dawn deck deer desert diamond dock dolphin donut dove dragon drum dune eagle easel echo elbow '
  + 'elm ember engine falcon fern ferry fiddle field fig fire flag flint flute forest fossil fox frost garden garnet gecko '
  + 'geyser ginger glacier globe goose granite grape gravel guitar gull hammer harbor harp hawk hazel heron hickory hill '
  + 'honey hoop horse igloo iris island ivory jacket jade jaguar jasmine jelly jewel juniper kayak kettle kite koala ladder '
  + 'lagoon lake lantern laurel lava lemon lily lime linen lion lizard llama lobster locket lotus lucky magnet mango maple '
  + 'marble meadow melon mesa meteor mint mitten moose moss motor mountain muffin mule nectar needle nest nickel noodle '
  + 'oak oasis ocean olive onion orange orbit orchid otter owl paddle panda panther paper parrot peach peanut pearl pebble '
  + 'pelican pepper piano pickle pigeon pillow pine pirate pizza planet plum pocket pond pony poppy prairie pretzel pumpkin '
  + 'puzzle quail quartz quilt rabbit radish raft rain raven reef ribbon river robin rocket rose ruby saddle sage salmon '
  + 'sandal satin shark shell sierra silver sky sled snow sparrow spruce squash star stone storm sugar summit sun swan '
  + 'tiger timber toast tulip turtle valley velvet violet volcano waffle walnut whale willow window wolf yarn zebra').split(' ');

export function makeKey(rand = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n) {
  return Array.from({ length: 5 }, () => WORDS[rand(WORDS.length)]).join(' ');
}
// the server's rule (sync-server okUser): 2-32 of a-z 0-9 . _ -; spaces become nothing, case folds
export function normName(s) { return String(s || '').trim().toLowerCase().replace(/\s+/g, ''); }
export const nameOk = (u) => /^[a-z0-9._-]{2,32}$/.test(u);
export const normKey = (s) => { // spaces, commas, dashes, capitals or no spaces at all ("rosegeckoarrow...") all match
  const parts = String(s || '').trim().toLowerCase().split(/[^a-z]+/).filter(Boolean), out = [];
  for (const p of parts) { const seg = splitWords(p); if (!seg) return parts.join(' '); out.push(...seg); }
  return out.join(' ');
};
// "rosegecko" -> ["rose", "gecko"] using the key words; null when it does not split into them
function splitWords(t) {
  const set = new Set(WORDS), best = [[]];
  for (let i = 1; i <= t.length; i++) for (let j = Math.max(0, i - 8); j < i; j++) if (best[j] && set.has(t.slice(j, i))) { best[i] = [...best[j], t.slice(j, i)]; break; }
  return best[t.length] || null;
}

const ls = () => localStorage;
export function state() { try { return JSON.parse(ls().getItem(SYNC_KEY) || 'null') || {}; } catch (e) { return {}; } }
function patch(p) { const s = { ...state(), ...p }; try { ls().setItem(SYNC_KEY, JSON.stringify(s)); } catch (e) { /* full */ } return s; }
export const hasAccount = (s = state()) => !!(s.user && (s.token || s.pendingSignup || s.localOnly));

// test runs drive the app with navigator.webdriver; they skip the gate unless the URL says ?gate (tools/account-test.mjs)
export function gateNeeded(s = state(), env = (typeof window !== 'undefined' ? window : {})) {
  if (hasAccount(s)) return false;
  const nav = env.navigator || {}, q = (env.location && env.location.search) || '';
  if (nav.webdriver && !/[?&]gate\b/.test(q)) return false;
  return true;
}

const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- the gate ----------
let deps = null; // { signIn, registerPending, startPlacement } from app.js / sync.js, set by gate()
export function gate(opts = {}) {
  deps = opts;
  if (!gateNeeded()) return false;
  document.documentElement.classList.add('acct-open');
  const el = document.createElement('div');
  el.id = 'acctGate'; el.className = 'acct-gate'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'acctH');
  document.body.appendChild(el);
  paintName(el);
  return true;
}

// Levi 2026-12-18: "everyone should be able to just set their own password like a normal human". Name + password, one screen.
function paintName(el, msg = '') {
  el.innerHTML = `<form class="acct-card" data-acct="name" autocomplete="on" novalidate>
    <div class="acct-face" style="background-image:url(img/faces/bea.webp)" aria-hidden="true"></div>
    <div class="acct-say">New face at the table.</div>
    <h1 id="acctH" class="acct-h">Make your account</h1>
    <input id="acctName" class="f-input acct-input" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="32" placeholder="Pick a name" aria-label="Pick a name">
    <span class="acct-pw"><input id="acctPass" class="f-input acct-input" name="password" type="password" autocomplete="new-password" autocapitalize="none" spellcheck="false" placeholder="Pick a password" aria-label="Pick a password"><button class="acct-eye" type="button" data-acct-eye aria-label="Show password">Show</button></span>
    <div class="acct-msg${msg ? ' bad' : ''}" role="status">${esc(msg)}</div>
    <button class="btn wide primary acct-go" type="submit">Sit down</button>
    <button class="btn wide ghost acct-alt" type="button" data-acct-have>I already have an account</button>
    <p class="acct-fine">Your name and your play are kept on the app's server so you can sign in on any phone or computer. Your password is stored scrambled, never as you typed it. No email needed.</p>
  </form>`;
  const f = el.querySelector('form'), inp = el.querySelector('#acctName');
  setTimeout(() => inp.focus(), 50);
  eye(el);
  f.addEventListener('submit', (e) => { e.preventDefault(); sitDown(el, inp.value, el.querySelector('#acctPass').value); });
  el.querySelector('[data-acct-have]').addEventListener('click', () => paintHave(el));
}
function eye(el) {
  const b = el.querySelector('[data-acct-eye]'), p = el.querySelector('[data-acct-eye]')?.previousElementSibling;
  b?.addEventListener('click', () => { const show = p.type === 'password'; p.type = show ? 'text' : 'password'; b.textContent = show ? 'Hide' : 'Show'; b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); });
}

async function sitDown(el, raw, pw) {
  const u = normName(raw), say = (t) => { const m = el.querySelector('.acct-msg'); if (m) { m.textContent = t; m.classList.add('bad'); } };
  if (!nameOk(u)) return say('Use 2 to 32 letters or numbers for your name (dots, dashes and _ are fine).');
  if (String(pw || '').length < 8) return say('Use a password of at least 8 characters.');
  el.querySelector('.acct-go').disabled = true; say(''); el.querySelector('.acct-msg').classList.remove('bad'); el.querySelector('.acct-msg').textContent = 'Saving…';
  // the password is kept on the device only until the server has the account (sync.js registerPending clears it)
  patch({ user: u, pass: pw, pendingSignup: true, created: new Date().toISOString(), token: '', baseRev: null, baseHash: '', lastError: '' });
  const r = deps && deps.registerPending ? await deps.registerPending({ timeout: 8000 }) : { status: 'offline' };
  if (r.status === 'taken') { patch({ user: '', pass: '', pendingSignup: false }); el.querySelector('.acct-go').disabled = false; return say('That name is taken. Pick another, or tap "I already have an account".'); }
  if (r.status === 'closed') patch({ pendingSignup: false, localOnly: true });
  if (r.status === 'ok') return done(el, true);
  paintSaved(el, u, r.status);
}

// only when the server did not take the account yet: say so plainly before the first hand
function paintSaved(el, u, status) {
  const where = status === 'closed' ? 'Your server is not taking new accounts, so your play is saved on this device for now.'
    : 'Your server could not be reached, so your account is saved on this device for now. It goes up by itself the next time the app can reach the server. Until then, sign in only here.';
  el.innerHTML = `<form class="acct-card" data-acct="saved">
    <div class="acct-say">Welcome, ${esc(u)}.</div>
    <div class="acct-msg" data-acct-where="${esc(status)}">${where}</div>
    <button class="btn wide primary acct-go" type="submit">Deal me in</button>
  </form>`;
  el.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); done(el, true); });
}

function paintHave(el, msg = '') {
  el.innerHTML = `<form class="acct-card" data-acct="have" autocomplete="on" novalidate>
    <h1 id="acctH" class="acct-h">Welcome back</h1>
    <input id="acctName" class="f-input acct-input" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Your name" aria-label="Your name">
    <span class="acct-pw"><input id="acctKey" class="f-input acct-input" name="password" type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" placeholder="Your password" aria-label="Your password"><button class="acct-eye" type="button" data-acct-eye aria-label="Show password">Show</button></span>
    <div class="acct-msg${msg ? ' bad' : ''}" role="status">${esc(msg)}</div>
    <button class="btn wide primary acct-go" type="submit">Sign in</button>
    <button class="btn wide ghost acct-alt" type="button" data-acct-new>I'm new here</button>
  </form>`;
  const f = el.querySelector('form');
  setTimeout(() => el.querySelector('#acctName').focus(), 50);
  eye(el);
  el.querySelector('[data-acct-new]').addEventListener('click', () => paintName(el));
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = normName(el.querySelector('#acctName').value), k = el.querySelector('#acctKey').value;
    if (!nameOk(u) || !k) return paintHave(el, 'Type your name and your password.');
    el.querySelector('.acct-go').disabled = true; el.querySelector('.acct-msg').textContent = 'Signing in…';
    // a password works as typed; an account made with the old five-word key (v134-v141) still matches however the words are typed
    const words = normKey(k), tryKey = words.split(' ').length === 5 && words.split(' ').every(w => WORDS.includes(w)) ? words : k;
    const r = deps && deps.signIn ? await deps.signIn(u, tryKey) : { ok: false, error: 'Sign-in is not ready yet.' };
    if (!r.ok) return paintHave(el, /Wrong name or key/.test(r.error || '') ? 'Wrong name or password. If you made your account on another phone or computer, open the app there once first so the account reaches the server.' : (r.error || 'Sign-in failed.'));
    done(el, false);
  });
}

function done(el, fresh) {
  el.remove(); document.documentElement.classList.remove('acct-open');
  try { if (fresh && deps && deps.startPlacement) deps.startPlacement(); } catch (e) { /* Home is there anyway */ }
}

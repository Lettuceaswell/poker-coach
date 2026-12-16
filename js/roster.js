// Returning regulars (research/bot-plans-2026-12-15.md §1): the ClubWPT pool is regulars, not strangers. 40 saved players keep
// one name, type and lifetime VPIP/PFR across sessions; about 70% of seats go to them, the rest to one-time strangers. The type
// is drawn first from CLUB_WEIGHTS, so the table's type mix is the same as before: this is identity only, no answer changes.
import { makeBot, drawClub, lifeStats, CLUB_KEYS } from './bots.js';
export const ROSTER_KEY = 'pc-roster-v1';
export const ROSTER_SIZE = 40, REGULAR_SHARE = 0.7;
const REG_NAMES = ['riverrat', 'kev_22', 'jess.b', 'nitbot', 'lucky7', 'mo_money', 'ace_hi', 'big_sal', 'chipz', 'turbo_tom',
  'lindz', 'dee.dee', 'Porkchop', 'mr_fold', 'cardsharkk', 'tilted_tina', 'gutshot_g', 'sammie', 'potlord', 'jjforlife',
  'r0ckstar', 'busterb', 'tabby_cat', 'nuts_or_bust', 'grandpa_joe', 'sunnyside', 'kingkongg', 'velvet', 'el_gato', 'hotdog_hal',
  'fargo_fred', 'twobarrel', 'mn_lakes', 'quadz', 'shelly.k', 'pockets_pete', 'loonie', 'deuce_dan', 'bingo_b', 'ramblin_ray',
  'hot_dish', 'kittyk', 'bluffalo', 'snowbird', 'marge_m', 'pikeman', 'dozer', 'cheddar', 'ripley', 'zebra_z'];
const STRANGER_NAMES = ['guest_8812', 'newbie_lou', 'xx_joker', 'pokerdad', 'tina_t', 'ollie_o', 'flopz', 'k_rock', 'sweetpea',
  'banjo', 'crusher', 'wildcard_w', 'stella', 'ty_guy', 'moonpie', 'rivered'];

function load(storage) {
  try { const o = JSON.parse(storage.getItem(ROSTER_KEY)); if (o && Array.isArray(o.players) && o.players.length) return o; } catch { /* rebuild */ }
  return null;
}
export function buildRoster(rng = Math.random) {
  const names = [...REG_NAMES];
  const players = [];
  // Types spread by CLUB_WEIGHTS so every type has regulars to pick from.
  for (let i = 0; i < ROSTER_SIZE; i++) {
    const persona = drawClub(rng);
    const name = names.splice(Math.floor(rng() * names.length), 1)[0];
    players.push({ name, persona, life: lifeStats(persona, rng), seen: 0, last: null });
  }
  for (const k of CLUB_KEYS) if (!players.some(p => p.persona === k)) players[players.length - 1 - CLUB_KEYS.indexOf(k)].persona = k; // every type present
  for (const p of players) p.life = lifeStats(p.persona, rng);
  return { v: 1, players };
}
export function getRoster(storage = globalThis.localStorage) {
  let r = storage && load(storage);
  if (!r) { r = buildRoster(); save(r, storage); }
  return r;
}
function save(r, storage = globalThis.localStorage) { try { storage && storage.setItem(ROSTER_KEY, JSON.stringify(r)); } catch { /* no storage */ } }

// One ClubWPT seat. taken = names already at the table. today = 'YYYY-MM-DD' (counts a session once per day per player).
export function clubSeat(taken, { rng = Math.random, storage = globalThis.localStorage, today = new Date().toISOString().slice(0, 10) } = {}) {
  const persona = drawClub(rng);
  if (rng() < REGULAR_SHARE) {
    const r = getRoster(storage);
    const free = r.players.filter(p => p.persona === persona && !taken.has(p.name));
    if (free.length) {
      const p = free[Math.floor(rng() * free.length)];
      if (p.last !== today) { p.seen++; p.last = today; save(r, storage); }
      taken.add(p.name);
      return { name: p.name, persona, pool: 'clubwpt', isBot: true, life: { ...p.life }, regular: true, seen: p.seen };
    }
  }
  const free = STRANGER_NAMES.filter(n => !taken.has(n));
  const name = free.length ? free[Math.floor(rng() * free.length)] : makeBot(taken, rng).name;
  taken.add(name);
  return { name, persona, pool: 'clubwpt', isBot: true, life: lifeStats(persona, rng) };
}

// v120 (Levi 2026-12-17: "every player at the table should receive a picture"): one face per name, from one sprite sheet
// img/faces/table.webp (tools/faces/draw.py + pack.py: drawn locally with Z-Image Turbo, 10 faces a row, 128 px cells).
// The regulars and strangers each have their own face; any other name gets one of the spares, the same one every time.
export const NAMES = ["riverrat", "kev_22", "jess.b", "nitbot", "lucky7", "mo_money", "ace_hi", "big_sal", "chipz", "turbo_tom", "lindz", "dee.dee", "Porkchop", "mr_fold", "cardsharkk", "tilted_tina", "gutshot_g", "sammie", "potlord", "jjforlife", "r0ckstar", "busterb", "tabby_cat", "nuts_or_bust", "grandpa_joe", "sunnyside", "kingkongg", "velvet", "el_gato", "hotdog_hal", "fargo_fred", "twobarrel", "mn_lakes", "quadz", "shelly.k", "pockets_pete", "loonie", "deuce_dan", "bingo_b", "ramblin_ray", "hot_dish", "kittyk", "bluffalo", "snowbird", "marge_m", "pikeman", "dozer", "cheddar", "ripley", "zebra_z", "guest_8812", "newbie_lou", "xx_joker", "pokerdad", "tina_t", "ollie_o", "flopz", "k_rock", "sweetpea", "banjo", "crusher", "wildcard_w", "stella", "ty_guy", "moonpie", "rivered", "_g01", "_g02", "_g03", "_g04", "_g05", "_g06", "_g07", "_g08", "_g09", "_g10", "_g11", "_g12"];
const COLS = 10, ROWS = Math.ceil(NAMES.length / COLS), SPARE = NAMES.filter(n => n.startsWith('_g'));
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const faceIndex = (name) => { const i = NAMES.indexOf(name); return i >= 0 ? i : NAMES.indexOf(SPARE[hash(name) % SPARE.length]); };
// inline style for an element that shows the face as its background (any size: the sheet scales with the element)
export function faceStyle(name) {
  const i = faceIndex(name), c = i % COLS, r = Math.floor(i / COLS);
  return `background-image:url(img/faces/table.webp);background-size:${COLS * 100}% ${ROWS * 100}%;background-position:${(100 * c / (COLS - 1)).toFixed(3)}% ${(100 * r / Math.max(1, ROWS - 1)).toFixed(3)}%`;
}
/* v123: decode the sheet once at boot and hold it, so the first faces don't paint late */
if (typeof Image !== 'undefined') { const im = new Image(); im.src = 'img/faces/table.webp'; if (im.decode) im.decode().catch(() => {}); globalThis.__facesSheet = im; }

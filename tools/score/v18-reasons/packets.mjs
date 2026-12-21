// v18-reasons families E and F: writes the reviewer packets from an export (the screens exactly as exported; only the card glyph
// lines are joined, "Q\n♥" -> "Q♥", so a reviewer can read them) and scores reviewer answers. Frozen with the gauge.
//   writePackets(exp, data, samples, dir) -> runs/<label>/packets/{E-packet.md, F-stage1.md, F-stage2.md, key.json}
//   scoreReviews(dir, key) -> { E, F } (null parts when the reviews are not there yet)
import fs from 'fs';
import path from 'path';
import { fam, writeJSON } from './lib.mjs';

const SUITS = '♠♥♦♣';
export function tidy(t) { // join "Q\n♥" into "Q♥", then a run of card-only lines into one line
  const L = String(t || '').split('\n'), out = [];
  for (let i = 0; i < L.length; i++) {
    if (/^(10|[2-9TJQKA])$/.test(L[i].trim()) && L[i + 1] != null && SUITS.includes(L[i + 1].trim()) && L[i + 1].trim().length === 1) { out.push({ card: L[i].trim() + L[i + 1].trim() }); i++; }
    else out.push(L[i]);
  }
  const res = []; for (const x of out) { if (typeof x === 'object') { if (res.length && typeof res[res.length - 1] === 'object') res[res.length - 1].card += ' ' + x.card; else res.push({ card: x.card }); } else res.push(x); }
  return res.map(x => (typeof x === 'object' ? x.card : x)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
// what the player sees before answering: the screen text up to where the reveal starts
export function setupOf(g) {
  const t = g.text || '', r = (g.reveal || '').trim(), head = r.slice(0, 40), i = head ? t.lastIndexOf(head) : -1;
  return (i > 0 ? t.slice(0, i) : t).replace(/\n\s*Hint\s*\n/, '\n');
}
const block = (t) => '```\n' + t + '\n```';
const GL = { s: '♠', h: '♥', d: '♦', c: '♣' }, cards = (cs) => (cs || []).map(c => c[0] + GL[c[1]]).join(' ');
const head = (sp) => `Board: ${cards(sp.board)} · Your hand: ${cards(sp.hand)}\n\n`; // the screen draws the board and the hand as one row of cards

export function writePackets(exp, data, samples, dir) {
  fs.mkdirSync(dir, { recursive: true });
  const byId = new Map(data.spots.map(s => [String(s.id), s]));
  const key = { e: {}, fHeld: {}, fLearn: {} };
  const scr = (id, v) => { const x = exp.spots[String(id)]; const g = x && x[v]; return !g || g.error ? { text: `(this spot is not served by the app any more: ${g ? g.error : 'missing'})`, reveal: '' } : g; };
  // E: the screen after a wrong answer (the miss variant): the moment a student reads why
  let E = `# Packet E: 30 screens (grade each 0-5)\n\n`;
  samples.e.forEach((id, i) => { const lab = `E${String(i + 1).padStart(2, '0')}`; key.e[lab] = { id: String(id), pick: byId.get(String(id)).pick }; E += `## ${lab}\n\n${head(byId.get(String(id)))}${block(tidy(scr(id, 'miss').text))}\n\n`; });
  fs.writeFileSync(path.join(dir, 'E-packet.md'), E);
  // F stage 1: learn screens (the pick variant: the answer shown as right) + held-out setups only
  let F1 = `# Packet F, stage 1\n\n## Part A: 20 LEARN screens\n\n`;
  samples.fLearn.forEach((id, i) => { const lab = `L${String(i + 1).padStart(2, '0')}`; key.fLearn[lab] = { id: String(id), pick: byId.get(String(id)).pick }; F1 += `### ${lab}\n\n${head(byId.get(String(id)))}${block(tidy(scr(id, 'pick').text))}\n\n`; });
  F1 += `## Part B: 20 HELD-OUT spots (before answering)\n\n`;
  samples.fHeld.forEach((id, i) => { const lab = `H${String(i + 1).padStart(2, '0')}`; const sp = byId.get(String(id)); key.fHeld[lab] = { id: String(id), pick: sp.pick, fam: fam(sp.pick) }; F1 += `### ${lab}\n\n${head(sp)}${block(tidy(setupOf(scr(id, 'miss'))))}\n\n`; });
  fs.writeFileSync(path.join(dir, 'F-stage1.md'), F1);
  // F stage 2: the held-out screens after a wrong answer
  let F2 = `# Packet F, stage 2: the 20 held-out spots, answered\n\n`;
  samples.fHeld.forEach((id, i) => { const lab = `H${String(i + 1).padStart(2, '0')}`; F2 += `### ${lab}\n\n${head(byId.get(String(id)))}${block(tidy(scr(id, 'miss').text))}\n\n`; });
  fs.writeFileSync(path.join(dir, 'F-stage2.md'), F2);
  writeJSON(path.join(dir, 'key.json'), key); // the answer key: never given to a reviewer
  return key;
}

const median = (a) => { const t = [...a].sort((x, y) => x - y), m = t.length >> 1; return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; };
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const PLAY_FAM = (p) => (/^fold/i.test(p) ? 'f' : /^(check|call)/i.test(p) ? 'c' : /^(bet|raise|all-?in|jam|shove)/i.test(p) ? 'r' : null);
export function scoreReviews(dir, key) {
  const E = [1, 2, 3].map(k => readJ(path.join(dir, `E-r${k}.json`))).filter(Boolean);
  let e = null;
  if (E.length === 3) {
    const labs = Object.keys(key.e), per = labs.map(l => median(E.map(r => +((r.scores || {})[l] ?? 0))));
    e = { value: +(per.reduce((a, b) => a + b, 0) / per.length).toFixed(2), perSpot: Object.fromEntries(labs.map((l, i) => [l, per[i]])), reviewers: E.map(r => +(labs.reduce((a, l) => a + +((r.scores || {})[l] ?? 0), 0) / labs.length).toFixed(2)) };
  }
  let f = null;
  const S1 = [1, 2, 3].map(k => readJ(path.join(dir, `F-r${k}-s1.json`))), S2 = [1, 2, 3].map(k => readJ(path.join(dir, `F-r${k}-s2.json`)));
  if (S1.every(Boolean) && S2.every(Boolean)) {
    const labs = Object.keys(key.fHeld);
    const per = S1.map((s1, k) => {
      const wrong = labs.filter(l => { const p = (s1.predictions || {})[l]; const play = p && (p.play || p); return PLAY_FAM(String(play || '')) !== key.fHeld[l].fam; });
      const silent = wrong.filter(l => (S2[k].marks || {})[l] !== 'explained');
      return { held: labs.length - wrong.length, n: labs.length, wrong, silent };
    });
    f = { heldPct: +(100 * median(per.map(x => x.held / x.n))).toFixed(1), silent: median(per.map(x => x.silent.length)), reviewers: per };
  }
  return { E: e, F: f };
}

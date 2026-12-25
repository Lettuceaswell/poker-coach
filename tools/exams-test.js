// exams-test: the frozen stage exams (js/exams.js): stamps, order, two-in-a-row, band, one-button baseline.
const EX = await import('../js/exams.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
ok(EX.EXAMS[1].r === 1450 && EX.EXAMS[1].per100 === 400 && EX.EXAMS[2].r === 1575 && EX.EXAMS[2].band === 160 && EX.EXAMS[2].per100 === 250, 'marks frozen as proposed (gauge v22)');
const sp = (id, pick, opts) => ({ id, pick, opts: opts.map(k => ({ key: k, bb: k === pick ? 0 : -2 })) });
const spots = [sp(1, 'fold', ['fold', 'call', 'raise:10']), sp(2, 'call', ['fold', 'call', 'raise:10']), sp(3, 'bet:33', ['check', 'bet:33']), sp(4, 'check', ['check', 'bet:33'])];
const all = (ok) => ({ answers: spots.map(s => ({ id: s.id, ok, lossBB: ok ? 0 : 2 })) });
const s1 = EX.stampWeek(all(true), spots, { r: 1500, rd: 70 }), s0 = EX.stampWeek(all(false), spots, { r: 1300, rd: 70 });
ok(s1.beat && s1.k === 4 && s1.per100 === 0, `all right beats every button (${s1.k} vs best ${s1.best})`);
ok(!s0.beat && s0.per100 === 200, `all wrong does not (${s0.k} vs ${s0.best}), 2 BB a decision = 200`);
const st = (beat, per100, r, rd) => ({ stamp: { beat, per100, r, rd } });
// the shipped options carry the grade fields: a one-button player never beats the best button, whatever Fine answers he collects
{ const W = [spots.map(s => ({ id: s.id, ok: EX.buttonRight(s, 'fold'), lossBB: 0 }))][0]; ok(!EX.stampWeek({ answers: W }, spots, null).beat, 'always check or fold does not beat every button'); }
let at = EX.passed({ '2027-W01': st(false, 900, 1300, 150), '2027-W02': st(true, 390, 1460, 90) });
ok(at[1] === '2027-W02' && at[2] == null, 'S1 on a beat week; S2 not the same week');
at = EX.passed({ '2027-W02': st(true, 390, 1460, 90), '2027-W03': st(true, 400, 1470, 85) });
ok(at[2] === '2027-W03', 'S2: two weekly tests in a row <= 400 and rating >= 1450');
at = EX.passed({ '2027-W02': st(true, 390, 1460, 90), '2027-W03': st(true, 410, 1470, 85), '2027-W04': st(true, 390, 1480, 85) });
ok(at[2] == null, 'S2 needs two in a row');
at = EX.passed({ '2027-W02': st(true, 390, 1460, 90), '2027-W03': st(false, 390, 1470, 85) });
ok(at[2] == null, 'S2 needs both to beat every button');
at = EX.passed({ '2027-W02': st(true, 250, 1600, 90), '2027-W03': st(true, 240, 1600, 90), '2027-W04': st(true, 240, 1600, 75) });
ok(at[2] === '2027-W03' && at[3] === '2027-W04', 'S3 after S2, needs a settled rating (band <= 160)');
at = EX.passed({ '2027-W02': st(true, 250, 1600, 90), '2027-W03': st(true, 240, 1600, 90), '2027-W04': st(true, 240, 1600, 85) });
ok(at[3] == null, 'S3 fails on band ±170 near the mark');
at = EX.passed({ '2027-W02': st(true, 100, 1950, 110), '2027-W03': st(true, 100, 1960, 110), '2027-W04': st(true, 100, 1960, 105) });
ok(at[3] === '2027-W04', 'S3: a rating whose low end clears the mark is settled');
ok(/Exam 1 of 3 next/.test(EX.examLineHTML({})) && /All 3 exams passed/.test(EX.examLineHTML({ 1: 'a', 2: 'b', 3: 'c' })), 'exam line text');
console.log(bad ? `exams-test FAILED ${bad}` : 'exams-test OK'); process.exit(bad ? 1 : 0);

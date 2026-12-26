// Native core for the heads-up postflop solver: the same Discounted CFR as js/postflop/solver.js, on every core.
// Original code. It reads a flat tree written by tools/native/tree.mjs (the JS solver builds the tree) and only
// iterates. Every loop mirrors its JS twin operation for operation (f64 maths, f32 stores, no fused multiply-add,
// no reordered sums), so regrets and strategy sums are byte-equal to the JS solver's (gauge v21-native, row N1).
// Threads split the cards of the first chance level; each card's subtree is written by one thread and the cards'
// values are added up in the JS order, so the thread count never changes a number.
//   cc -O3 -march=native -ffp-contract=off -pthread -o solve solve.c -lm
//   solve tree.bin [--threads T] [--iters N] [--check C] [--target PCT] [--secs S] [--dump file] [--out file]
#define _GNU_SOURCE
#include <fcntl.h>
#include <math.h>
#include <pthread.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <sys/stat.h>
#include <time.h>
#include <unistd.h>

enum { ACT = 0, FOLD = 1, SHOW = 2, CHANCE = 3, EQ = 4 };
enum { CFR = 0, BEST = 1, AVG = 2 };

typedef struct { int n; const double *w; const int32_t *c1, *c2, *same, *cardOff, *cardFlat; } List;
typedef struct { int nReps; const int32_t *reps, *orbOff, *orb, *matIds; } Chance;
typedef struct { int m, mo; const int32_t *oIdx, *flat, *fOff, *pcOff, *pIdx, *x, *y, *lt, *le, *ltX, *leX, *ltY, *leY, *same; } Query;
typedef struct { double scale; const int8_t *M, *MT; } Mat;
typedef struct { double *S, *V, *R, *T, *I, *F, *tmpR, *tmpY, *CS, *TP, *PC; } Scratch;

static int N[2], maxA, maxDepth, maxN, nNodes, nSd, nMat, nCh, hasRake, nIter, rootStreet;
static double rootPot, pairWeight;
static List L[2];
static const int32_t *PERM_INV, *permPresent;
static const int32_t *permMap[24][2];
static Chance *chs;
static Query *qs; // 2 per showdown board
static Mat *mats;
static const uint8_t *ntype, *nflags;
static const int8_t *nplayer;
static const int32_t *nKids, *kidOff, *nref, *kidsArr;
static const double *namt, *nrk, *K1, *K2, *WT, *LOGA;
static int32_t *lastT; // per decision node: last pass whose regret update touched it
static int g_iter;
static uint64_t *regOff;
static float *arena;
static uint64_t arenaFloats;
static double g_k1, g_k2, g_wT;

// Math.exp as V8 computes it (its ieee754::exp is the fdlibm e_exp.c algorithm; libm's exp can differ in the
// last bit). Used only for the catch-up discount of a subtree that zero reach skipped for some passes.
static double v8_exp(double x) {
  static const double one = 1.0, halF[2] = { 0.5, -0.5 }, o_threshold = 7.09782712893383973096e+02,
    u_threshold = -7.45133219101941108420e+02, ln2HI[2] = { 6.93147180369123816490e-01, -6.93147180369123816490e-01 },
    ln2LO[2] = { 1.90821492927058770002e-10, -1.90821492927058770002e-10 }, invln2 = 1.44269504088896338700e+00,
    P1 = 1.66666666666666019037e-01, P2 = -2.77777777770155933842e-03, P3 = 6.61375632143793436117e-05,
    P4 = -1.65339022054652515390e-06, P5 = 4.13813679705723846039e-08, E = 2.718281828459045,
    huge = 1.0e+300, twom1000 = 9.33263618503218878990e-302, two1023 = 8.988465674311579539e307;
  double y, hi = 0.0, lo = 0.0, c, t, twopk;
  int32_t k = 0, xsb;
  uint64_t bits; memcpy(&bits, &x, 8);
  uint32_t hx = (uint32_t)(bits >> 32);
  xsb = (hx >> 31) & 1;
  hx &= 0x7FFFFFFF;
  if (hx >= 0x40862E42) {
    if (hx >= 0x7FF00000) {
      const uint32_t lx = (uint32_t)bits;
      if (((hx & 0xFFFFF) | lx) != 0) return x + x;
      return (xsb == 0) ? x : 0.0;
    }
    if (x > o_threshold) return huge * huge;
    if (x < u_threshold) return twom1000 * twom1000;
  }
  if (hx > 0x3FD62E42) {
    if (hx < 0x3FF0A2B2) {
      if (x == 1.0) return E;
      hi = x - ln2HI[xsb]; lo = ln2LO[xsb]; k = 1 - xsb - xsb;
    } else {
      k = (int)(invln2 * x + halF[xsb]);
      t = k; hi = x - t * ln2HI[0]; lo = t * ln2LO[0];
    }
    x = hi - lo;
  } else if (hx < 0x3E300000) {
    if (huge + x > one) return one + x;
    k = 0;
  } else k = 0;
  t = x * x;
  uint64_t tb = (k >= -1021) ? ((uint64_t)(uint32_t)(0x3FF00000 + (int32_t)((uint32_t)k << 20)) << 32)
                             : ((uint64_t)(uint32_t)(0x3FF00000 + ((uint32_t)(k + 1000) << 20)) << 32);
  memcpy(&twopk, &tb, 8);
  c = x - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
  if (k == 0) return one - ((x * c) / (c - 2.0) - x);
  y = one - ((lo - (x * c) / (2.0 - c)) - hi);
  if (k >= -1021) { if (k == 1024) return y * 2.0 * two1023; return y * twopk; }
  return y * twopk * twom1000;
}

// ------------------------------------------------------------------ threads ---
static int nThreads = 1;
static Scratch *scr; // one per thread; 0 = main
static double *taskT; // per-card value buffers of the running fan-out
static struct { int node, p, depth, mode; const double *reach; } job;
static atomic_int jobNext;
static pthread_mutex_t mu = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t cvGo = PTHREAD_COND_INITIALIZER, cvDone = PTHREAD_COND_INITIALIZER;
static int jobGen = 0, jobActive = 0, quit = 0;

static void traverse(Scratch *s, int node, int p, const double *reach, double *out, int depth, int mode);

// --------------------------------------------------------------- terminals ---
// out[h] += v * (compatible opponent reach of p's combo h).
static void fold_pass(Scratch *s, int p, const double *reach, double *out, double v) {
  const List *Lo = &L[1 - p], *Lp = &L[p];
  const int nO = Lo->n, nP = Lp->n;
  double *CS = s->CS;
  double tot = 0;
  for (int j = 0; j < nO; j++) tot += reach[j];
  const int32_t *flat = Lo->cardFlat, *off = Lo->cardOff;
  for (int c = 0; c < 52; c++) {
    double t = 0;
    for (int k = off[c], k1 = off[c + 1]; k < k1; k++) t += reach[flat[k]];
    CS[c] = t;
  }
  const int32_t *pc1 = Lp->c1, *pc2 = Lp->c2, *same = Lp->same;
  for (int h = 0; h < nP; h++) {
    const int sidx = same[h];
    out[h] += v * (tot - CS[pc1[h]] - CS[pc2[h]] + (sidx >= 0 ? reach[sidx] : 0));
  }
}

static void showdown_walk(Scratch *s, const Query *q, const double *reach, double *out, double amt, double rk) {
  double *TP = s->TP, *PC = s->PC, *CT = s->CS;
  const int32_t *oIdx = q->oIdx;
  const int mo = q->mo;
  double acc = 0;
  TP[0] = 0;
  for (int j = 0; j < mo; j++) { acc += reach[oIdx[j]]; TP[j + 1] = acc; }
  const int32_t *flat = q->flat, *fOff = q->fOff, *pcOff = q->pcOff;
  for (int c = 0; c < 52; c++) {
    const int k1 = fOff[c + 1];
    int base = pcOff[c];
    double t = 0;
    PC[base++] = 0;
    for (int k = fOff[c]; k < k1; k++) { t += reach[flat[k]]; PC[base++] = t; }
    CT[c] = t;
  }
  const int32_t *pIdx = q->pIdx, *x = q->x, *y = q->y, *lt = q->lt, *le = q->le;
  const int32_t *ltX = q->ltX, *leX = q->leX, *ltY = q->ltY, *leY = q->leY;
  const double all = TP[mo];
  const int m = q->m;
  if (rk != 0) {
    const int32_t *same = q->same;
    for (int i = 0; i < m; i++) {
      const double win = TP[lt[i]] - PC[ltX[i]] - PC[ltY[i]];
      const double lose = all - TP[le[i]] - CT[x[i]] + PC[leX[i]] - CT[y[i]] + PC[leY[i]];
      const int sidx = same[i];
      const double compat = all - CT[x[i]] - CT[y[i]] + (sidx >= 0 ? reach[sidx] : 0);
      out[pIdx[i]] += amt * (win - lose) - rk * compat;
    }
    return;
  }
  for (int i = 0; i < m; i++) {
    const double win = TP[lt[i]] - PC[ltX[i]] - PC[ltY[i]];
    const double lose = all - TP[le[i]] - CT[x[i]] + PC[leX[i]] - CT[y[i]] + PC[leY[i]];
    out[pIdx[i]] += amt * (win - lose);
  }
}

static void matvec(const Mat *mat, int p, const double *r, double *restrict y, double v) {
  const int8_t *A = p == 0 ? mat->MT : mat->M;
  const int nO = p == 0 ? N[1] : N[0], nP = p == 0 ? N[0] : N[1];
  const double sv = p == 0 ? v : -v;
  for (int j = 0; j < nO; j++) {
    const double rj = r[j];
    if (rj == 0) continue;
    const double rv = rj * sv;
    const int8_t *restrict row = A + (size_t)j * nP;
    for (int h = 0; h < nP; h++) y[h] += rv * row[h];
  }
}

static void eval_matrix(Scratch *s, int node, int p, const double *reach, double *out) {
  if (nrk[node] != 0) fold_pass(s, p, reach, out, -nrk[node]);
  const int o = 1 - p, nP = N[p], nO = N[o];
  if (!(nflags[node] & 2)) {
    const Mat *mat = &mats[nref[node]];
    matvec(mat, p, reach, out, namt[node] * mat->scale);
    return;
  }
  const Chance *cs = &chs[nref[node]];
  const int k = 52 - 3 - 4; // a flop all-in: two cards to come
  const double v = namt[node] / (k * (k - 1));
  double *RP = s->tmpR, *Y = s->tmpY;
  for (int slot = 0; slot < cs->nReps; slot++) {
    const Mat *M = &mats[cs->matIds[slot]];
    for (int q = cs->orbOff[slot]; q < cs->orbOff[slot + 1]; q++) {
      const int g = cs->orb[q];
      if (g == 0) { matvec(M, p, reach, out, v); continue; }
      const int32_t *F = permMap[g][o], *G = permMap[PERM_INV[g]][p];
      for (int j = 0; j < nO; j++) RP[j] = reach[F[j]];
      memset(Y, 0, sizeof(double) * nP);
      matvec(M, p, RP, Y, v);
      for (int h = 0; h < nP; h++) out[h] += Y[G[h]];
    }
  }
}

// ---------------------------------------------------------- decision nodes ---
static void average_strategy(const float *restrict sum, int A, int n, double *restrict S, int stride, double *restrict TOT) {
  memset(TOT, 0, sizeof(double) * n);
  for (int a = 0; a < A; a++) {
    const float *restrict b = sum + (size_t)a * n;
    for (int h = 0; h < n; h++) TOT[h] += b[h];
  }
  for (int h = 0; h < n; h++) { const double t = TOT[h]; TOT[h] = t > 0 ? 1 / t : -1; }
  const double u = 1.0 / A;
  for (int a = 0; a < A; a++) {
    const float *restrict b = sum + (size_t)a * n;
    double *restrict Sa = S + (size_t)a * stride;
    for (int h = 0; h < n; h++) { const double inv = TOT[h]; Sa[h] = inv > 0 ? b[h] * inv : u; }
  }
}

static void regret_totals(const float *restrict reg, int A, int n, double *restrict INV, double *restrict FLAG) {
  memset(INV, 0, sizeof(double) * n);
  for (int a = 0; a < A; a++) {
    const float *restrict b = reg + (size_t)a * n;
    for (int h = 0; h < n; h++) { const double r = b[h]; INV[h] += r + fabs(r); }
  }
  const double u = 1.0 / A;
  for (int h = 0; h < n; h++) {
    const double t = INV[h];
    if (t > 0) { INV[h] = 1 / t; FLAG[h] = 0; } else { INV[h] = 0; FLAG[h] = u; }
  }
}

static inline int any_positive(const double *R, int n) {
  for (int j = 0; j < n; j++) if (R[j] > 0) return 1; // reaches are never negative: same test as the JS sum > 0
  return 0;
}

static void eval_act_cfr(Scratch *s, int node, int p, const double *reach, double *out, int depth) {
  const int A = nKids[node], pl = nplayer[node];
  const int32_t *kids = kidsArr + kidOff[node];
  float *reg = arena + regOff[node];
  double *restrict INV = s->I + (size_t)depth * maxN, *restrict FLAG = s->F + (size_t)depth * maxN;
  if (pl == p) {
    const int n = N[p];
    double *Vs = s->V + (size_t)depth * maxA * maxN;
    regret_totals(reg, A, n, INV, FLAG);
    for (int a = 0; a < A; a++) {
      memset(Vs + (size_t)a * maxN, 0, sizeof(double) * n);
      traverse(s, kids[a], p, reach, Vs + (size_t)a * maxN, depth + 1, CFR);
    }
    double *restrict val = s->T + (size_t)depth * maxN;
    memset(val, 0, sizeof(double) * n);
    for (int a = 0; a < A; a++) {
      const double *restrict V = Vs + (size_t)a * maxN;
      const float *restrict r = reg + (size_t)a * n;
      for (int h = 0; h < n; h++) { const double x = r[h]; val[h] += ((x + fabs(x)) * INV[h] + FLAG[h]) * V[h]; }
    }
    for (int h = 0; h < n; h++) out[h] += val[h];
    // A subtree that zero reach (or nothing else) skipped catches up on the discounts it missed, as the JS solver.
    double k1 = g_k1, k2 = g_k2;
    const int t = g_iter, last = lastT[node];
    if (last != t - 1 && last >= 0) {
      const double dPos = v8_exp(LOGA[t] - LOGA[last]), dNeg = ldexp(1.0, last - t);
      k1 = (dPos + dNeg) / 2; k2 = (dPos - dNeg) / 2;
    }
    lastT[node] = t;
    for (int a = 0; a < A; a++) {
      const double *restrict V = Vs + (size_t)a * maxN;
      float *restrict r = reg + (size_t)a * n;
      for (int h = 0; h < n; h++) { const double x = r[h]; r[h] = (float)(k1 * x + k2 * fabs(x) + V[h] - val[h]); }
    }
    return;
  }
  const int nO = N[1 - p];
  float *sum = reg + (size_t)A * nO;
  double *restrict R = s->R + (size_t)depth * maxN;
  const double wT = g_wT;
  regret_totals(reg, A, nO, INV, FLAG);
  for (int a = 0; a < A; a++) {
    const float *restrict r = reg + (size_t)a * nO;
    float *restrict sm = sum + (size_t)a * nO;
    for (int j = 0; j < nO; j++) {
      const double x = r[j];
      const double cr = reach[j] * ((x + fabs(x)) * INV[j] + FLAG[j]);
      R[j] = cr;
      sm[j] = (float)(sm[j] + wT * cr);
    }
    if (!any_positive(R, nO)) continue;
    traverse(s, kids[a], p, R, out, depth + 1, CFR);
  }
}

static void eval_act(Scratch *s, int node, int p, const double *reach, double *out, int depth, int mode) {
  if (mode == CFR) { eval_act_cfr(s, node, p, reach, out, depth); return; }
  const int A = nKids[node], pl = nplayer[node], stride = maxN;
  const int32_t *kids = kidsArr + kidOff[node];
  double *S = s->S + (size_t)depth * maxA * maxN, *TOT = s->I + (size_t)depth * maxN;
  if (pl == p) {
    const int n = N[p];
    const float *sum = arena + regOff[node] + (size_t)A * n;
    double *Vs = s->V + (size_t)depth * maxA * maxN;
    if (mode == AVG) average_strategy(sum, A, n, S, stride, TOT);
    for (int a = 0; a < A; a++) {
      memset(Vs + (size_t)a * maxN, 0, sizeof(double) * n);
      traverse(s, kids[a], p, reach, Vs + (size_t)a * maxN, depth + 1, mode);
    }
    if (mode == BEST) {
      for (int h = 0; h < n; h++) {
        double m = Vs[h];
        for (int a = 1; a < A; a++) { const double v = Vs[(size_t)a * maxN + h]; if (v > m) m = v; }
        out[h] += m;
      }
      return;
    }
    for (int a = 0; a < A; a++) {
      const double *V = Vs + (size_t)a * maxN, *Sa = S + (size_t)a * stride;
      for (int h = 0; h < n; h++) out[h] += Sa[h] * V[h];
    }
    return;
  }
  const int nO = N[1 - p];
  const float *sum = arena + regOff[node] + (size_t)A * nO;
  average_strategy(sum, A, nO, S, stride, TOT);
  double *R = s->R + (size_t)depth * maxN;
  for (int a = 0; a < A; a++) {
    const double *Sa = S + (size_t)a * stride;
    for (int j = 0; j < nO; j++) R[j] = reach[j] * Sa[j];
    if (!any_positive(R, nO)) continue;
    traverse(s, kids[a], p, R, out, depth + 1, mode);
  }
}

// ------------------------------------------------------------ chance nodes ---
// One card of a chance node: the child's values for p into T (zeroed for combos holding the card).
static void chance_card(Scratch *s, int node, int k, int p, const double *reach, double *T, int depth, int mode) {
  const Chance *cs = &chs[nref[node]];
  const int o = 1 - p, nO = N[o], nP = N[p];
  const List *Lp = &L[p], *Lo = &L[o];
  double *R = s->R + (size_t)depth * maxN;
  const int card = cs->reps[k];
  memcpy(R, reach, sizeof(double) * nO);
  for (int i = Lo->cardOff[card]; i < Lo->cardOff[card + 1]; i++) R[Lo->cardFlat[i]] = 0;
  memset(T, 0, sizeof(double) * nP);
  traverse(s, kidsArr[kidOff[node] + k], p, R, T, depth + 1, mode);
  for (int i = Lp->cardOff[card]; i < Lp->cardOff[card + 1]; i++) T[Lp->cardFlat[i]] = 0;
}

static void chance_add(int node, int k, int p, const double *T, double *out) {
  const Chance *cs = &chs[nref[node]];
  const int nP = N[p];
  const double w = namt[node];
  for (int q = cs->orbOff[k]; q < cs->orbOff[k + 1]; q++) {
    const int g = cs->orb[q];
    if (g == 0) { for (int h = 0; h < nP; h++) out[h] += w * T[h]; }
    else { const int32_t *G = permMap[PERM_INV[g]][p]; for (int h = 0; h < nP; h++) out[h] += w * T[G[h]]; }
  }
}

static void run_job(Scratch *s) {
  const int nReps = chs[nref[job.node]].nReps;
  for (;;) {
    const int k = atomic_fetch_add(&jobNext, 1);
    if (k >= nReps) break;
    chance_card(s, job.node, k, job.p, job.reach, taskT + (size_t)k * maxN, job.depth, job.mode);
  }
}

static void *worker(void *arg) {
  Scratch *s = (Scratch *)arg;
  int seen = 0;
  for (;;) {
    pthread_mutex_lock(&mu);
    while (jobGen == seen && !quit) pthread_cond_wait(&cvGo, &mu);
    if (quit) { pthread_mutex_unlock(&mu); return NULL; }
    seen = jobGen;
    pthread_mutex_unlock(&mu);
    run_job(s);
    pthread_mutex_lock(&mu);
    if (--jobActive == 0) pthread_cond_signal(&cvDone);
    pthread_mutex_unlock(&mu);
  }
}

static void eval_chance(Scratch *s, int node, int p, const double *reach, double *out, int depth, int mode) {
  const Chance *cs = &chs[nref[node]];
  if ((nflags[node] & 1) && nThreads > 1 && s == &scr[0]) { // first chance level: one card per task
    job.node = node; job.p = p; job.depth = depth; job.mode = mode; job.reach = reach;
    atomic_store(&jobNext, 0);
    pthread_mutex_lock(&mu);
    jobGen++; jobActive = nThreads - 1;
    pthread_cond_broadcast(&cvGo);
    pthread_mutex_unlock(&mu);
    run_job(s);
    pthread_mutex_lock(&mu);
    while (jobActive > 0) pthread_cond_wait(&cvDone, &mu);
    pthread_mutex_unlock(&mu);
    for (int k = 0; k < cs->nReps; k++) chance_add(node, k, p, taskT + (size_t)k * maxN, out);
    return;
  }
  double *T = s->T + (size_t)depth * maxN;
  for (int k = 0; k < cs->nReps; k++) {
    chance_card(s, node, k, p, reach, T, depth, mode);
    chance_add(node, k, p, T, out);
  }
}

static void traverse(Scratch *s, int node, int p, const double *reach, double *out, int depth, int mode) {
  switch (ntype[node]) {
    case FOLD: fold_pass(s, p, reach, out, nplayer[node] == p ? -namt[node] : (nrk[node] != 0 ? namt[node] - nrk[node] : namt[node])); return;
    case SHOW: showdown_walk(s, &qs[2 * nref[node] + p], reach, out, namt[node], nrk[node]); return;
    case EQ: eval_matrix(s, node, p, reach, out); return;
    case CHANCE: eval_chance(s, node, p, reach, out, depth, mode); return;
    default: eval_act(s, node, p, reach, out, depth, mode); return;
  }
}

// ---------------------------------------------------------------- loading ---
static const uint8_t *cur;
static const void *take(size_t bytes) { const void *p = cur; cur += (bytes + 7) & ~(size_t)7; return p; }
static const int32_t *ti32(size_t n) { return (const int32_t *)take(n * 4); }
static const double *tf64(size_t n) { return (const double *)take(n * 8); }

static void *xalloc(size_t bytes) { void *p = aligned_alloc(64, (bytes + 63) & ~(size_t)63); if (!p) { fprintf(stderr, "out of memory\n"); exit(2); } memset(p, 0, bytes); return p; }

static void load(const char *file) {
  int fd = open(file, O_RDONLY);
  if (fd < 0) { perror(file); exit(2); }
  struct stat st; fstat(fd, &st);
  cur = mmap(NULL, st.st_size, PROT_READ, MAP_PRIVATE, fd, 0);
  if (cur == MAP_FAILED) { perror("mmap"); exit(2); }
  const int32_t *H = ti32(16);
  if (H[0] != 0x31544650 || H[1] != 1) { fprintf(stderr, "not a v1 tree file\n"); exit(2); }
  N[0] = H[2]; N[1] = H[3]; maxA = H[4]; maxDepth = H[5]; nNodes = H[6];
  const int kTot = H[7]; nSd = H[8]; nMat = H[9]; nCh = H[10]; hasRake = H[11]; nIter = H[12]; rootStreet = H[13];
  maxN = N[0] > N[1] ? N[0] : N[1];
  rootPot = tf64(1)[0];
  for (int p = 0; p < 2; p++) {
    L[p].n = N[p]; L[p].w = tf64(N[p]); L[p].c1 = ti32(N[p]); L[p].c2 = ti32(N[p]); L[p].same = ti32(N[p]);
    L[p].cardOff = ti32(53); L[p].cardFlat = ti32(L[p].cardOff[52]);
  }
  PERM_INV = ti32(24); permPresent = ti32(24);
  for (int g = 0; g < 24; g++) if (permPresent[g]) { permMap[g][0] = ti32(N[0]); permMap[g][1] = ti32(N[1]); }
  chs = xalloc(sizeof(Chance) * (nCh ? nCh : 1));
  for (int i = 0; i < nCh; i++) {
    const int32_t *h = ti32(2);
    chs[i].nReps = h[0]; chs[i].reps = ti32(h[0]); chs[i].orbOff = ti32(h[0] + 1);
    chs[i].orb = ti32(chs[i].orbOff[h[0]]); chs[i].matIds = ti32(h[0]);
  }
  qs = xalloc(sizeof(Query) * (nSd ? 2 * nSd : 1));
  for (int i = 0; i < 2 * nSd; i++) {
    const int32_t *h = ti32(4);
    Query *q = &qs[i];
    q->m = h[0]; q->mo = h[1];
    q->oIdx = ti32(q->mo); q->flat = ti32(h[2]); q->fOff = ti32(53); q->pcOff = ti32(53);
    q->pIdx = ti32(q->m); q->x = ti32(q->m); q->y = ti32(q->m);
    q->lt = ti32(q->m); q->le = ti32(q->m); q->ltX = ti32(q->m); q->leX = ti32(q->m); q->ltY = ti32(q->m); q->leY = ti32(q->m);
    q->same = ti32(q->m);
  }
  mats = xalloc(sizeof(Mat) * (nMat ? nMat : 1));
  for (int i = 0; i < nMat; i++) {
    mats[i].scale = tf64(1)[0];
    mats[i].M = take((size_t)N[0] * N[1]); mats[i].MT = take((size_t)N[0] * N[1]);
  }
  ntype = take(nNodes); nplayer = take(nNodes); nflags = take(nNodes);
  nKids = ti32(nNodes); kidOff = ti32(nNodes); nref = ti32(nNodes);
  namt = tf64(nNodes); nrk = tf64(nNodes); kidsArr = ti32(kTot);
  K1 = tf64(nIter); K2 = tf64(nIter); WT = tf64(nIter); LOGA = tf64(nIter);
  lastT = xalloc(sizeof(int32_t) * nNodes);
  for (int i = 0; i < nNodes; i++) lastT[i] = -1;

  regOff = xalloc(sizeof(uint64_t) * nNodes);
  uint64_t top = 0;
  for (int i = 0; i < nNodes; i++) if (ntype[i] == ACT) { regOff[i] = top; top += 2ull * nKids[i] * N[nplayer[i]]; }
  arenaFloats = top;
  arena = mmap(NULL, top * 4 + 4096, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS | MAP_NORESERVE, -1, 0);
  if (arena == MAP_FAILED) { perror("arena"); exit(2); }
  madvise(arena, top * 4 + 4096, MADV_HUGEPAGE);

  // Normaliser: total weight of compatible (oop, ip) combo pairs (as makeApi).
  double CS[52] = { 0 }, tot = 0;
  for (int j = 0; j < N[1]; j++) { tot += L[1].w[j]; CS[L[1].c1[j]] += L[1].w[j]; CS[L[1].c2[j]] += L[1].w[j]; }
  pairWeight = 0;
  for (int h = 0; h < N[0]; h++) {
    const int sidx = L[0].same[h];
    pairWeight += L[0].w[h] * (tot - CS[L[0].c1[h]] - CS[L[0].c2[h]] + (sidx >= 0 ? L[1].w[sidx] : 0));
  }
}

static void scratch_init(Scratch *s) {
  const size_t D = maxDepth + 2;
  s->S = xalloc(8 * D * maxA * maxN); s->V = xalloc(8 * D * maxA * maxN);
  s->R = xalloc(8 * D * maxN); s->T = xalloc(8 * D * maxN); s->I = xalloc(8 * D * maxN); s->F = xalloc(8 * D * maxN);
  s->tmpR = xalloc(8 * maxN); s->tmpY = xalloc(8 * maxN); s->CS = xalloc(8 * 54);
  s->TP = xalloc(8 * (maxN + 1)); s->PC = xalloc(8 * (2 * maxN + 53));
}

// ------------------------------------------------------------------- solve ---
static double *rootOut;
static double value(int p, int mode) {
  memset(rootOut, 0, sizeof(double) * maxN);
  traverse(&scr[0], 0, p, L[1 - p].w, rootOut, 0, mode);
  double v = 0;
  for (int h = 0; h < N[p]; h++) v += L[p].w[h] * rootOut[h];
  return v / pairWeight;
}
static double maxGain; /* DECISIONS D3: the larger of the two players' gains, % of pot; set by exploitability() */
static double exploitability(void) {
  const double br0 = value(0, BEST), br1 = value(1, BEST);
  const double v0 = value(0, AVG), v1 = value(1, AVG);
  maxGain = (br0 - v0 > br1 - v1 ? br0 - v0 : br1 - v1) / rootPot * 100;
  if (!hasRake) return ((br0 + br1) / 2) / rootPot * 100;
  return ((br0 - v0 + br1 - v1) / 2) / rootPot * 100;
}
static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }

int main(int argc, char **argv) {
  if (argc < 2) { fprintf(stderr, "usage: solve tree.bin [--threads T] [--iters N] [--check C] [--target PCT] [--gain-target PCT] [--secs S] [--dump f] [--out f]\n"); return 2; }
  int iters = 100, check = 10; double target = -1, gainTarget = -1, secs = 1e18; const char *dump = NULL, *outFile = NULL;
  for (int i = 2; i + 1 < argc; i += 2) {
    if (!strcmp(argv[i], "--threads")) nThreads = atoi(argv[i + 1]);
    else if (!strcmp(argv[i], "--iters")) iters = atoi(argv[i + 1]);
    else if (!strcmp(argv[i], "--check")) check = atoi(argv[i + 1]);
    else if (!strcmp(argv[i], "--target")) target = atof(argv[i + 1]);
    else if (!strcmp(argv[i], "--gain-target")) gainTarget = atof(argv[i + 1]);
    else if (!strcmp(argv[i], "--secs")) secs = atof(argv[i + 1]);
    else if (!strcmp(argv[i], "--dump")) dump = argv[i + 1];
    else if (!strcmp(argv[i], "--out")) outFile = argv[i + 1];
    else { fprintf(stderr, "unknown option %s\n", argv[i]); return 2; }
  }
  const double t0 = now();
  load(argv[1]);
  if (iters > nIter) { fprintf(stderr, "tree file holds constants for %d passes only\n", nIter); return 2; }
  if (nThreads < 1) nThreads = 1;
  scr = xalloc(sizeof(Scratch) * nThreads);
  for (int i = 0; i < nThreads; i++) scratch_init(&scr[i]);
  taskT = xalloc(8 * (size_t)52 * maxN);
  rootOut = xalloc(8 * maxN);
  pthread_t *th = xalloc(sizeof(pthread_t) * nThreads);
  for (int i = 1; i < nThreads; i++) pthread_create(&th[i], NULL, worker, &scr[i]);
  fprintf(stderr, "{\"loaded\":%.2f,\"nodes\":%d,\"arenaGB\":%.3f,\"threads\":%d}\n", now() - t0, nNodes, arenaFloats * 4 / 1e9, nThreads);

  const double t1 = now();
  int it = 0; double ex = -1;
  while (it < iters) {
    g_k1 = K1[it]; g_k2 = K2[it]; g_wT = WT[it]; g_iter = it;
    for (int p = 0; p < 2; p++) { memset(rootOut, 0, sizeof(double) * maxN); traverse(&scr[0], 0, p, L[1 - p].w, rootOut, 0, CFR); }
    it++;
    if (check > 0 && (it % check == 0 || it == iters)) {
      const double tc = now();
      ex = exploitability();
      fprintf(stderr, "{\"it\":%d,\"secs\":%.2f,\"exploit\":%.12g,\"gain\":%.12g,\"checkSecs\":%.2f}\n", it, now() - t1, ex, maxGain, now() - tc);
      if (target >= 0 && ex <= target) break;
      if (gainTarget >= 0 && maxGain <= gainTarget) break;
    }
    if (now() - t1 > secs) break;
  }
  const double solveSecs = now() - t1;
  if (ex < 0 || (check > 0 && it % check != 0 && it != iters)) ex = exploitability();
  const double v0 = value(0, AVG), v1 = value(1, AVG), b0 = value(0, BEST), b1 = value(1, BEST);
  struct rusage ru; getrusage(RUSAGE_SELF, &ru);
  printf("{\"it\":%d,\"secs\":%.3f,\"exploit\":%.17g,\"evs\":[%.17g,%.17g],\"br\":[%.17g,%.17g],\"rssGB\":%.3f,\"arenaGB\":%.3f,\"threads\":%d}\n",
         it, solveSecs, ex, v0, v1, b0, b1, ru.ru_maxrss / 1048576.0, arenaFloats * 4 / 1e9, nThreads);
  if (dump) { // every regret and strategy-sum float, in node order (parity check)
    FILE *f = fopen(dump, "wb");
    if (!f) { perror(dump); return 2; }
    fwrite(arena, 4, arenaFloats, f); fclose(f);
  }
  if (outFile) { // strategy sums of every decision on the solve's first street, in node order
    FILE *f = fopen(outFile, "wb");
    if (!f) { perror(outFile); return 2; }
    for (int i = 0; i < nNodes; i++) if (ntype[i] == ACT && (nflags[i] & 4)) {
      const size_t len = (size_t)nKids[i] * N[nplayer[i]];
      fwrite(arena + regOff[i] + len, 4, len, f);
    }
    fclose(f);
  }
  pthread_mutex_lock(&mu); quit = 1; pthread_cond_broadcast(&cvGo); pthread_mutex_unlock(&mu);
  for (int i = 1; i < nThreads; i++) pthread_join(th[i], NULL);
  return 0;
}

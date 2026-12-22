// Equity of every hand class on every flop, per spot and role (to cancel board luck in fit.mjs).  eqall <in.bin> <out.bin> <runouts> <threads>
// in: int nSpots, nFlops; int flops[nFlops][3]; float range[nSpots][2][1326] (oop, ip).  out: float Q[nSpots][2][nFlops][169] (sum over live combos), then uint8 N[nFlops][169]
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <pthread.h>
#define main solve_main
#include "solve.c"
#undef main
static int nS, nF, RUN, TH; static int *FL; static float *RG, *OUTQ; static uint8_t *OUTN; static int A1[1326], A2[1326], KL[1326];
static int cmp(const void *a, const void *b) { int64_t x = *(int64_t *)a, y = *(int64_t *)b; return x < y ? -1 : x > y; }
static void *wk(void *v) { long me = (long)v; double *num = malloc(sizeof(double) * nS * 2 * 1326), *den = malloc(sizeof(double) * nS * 2 * 1326);
  for (int f = me; f < nF; f += TH) { int *b = FL + 3 * f; uint32_t s = 7919u * (f + 1) | 1; for (int i = 0; i < 20; i++) rng(&s); memset(num, 0, sizeof(double) * nS * 2 * 1326); memset(den, 0, sizeof(double) * nS * 2 * 1326);
    for (int r = 0; r < RUN; r++) { int h[7]; uint64_t u = 1ull << b[0] | 1ull << b[1] | 1ull << b[2]; h[2] = b[0]; h[3] = b[1]; h[4] = b[2]; for (int j = 5; j < 7; j++) { int c; do c = rnd(&s) * 52; while (u >> c & 1); u |= 1ull << c; h[j] = c; }
      int64_t o[1326]; int n = 0; for (int i = 0; i < 1326; i++) if (!(u >> A1[i] & 1) && !(u >> A2[i] & 1)) { h[0] = A1[i]; h[1] = A2[i]; o[n++] = (int64_t)eval7(h) << 16 | i; } qsort(o, n, 8, cmp);
      for (int sp = 0; sp < nS; sp++) for (int ro = 0; ro < 2; ro++) { const float *w = RG + ((size_t)sp * 2 + 1 - ro) * 1326; double *nu = num + ((size_t)sp * 2 + ro) * 1326, *de = den + ((size_t)sp * 2 + ro) * 1326, cT[52] = {0}, cL[52] = {0}, T = 0, L = 0; for (int i = 0; i < n; i++) { int x = o[i] & 65535; T += w[x]; cT[A1[x]] += w[x]; cT[A2[x]] += w[x]; }
        for (int i = 0; i < n;) { int j = i; double gT = 0, gC[52] = {0}; while (j < n && o[j] >> 16 == o[i] >> 16) { int x = o[j++] & 65535; gT += w[x]; gC[A1[x]] += w[x]; gC[A2[x]] += w[x]; } for (int q = i; q < j; q++) { int x = o[q] & 65535, a = A1[x], c = A2[x]; nu[x] += L - cL[a] - cL[c] + (gT - gC[a] - gC[c] + w[x]) / 2; de[x] += T - cT[a] - cT[c] + w[x]; } for (int c = 0; c < 52; c++) cL[c] += gC[c]; L += gT; i = j; } } }
    for (int sp = 0; sp < nS; sp++) for (int ro = 0; ro < 2; ro++) { float *q = OUTQ + (((size_t)sp * 2 + ro) * nF + f) * 169; for (int i = 0; i < 1326; i++) { size_t k = ((size_t)sp * 2 + ro) * 1326 + i; if (den[k] > 0) q[KL[i]] += num[k] / den[k]; } }
    for (int i = 0; i < 1326; i++) { int bad = 0; for (int j = 0; j < 3; j++) if (A1[i] == b[j] || A2[i] == b[j]) bad = 1; if (!bad) OUTN[f * 169 + KL[i]]++; } } return 0; }
int main(int c, char **v) { size_t n; int *g = (int *)slurp(v[1], &n); nS = g[0]; nF = g[1]; FL = g + 2; RG = (float *)(FL + 3 * nF); RUN = atoi(v[3]); TH = atoi(v[4]); int k = 0; for (int a = 0; a < 52; a++) for (int b = a + 1; b < 52; b++) { A1[k] = a; A2[k] = b; KL[k++] = hcls(a, b); }
  size_t sz = (size_t)nS * 2 * nF * 169; OUTQ = calloc(sz, 4); OUTN = calloc(nF * 169, 1); pthread_t t[64]; for (long i = 0; i < TH; i++) pthread_create(t + i, 0, wk, (void *)i); for (int i = 0; i < TH; i++) pthread_join(t[i], 0); FILE *h = fopen(v[2], "wb"); fwrite(OUTQ, 4, sz, h); fwrite(OUTN, 1, nF * 169, h); fclose(h); return 0; }

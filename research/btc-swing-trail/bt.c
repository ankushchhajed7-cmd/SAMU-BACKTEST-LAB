// SAMU Backtest Lab — BTC SWING TRAIL (Ankush 26 Dec 2026)
// Bitcoin Dad ki website par likhe niyam (ZigZag 12 par stop order, M15 + M30 + H1, 72 ghante) + Ankush ke 2 badlaav:
//   (1) fixed TP nahi, sirf trailing SL   (2) SL $1 (0.01 lot = BTC 100). Muqabla: SL $2.50 (250) aur mool SL250/TP400/trail50.
// Bhaav: Binance BTCUSDT = bid, ask = bid + spread. $ sab 0.01 lot (1 lot = 1 BTC) par.
// Bar chhota jitna ho utna achha (1 second). Bar ke andar: pehle purane SL ki jaanch, phir fill, phir trailing (agle bar se lagu).
// gcc -O3 -march=native -o bt bt.c -lm ;  ./bt data.bin [--from T --to T] [--trades file]
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
#include <time.h>
#include <sys/mman.h>
typedef struct { uint32_t t; float o, h, l, c; } Bar;
typedef struct { uint32_t at; int8_t buy, tf; double px; uint32_t st; } Ev;   // at = is waqt se lagega, st = swing bar ka waqt

static long *TrI, NTr, *SlI, NSl; static double *TrL, *SlL; static int8_t *TrB, *SlB; static int REC;   // calibration: har fill / SL ka tick aur level
static Bar *D; static long N;
typedef struct { uint32_t t; uint16_t ms, z; float p; } Tick; static Tick *K;                  // tick file (aggTrades) ho to K
static inline Bar bar(long i) { if (K) { float p = K[i].p; return (Bar){K[i].t, p, p, p, p}; } return D[i]; }
static inline int64_t tms(long i) { return K ? K[i].t * 1000LL + K[i].ms : D[i].t * 1000LL; }
static const int TFS[3] = {900, 1800, 3600};
static const char *TFN[3] = {"M15", "M30", "H1"};
static Ev *E; static long NE, CE;
static void addEv(Ev e) { if (NE == CE) { CE = CE ? CE * 2 : 4096; E = realloc(E, CE * sizeof(Ev)); } E[NE++] = e; }
static int cmpEv(const void *a, const void *b) {
  const Ev *x = a, *y = b; if (x->at != y->at) return x->at < y->at ? -1 : 1; if (x->tf != y->tf) return x->tf - y->tf; return x->buy - y->buy;
}

// ---- MT5 ka ZigZag (Examples/ZigZag.mq5: Depth, Deviation, Backstep) bar-dar-bar, bina bhavishya dekhe ----
typedef struct { int es; double lh, ll; int hp, lp; } Sel;
static void selStep(Sel *s, int i, const double *HM, const double *LM) {
  if (s->es == 0) {
    if (HM[i] != 0) { s->lh = HM[i]; s->hp = i; s->es = -1; }
    if (LM[i] != 0) { s->ll = LM[i]; s->lp = i; s->es = 1; }
  } else if (s->es == 1) {                                   // aakhri pivot LOW, ab peak dhoondh rahe
    if (LM[i] != 0 && LM[i] < s->ll && HM[i] == 0) { s->ll = LM[i]; s->lp = i; }
    if (HM[i] != 0 && LM[i] == 0) { s->lh = HM[i]; s->hp = i; s->es = -1; }
  } else {
    if (HM[i] != 0 && HM[i] > s->lh && LM[i] == 0) { s->lh = HM[i]; s->hp = i; }
    if (LM[i] != 0 && HM[i] == 0) { s->ll = LM[i]; s->lp = i; s->es = 1; }
  }
}
static void swings(int tfi, int depth, double dev, int back) {
  int tf = TFS[tfi]; long cap = (bar(N - 1).t - bar(0).t) / tf + 3;
  double *H = malloc(cap * 8), *L = malloc(cap * 8), *HM = calloc(cap, 8), *LM = calloc(cap, 8); uint32_t *T = malloc(cap * 4), *TE = malloc(cap * 4);
  long n = 0; uint32_t cur = 0;
  for (long i = 0; i < N; i++) {
    Bar q = bar(i); uint32_t b = q.t / tf * tf;
    if (n == 0 || b != cur) { cur = b; T[n] = b; H[n] = q.h; L[n] = q.l; if (n) TE[n - 1] = q.t; n++; }
    else { if (q.h > H[n - 1]) H[n - 1] = q.h; if (q.l < L[n - 1]) L[n - 1] = q.l; }
  }
  Sel base = {0}; int emH = -1, emL = -1; double lastL = 0, lastH = 0;
  for (long i = depth - 1; i < n - 1; i++) {                 // n-1 (aakhri) bar abhi khula hai
    double lo = L[i], hi = H[i];
    for (int k = 1; k < depth; k++) { if (L[i - k] < lo) lo = L[i - k]; if (H[i - k] > hi) hi = H[i - k]; }
    double v = lo;
    if (v == lastL) v = 0; else { lastL = v; if (L[i] - v > dev) v = 0; else for (int k = 1; k <= back && i - k >= 0; k++) if (LM[i - k] != 0 && LM[i - k] > v) LM[i - k] = 0; }
    LM[i] = L[i] == v ? v : 0;
    v = hi;
    if (v == lastH) v = 0; else { lastH = v; if (v - H[i] > dev) v = 0; else for (int k = 1; k <= back && i - k >= 0; k++) if (HM[i - k] != 0 && HM[i - k] < v) HM[i - k] = 0; }
    HM[i] = H[i] == v ? v : 0;
    if (i - back >= depth - 1) selStep(&base, i - back, HM, LM);   // jo map ab nahi badlega
    Sel s = base; for (long k = i - back + 1; k <= i; k++) if (k >= depth - 1) selStep(&s, k, HM, LM);
    if (i < 100) { if (s.es == 1) emH = s.hp; if (s.es == -1) emL = s.lp; continue; }
    if (s.es == 1 && s.lh > 0 && s.hp > emH) { emH = s.hp; addEv((Ev){TE[i], 1, tfi, H[s.hp], T[s.hp]}); }   // low ban gaya -> pichhla high pakka
    if (s.es == -1 && s.ll > 0 && s.lp > emL) { emL = s.lp; addEv((Ev){TE[i], 0, tfi, L[s.lp], T[s.lp]}); }
  }
  free(H); free(L); free(HM); free(LM); free(T); free(TE);
}

typedef struct {
  double sl, tp, ts, td;      // BTC doori: SL, TP (0 = nahi), trailing start, trailing doori
  double spread, slip;        // slip: har stop fill aur SL par itna bura
  int perTF;                  // har timeframe par max khule trade (0 = koi had nahi)
  double dayLoss;             // $ (0 = nahi) — us din ka band hua nuksaan itna ho to din bhar naya trade nahi
  int expH; int tfmask; int rnd; // rnd > 0: trigger par disha sikke se (control)
  int lat;                    // 1 = der wali fill: chhua jaane wale second ke CLOSE par (agar bura ho) — tez move ka slippage
  int dms;                    // tick par: order bharne, SL kaatne aur trailing SL pahunchne me itni milli-second der (asli us waqt ka bhaav)
  int xE, xS; double tE, tS;   // EXNESS jaisi fill (tick par): xE ms baad bhaav level se tE se zyada bura ho to us bhaav par, warna theek level par. xS / tS = SL ke liye
  int slFromLevel;            // 1 = SL order ke level se (mool), 0 = asli fill se
} Cfg;
typedef struct { int buy, tf; double op, sl, tp; uint32_t ot; double sl0; long act; } Pos;
typedef struct { double px; uint32_t exp; int tf; } Pend;
typedef struct {
  int n, w, full; double net, gw, gl, dd, worst, best; double y[10], m[140]; int yn[10], tfn[3], bn; double tfnet[3], bnet; double hold; int maxls; double h1, h2; int haltDays; int maxOpen;
} Res;
static uint64_t rs; static double rnd01(void) { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return (rs >> 11) / 9007199254740992.0; }
static int ymOf(uint32_t t, int *y) { time_t x = t; struct tm g; gmtime_r(&x, &g); *y = g.tm_year + 1900; return (g.tm_year + 1900 - 2021) * 12 + g.tm_mon; }

static Res run(const Cfg *c, long a, long b, FILE *tf) {
  Res R; memset(&R, 0, sizeof R); R.worst = 1e9; R.best = -1e9;
  static Pend B[4096], S[4096]; int nb = 0, ns = 0; Pos P[256]; int np = 0; int openTF[3] = {0};
  double minB = 1e18, maxS = -1e18, eq = 0, pk = 0, day = 0; uint32_t dn = 0; int halt = 0, ls = 0; long e = 0; uint32_t nextExp = 0xffffffff;
  double sp = c->spread, sl_ = c->slip; Bar xb = bar(a); uint32_t mid = xb.t + (bar(b - 1).t - xb.t) / 2; long lg = a; int del = c->dms > 0 && K;
  rs = 88172645463325252ULL ^ ((uint64_t)(c->rnd + 1) * 0x9E3779B97F4A7C15ULL);
  while (e < NE && E[e].at < xb.t) e++;
  #define RECALC() do { minB = 1e18; maxS = -1e18; nextExp = 0xffffffff; for (int q = 0; q < nb; q++) { if (B[q].px < minB) minB = B[q].px; if (B[q].exp < nextExp) nextExp = B[q].exp; } for (int q = 0; q < ns; q++) { if (S[q].px > maxS) maxS = S[q].px; if (S[q].exp < nextExp) nextExp = S[q].exp; } } while (0)
  #define CLOSE(k, px_, why) do { Pos *p = &P[k]; double pl = (p->buy ? (px_) - p->op : p->op - (px_)) * 0.01; int yy; int mi = ymOf(x->t, &yy); \
    R.n++; R.net += pl; eq += pl; day += pl; if (pl > 0) { R.w++; R.gw += pl; ls = 0; } else { R.gl -= pl; ls++; if (ls > R.maxls) R.maxls = ls; } \
    if (pl <= -(p->sl0 * 0.01) * 0.95) R.full++; if (pl < R.worst) R.worst = pl; if (pl > R.best) R.best = pl; \
    if (yy >= 2021 && yy < 2031) { R.y[yy - 2021] += pl; R.yn[yy - 2021]++; } if (mi >= 0 && mi < 140) R.m[mi] += pl; R.tfn[p->tf]++; R.tfnet[p->tf] += pl; if (p->buy) { R.bn++; R.bnet += pl; } \
    R.hold += x->t - p->ot; if (x->t < mid) R.h1 += pl; else R.h2 += pl; openTF[p->tf]--; \
    if (tf) fprintf(tf, "%u,%u,%s,%s,%.2f,%.2f,%.4f,%s\n", p->ot, x->t, TFN[p->tf], p->buy ? "BUY" : "SELL", p->op, (double)(px_), pl, why); \
    P[k] = P[--np]; } while (0)
  const Bar *x = &xb;
  #define LATER(px) LATERN(px, c->dms)
  #define LATERN(px, ms_) do { long j = i; int64_t lim = tms(i) + (ms_); while (j + 1 < b && tms(j + 1) <= lim) j++; px = K[j].p; jj = j; } while (0)
  long jj = 0;
  for (long i = a; i < b; i++) {
    xb = bar(i); if (del) { int64_t z = tms(i) - c->dms; while (lg + 1 <= i && tms(lg + 1) <= z) lg++; } double o = x->o, h = x->h, l = x->l, cl = x->c;
    uint32_t d = x->t / 86400; if (d != dn) { dn = d; day = 0; halt = 0; }
    int ch = 0;
    if (x->t >= nextExp) { for (int q = nb - 1; q >= 0; q--) if (B[q].exp <= x->t) B[q] = B[--nb]; for (int q = ns - 1; q >= 0; q--) if (S[q].exp <= x->t) S[q] = S[--ns]; ch = 1; }
    while (e < NE && E[e].at <= x->t) {
      Ev *v = &E[e++]; if (!(c->tfmask >> v->tf & 1)) continue; Pend q = {v->px, x->t + c->expH * 3600u, v->tf};
      if (v->buy) { if (v->px > o + sp && nb < 4096) { B[nb++] = q; ch = 1; } } else if (v->px < o && ns < 4096) { S[ns++] = q; ch = 1; }
    }
    if (ch) RECALC();
    // 1) khule trade: purane SL / TP
    for (int k = np - 1; k >= 0; k--) {
      Pos *p = &P[k];
      if (del) {
        if (i <= p->act) continue; double q;
        if (p->buy ? o <= p->sl : o + sp >= p->sl) {
          if (REC) { SlI[NSl] = i; SlL[NSl] = p->sl; SlB[NSl++] = p->buy; }
          if (c->xE) { LATERN(q, c->xS); if (!p->buy) q += sp; double bad = p->buy ? p->sl - q : q - p->sl; if (bad <= c->tS) q = p->sl; CLOSE(k, p->buy ? q - sl_ : q + sl_, "SL"); }
          else { LATER(q); CLOSE(k, p->buy ? q - sl_ : q + sp + sl_, "SL"); } }
        else if (p->tp > 0 && (p->buy ? o >= p->tp : o + sp <= p->tp)) CLOSE(k, p->tp, "TP");
      } else if (p->buy) {
        if (o <= p->sl) CLOSE(k, (c->lat ? fmin(o, cl) : o) - sl_, "SL"); else if (l <= p->sl) CLOSE(k, (c->lat ? fmin(p->sl, cl) : p->sl) - sl_, "SL"); else if (p->tp > 0 && h >= p->tp) CLOSE(k, p->tp, "TP");
      } else {
        if (o + sp >= p->sl) CLOSE(k, (c->lat ? fmax(o, cl) : o) + sp + sl_, "SL"); else if (h + sp >= p->sl) CLOSE(k, (c->lat ? fmax(p->sl, cl + sp) : p->sl) + sl_, "SL"); else if (p->tp > 0 && l + sp <= p->tp) CLOSE(k, p->tp, "TP");
      }
      if (c->dayLoss > 0 && !halt && day <= -c->dayLoss + 0.005) { halt = 1; R.haltDays++; }
    }
    int old = np;
    // 2) stop order fill
    if (h + sp >= minB || l <= maxS) {
      for (int side = 1; side >= 0; side--) {
        Pend *Q = side ? B : S; int *nq = side ? &nb : &ns;
        for (;;) {                                                                             // jo level pehle aata hai wahi pehle
          int q = -1; for (int z = 0; z < *nq; z++) if ((side ? h + sp >= Q[z].px : l <= Q[z].px) && (q < 0 || (side ? Q[z].px < Q[q].px : Q[z].px > Q[q].px))) q = z;
          if (q < 0) break;
          Pend o_ = Q[q]; memmove(Q + q, Q + q + 1, (*nq - q - 1) * sizeof(Pend)); (*nq)--;
          if (halt || (c->perTF > 0 && openTF[o_.tf] >= c->perTF) || np >= 256) continue;      // level toot gaya, trade nahi
          int buy = side; if (c->rnd > 0) buy = rnd01() < 0.5;
          double lv = o_.px, f; 
          if (buy == side) { f = side ? fmax(lv, o + sp) : fmin(lv, o); if (c->lat) f = side ? fmax(f, cl + sp) : fmin(f, cl); f += side ? sl_ : -sl_; }
          else { f = side ? fmax(lv, o + sp) - sp : fmin(lv, o) + sp; if (c->lat) f = buy ? fmax(f, cl + sp) : fmin(f, cl); f += buy ? sl_ : -sl_; }                 // control: usi waqt ulti taraf market
          jj = 0; if (REC) { TrI[NTr] = i; TrL[NTr] = lv; TrB[NTr++] = side; }
          if (del && c->xE) {
            double q; LATERN(q, c->xE); double bad = side ? q + sp - lv : lv - q, mid = side ? lv - sp : lv;   // mid = us level par bid
            if (bad > c->tE) mid = q; else jj = i;
            f = buy ? mid + sp + sl_ : mid - sl_;
          } else if (del) { double q; LATER(q); f = buy ? q + sp + sl_ : q - sl_; }
          double bs = c->slFromLevel && buy == side ? lv : f;
          Pos p = {buy, o_.tf, f, buy ? bs - c->sl : bs + c->sl, c->tp > 0 ? (buy ? bs + c->tp : bs - c->tp) : 0, x->t, c->sl, jj};
          P[np++] = p; openTF[o_.tf]++; if (np > R.maxOpen) R.maxOpen = np;
          if (!del && ((buy && cl <= p.sl) || (!buy && cl + sp >= p.sl))) { int k = np - 1; CLOSE(k, buy ? cl : cl + sp, "SL"); if (old > np) old = np;
            if (c->dayLoss > 0 && !halt && day <= -c->dayLoss + 0.005) { halt = 1; R.haltDays++; } }
        }
      }
      RECALC();
    }
    // 3) trailing (agle bar se lagu); naye trade ke liye is bar ka sirf close
    if (np) {
      double fl = 0;
      for (int k = 0; k < np; k++) {
        Pos *p = &P[k];
        if (c->td > 0 && del) {
          if (lg >= p->act) { double f = K[lg].p; if (p->buy) { if (f - p->op >= c->ts && f - c->td > p->sl) p->sl = f - c->td; } else { f += sp; if (p->op - f >= c->ts && f + c->td < p->sl) p->sl = f + c->td; } }
        } else if (c->td > 0) {
          if (p->buy) { double f = p->ot == x->t ? cl : h; if (f - p->op >= c->ts && f - c->td > p->sl) p->sl = f - c->td; }
          else { double f = (p->ot == x->t ? cl : l) + sp; if (p->op - f >= c->ts && f + c->td < p->sl) p->sl = f + c->td; }
        }
        fl += (p->buy ? cl - p->op : p->op - cl - sp) * 0.01;
      }
      if (eq + fl > pk) pk = eq + fl; if (pk - eq - fl > R.dd) R.dd = pk - eq - fl;
    } else { if (eq > pk) pk = eq; if (pk - eq > R.dd) R.dd = pk - eq; }
  }
  while (np) { int k = np - 1; CLOSE(k, P[k].buy ? xb.c : xb.c + sp, "END"); }
  return R;
}
static void out(const char *name, const Cfg *c, const Res *r) {
  printf("{\"name\":\"%s\",\"sl\":%g,\"tp\":%g,\"ts\":%g,\"td\":%g,\"spread\":%g,\"slip\":%g,\"perTF\":%d,\"dayLoss\":%g,\"tfmask\":%d,\"rnd\":%d,\"lat\":%d,\"dms\":%d,", name, c->sl, c->tp, c->ts, c->td, c->spread, c->slip, c->perTF, c->dayLoss, c->tfmask, c->rnd, c->lat, c->dms);
  printf("\"n\":%d,\"net\":%.2f,\"win\":%.1f,\"pf\":%.3f,\"dd\":%.2f,\"avg\":%.4f,\"avgWin\":%.3f,\"avgLoss\":%.3f,\"worst\":%.2f,\"best\":%.2f,\"full\":%d,\"maxls\":%d,\"holdMin\":%.1f,\"h1\":%.2f,\"h2\":%.2f,\"halt\":%d,\"maxOpen\":%d,\"buyN\":%d,\"buyNet\":%.2f,",
    r->n, r->net, r->n ? 100.0 * r->w / r->n : 0, r->gl > 0 ? r->gw / r->gl : 0, r->dd, r->n ? r->net / r->n : 0, r->w ? r->gw / r->w : 0, r->n - r->w ? -r->gl / (r->n - r->w) : 0, r->n ? r->worst : 0, r->n ? r->best : 0, r->full, r->maxls, r->n ? r->hold / r->n / 60 : 0, r->h1, r->h2, r->haltDays, r->maxOpen, r->bn, r->bnet);
  printf("\"tf\":{"); for (int i = 0; i < 3; i++) printf("%s\"%s\":[%d,%.2f]", i ? "," : "", TFN[i], r->tfn[i], r->tfnet[i]);
  printf("},\"year\":{"); int f = 0; for (int i = 0; i < 10; i++) if (r->yn[i]) printf("%s\"%d\":[%d,%.2f]", f++ ? "," : "", 2021 + i, r->yn[i], r->y[i]);
  printf("},\"month\":{"); f = 0; for (int i = 0; i < 140; i++) if (r->m[i] != 0) printf("%s\"%d-%02d\":%.2f", f++ ? "," : "", 2021 + i / 12, i % 12 + 1, r->m[i]);
  printf("}}\n"); fflush(stdout);
}
static Cfg mk(double sl, double tp, double ts, double td, double sp, double slip) { return (Cfg){sl, tp, ts, td, sp, slip, 1, 5, 72, 7, 0, 0, 0, 0, 0, 0, 0, 0}; }

static int cmpD(const void *a, const void *b) { double x = *(double *)a, y = *(double *)b; return x < y ? -1 : x > y; }
// ms itna chuno ki pN hisse order fisle aur (na fisle = 0 maan ke) ausat = target
static double calib(const long *I, const double *L, const int8_t *B, long n, int entry, double sp, double pN, double target, int *msOut, double *thOut) {
  double *v = malloc(n * 8), mean = 0; int lo = 0, hi = 20000;
  while (lo < hi) {
    int ms = (lo + hi) / 2;
    for (long z = 0; z < n; z++) { long j = I[z]; int64_t lim = tms(j) + ms; while (j + 1 < N && tms(j + 1) <= lim) j++; double q = K[j].p; v[z] = entry ? (B[z] ? q + sp - L[z] : L[z] - q) : (B[z] ? L[z] - q : q + sp - L[z]); }
    qsort(v, n, 8, cmpD); long c = (long)(n * (1 - pN)); double th = v[c] > 0 ? v[c] : 0, s = 0; for (long z = c; z < n; z++) if (v[z] > th) s += v[z];
    mean = s / n; *msOut = ms; *thOut = th; if (mean < target) lo = ms + 1; else hi = ms;
  }
  free(v); return mean;
}
static int fail = 0;
static void ok(const char *s, int x) { fprintf(stderr, "%s %s\n", x ? "PASS" : "FAIL", s); if (!x) fail++; }
static int near_(double a, double b) { return fabs(a - b) < 0.011; }
static int selftest(void) {
  static Bar b[4000]; D = b; CE = 16; E = malloc(CE * sizeof(Ev));
  #define SEQ(...) do { double q[] = {__VA_ARGS__}; N = sizeof q / 8; for (long i = 0; i < N; i++) { double p = i ? q[i - 1] : q[0]; b[i] = (Bar){1735689600u + (uint32_t)i, p, fmax(p, q[i]), fmin(p, q[i]), q[i]}; } } while (0)
  Cfg c = mk(100, 0, 50, 50, 10, 0); Res r; uint32_t t0 = 1735689600u;
  NE = 1; E[0] = (Ev){t0, 1, 0, 50100, 0};
  SEQ(50000, 50050, 50089, 50091, 50000, 49995, 49990); r = run(&c, 0, N, 0); ok("BUY stop ask par, SL $1 poora", r.n == 1 && near_(r.net, -1.0));
  SEQ(50000, 50090, 50160, 50300, 50260, 50240); r = run(&c, 0, N, 0); ok("trailing 50/50: 50300 se 50250 par band, +$1.50", r.n == 1 && near_(r.net, 1.5));
  SEQ(50000, 50090, 50149, 50105, 50001, 49999); r = run(&c, 0, N, 0); ok("start se pehle trailing nahi", r.n == 1 && near_(r.net, -1.0));
  SEQ(50000, 50090, 50900, 50860); r = run(&c, 0, N, 0); ok("fixed TP nahi (END par band)", r.n == 1 && near_(r.net, 7.6));
  Cfg o = mk(250, 400, 50, 500, 10, 0); o.slFromLevel = 1; r = run(&o, 0, N, 0); ok("mool TP 400", r.n == 1 && near_(r.net, 4.0));
  NE = 1; E[0] = (Ev){t0, 0, 1, 49900, 0};
  SEQ(50000, 49900, 49800, 49700, 49741, 49760); r = run(&c, 0, N, 0); ok("SELL trailing ask par: 49760 par band, +$1.40", r.n == 1 && near_(r.net, 1.4));
  SEQ(50000, 49900, 49950, 49991); r = run(&c, 0, N, 0); ok("SELL SL ask par", r.n == 1 && near_(r.net, -1.0));
  NE = 2; E[0] = (Ev){t0, 1, 0, 50100, 0}; E[1] = (Ev){t0, 1, 0, 50120, 0};
  SEQ(50000, 50130, 50140); r = run(&c, 0, N, 0); ok("ek timeframe par ek hi trade", r.n == 1);
  E[1].tf = 2; r = run(&c, 0, N, 0); ok("do timeframe par do trade", r.n == 2);
  NE = 1; E[0] = (Ev){t0, 1, 0, 50100, 0}; c.expH = 0; SEQ(50000, 50010, 50150, 50150); r = run(&c, 0, N, 0); ok("expiry ke baad order nahi", r.n == 0); c.expH = 72;
  c.lat = 1; NE = 1; E[0] = (Ev){t0, 1, 0, 50100, 0}; SEQ(50000, 50120, 50000, 50000); r = run(&c, 0, N, 0); ok("der wali fill: 50130 par BUY, 50000 par SL -> -$1.30", r.n == 1 && near_(r.net, -1.3)); c.lat = 0;
  { static Tick k[] = {{1735689600u, 0, 0, 50000}, {1735689601u, 0, 0, 50095}, {1735689601u, 300, 0, 50120}, {1735689602u, 0, 0, 50200}, {1735689602u, 200, 0, 50210}, {1735689603u, 0, 0, 50150}, {1735689603u, 400, 0, 50140}, {1735689610u, 0, 0, 50141}};
    K = k; N = 8; NE = 1; E[0] = (Ev){t0, 1, 0, 50100, 0}; c.dms = 500; r = run(&c, 0, N, 0); ok("der 500ms: 50130 par BUY, 50140 par band: +$0.10", r.n == 1 && near_(r.net, 0.10)); c.dms = 0; K = 0; }
  // din ki had: 5 poore SL ke baad band
  NE = 7; for (int i = 0; i < 7; i++) E[i] = (Ev){t0 + i * 3, 1, 0, 50100, 0};
  SEQ(50000, 50095, 49980, 49980, 50095, 49980, 49980, 50095, 49980, 49980, 50095, 49980, 49980, 50095, 49980, 49980, 50095, 49980, 49980, 50095, 49980);
  r = run(&c, 0, N, 0); ok("$5 din ki had par ruk gaya", r.haltDays == 1 && r.n == 5);
  fprintf(stderr, fail ? "%d FAIL\n" : "SAB PASS\n", fail); return fail != 0;
}

int main(int argc, char **argv) {
  if (argc > 1 && !strcmp(argv[1], "--selftest")) return selftest();
  if (argc < 2) return 2;
  uint32_t from = 0, to = 0xffffffff; const char *tr = 0, *evf = 0; int quick = 0, depth = 12, tick = 0, delay = 0, exn = 0, PI = 0, PN = 1;
  for (int i = 2; i < argc; i++) { if (!strcmp(argv[i], "--from")) from = strtoul(argv[++i], 0, 10); else if (!strcmp(argv[i], "--to")) to = strtoul(argv[++i], 0, 10); else if (!strcmp(argv[i], "--trades")) tr = argv[++i]; else if (!strcmp(argv[i], "--events")) evf = argv[++i]; else if (!strcmp(argv[i], "--quick")) quick = 1; else if (!strcmp(argv[i], "--tick")) tick = 1; else if (!strcmp(argv[i], "--part")) sscanf(argv[++i], "%d/%d", &PI, &PN); else if (!strcmp(argv[i], "--delay")) tick = delay = 1; else if (!strcmp(argv[i], "--exness")) tick = 1, exn = 1; else if (!strcmp(argv[i], "--depth")) depth = atoi(argv[++i]); }
  FILE *f = fopen(argv[1], "rb"); if (!f) return 2; fseek(f, 0, SEEK_END); size_t by = ftell(f); void *mp = mmap(0, by, PROT_READ, MAP_PRIVATE, fileno(f), 0); if (mp == MAP_FAILED) return 2; fclose(f);
  if (tick) { K = mp; N = by / sizeof(Tick); } else { D = mp; N = by / sizeof(Bar); }
  for (int i = 0; i < 3; i++) swings(i, depth, 0.05, 3);
  qsort(E, NE, sizeof(Ev), cmpEv);
  long a = 0, b = N; while (a < N && bar(a).t < from) a++; while (b > a && bar(b - 1).t >= to) b--;
  fprintf(stderr, "%ld bar, %u -> %u, %ld swing\n", b - a, bar(a).t, bar(b - 1).t, NE);
  if (evf) { FILE *g = fopen(evf, "w"); for (long i = 0; i < NE; i++) fprintf(g, "%u,%s,%s,%.2f,%u\n", E[i].at, TFN[E[i].tf], E[i].buy ? "H" : "L", E[i].px, E[i].st); fclose(g); }
  char nm[96]; double SL[2] = {100, 250}, TR[3] = {50, 100, 150}, SP[3] = {7, 3.5, 18};
  int gi = 0;                 // --part i/n: kaam 4 process me baantne ke liye
  #define GO(name, C, T) do { if (gi++ % PN == PI) { Cfg c_ = C; Res r_ = run(&c_, a, b, T); out(name, &c_, &r_); } } while (0)
  if (exn && !quick) {        // Ankush ke asli Exness account jaisi fill (slip-real.json): 71 BTC stop order me 35% fisle, ausat $11.36; 64 SL me 27%, ausat $2.13
    TrI = malloc(8 * 100000); TrL = malloc(8 * 100000); TrB = malloc(100000); SlI = malloc(8 * 100000); SlL = malloc(8 * 100000); SlB = malloc(100000);
    Cfg r0 = mk(100, 0, 50, 50, 7, 0); r0.dms = 200; r0.xE = 1; r0.xS = 1; REC = 1; Res q0 = run(&r0, a, b, 0); REC = 0;
    int mE[3], mS; double tE[3], tS, TG[3] = {11.36, 5.68, 17.04};
    for (int z = 0; z < 3; z++) { double m = calib(TrI, TrL, TrB, NTr, 1, 7, 25.0 / 71, TG[z], &mE[z], &tE[z]); fprintf(stderr, "CAL entry target %.2f: %d ms, had $%.2f, ausat $%.2f (%ld order, %d trade)\n", TG[z], mE[z], tE[z], m, NTr, q0.n); }
    { double m = calib(SlI, SlL, SlB, NSl, 0, 7, 17.0 / 64, 2.13, &mS, &tS); fprintf(stderr, "CAL SL target 2.13: %d ms, had $%.2f, ausat $%.2f (%ld SL)\n", mS, tS, m, NSl); }
    #define X(C, z) do { C.dms = 200; C.xE = mE[z] > 0 ? mE[z] : 1; C.tE = tE[z]; C.xS = mS > 0 ? mS : 1; C.tS = tS; } while (0)
    for (int s = 0; s < 3; s++) for (int z = 0; z < (s ? 1 : 3); z++) {
      Cfg o = mk(250, 400, 50, 50, SP[s], 0); o.slFromLevel = 1; X(o, z); snprintf(nm, sizeof nm, "EXN%g MOOL + had", TG[z]); GO(nm, o, 0); o.perTF = 0; o.dayLoss = 0; snprintf(nm, sizeof nm, "EXN%g MOOL bina had", TG[z]); GO(nm, o, 0);
      for (int i = 0; i < 2; i++) for (int j = 0; j < 3; j++) { Cfg c = mk(SL[i], 0, TR[j], TR[j], SP[s], 0); X(c, z); FILE *T = 0;
        if (tr && !s && !z && gi % PN == PI) { char fn[200]; snprintf(fn, sizeof fn, "%s-sl%g-tr%g.csv", tr, SL[i], TR[j]); T = fopen(fn, "w"); fprintf(T, "open,close,tf,side,entry,exit,pl,why\n"); }
        snprintf(nm, sizeof nm, "EXN%g SL%g TR%g", TG[z], SL[i], TR[j]); GO(nm, c, T); if (T) fclose(T); }
    }
    double S3[5] = {50, 100, 150, 250, 400}, T3[6] = {50, 100, 150, 200, 300, 500};
    for (int i = 0; i < 5; i++) for (int j = 0; j < 6; j++) { Cfg c = mk(S3[i], 0, T3[j], T3[j], 7, 0); X(c, 0); snprintf(nm, sizeof nm, "GRID exness SL%g TR%g", S3[i], T3[j]); GO(nm, c, 0); }
    for (int i = 0; i < 2; i++) for (int k = 1; k <= 5; k++) { Cfg c = mk(SL[i], 0, 50, 50, 7, 0); X(c, 0); c.rnd = k; snprintf(nm, sizeof nm, "RND exness SL%g TR50", SL[i]); GO(nm, c, 0); }
    return 0;
  }
  if (delay && !quick) {      // der ki jaanch: order bharne me 0 -> 2000 ms
    int DL[7] = {0, 50, 100, 250, 500, 1000, 2000};
    for (int s = 0; s < 3; s++) for (int z = 0; z < 7; z++) {
      if (s && (DL[z] == 50 || DL[z] == 2000)) continue;
      Cfg o = mk(250, 400, 50, 50, SP[s], 0); o.slFromLevel = 1; o.dms = DL[z]; o.perTF = 0; o.dayLoss = 0; snprintf(nm, sizeof nm, "DER%d MOOL bina had", DL[z]); GO(nm, o, 0);
      for (int i = 0; i < 2; i++) for (int j = 0; j < 3; j++) { Cfg c = mk(SL[i], 0, TR[j], TR[j], SP[s], 0); c.dms = DL[z]; FILE *T = 0;
        if (tr && s == 0 && DL[z] == 500 && gi % PN == PI) { char fn[200]; snprintf(fn, sizeof fn, "%s-sl%g-tr%g.csv", tr, SL[i], TR[j]); T = fopen(fn, "w"); fprintf(T, "open,close,tf,side,entry,exit,pl,why\n"); }
        snprintf(nm, sizeof nm, "DER%d SL%g TR%g", DL[z], SL[i], TR[j]); GO(nm, c, T); if (T) fclose(T); }
    }
    double S3[4] = {50, 100, 250, 400}, T3[5] = {50, 100, 200, 300, 500};
    for (int i = 0; i < 4; i++) for (int j = 0; j < 5; j++) { Cfg c = mk(S3[i], 0, T3[j], T3[j], 7, 0); c.dms = 500; snprintf(nm, sizeof nm, "GRID der500 SL%g TR%g", S3[i], T3[j]); GO(nm, c, 0); }
    for (int z = 0; z < 7; z += 2) for (int i = 0; i < 2; i++) for (int k = 1; k <= 5; k++) { Cfg c = mk(SL[i], 0, 50, 50, 7, 0); c.rnd = k; c.dms = DL[z]; snprintf(nm, sizeof nm, "RND der%d SL%g TR50", DL[z], SL[i]); GO(nm, c, 0); }
    return 0;
  }
  for (int s = 0; s < (quick ? 1 : 3); s++) {
    Cfg o = mk(250, 400, 50, 50, SP[s], 0); o.slFromLevel = 1; o.perTF = 0; o.dayLoss = 0; GO("MOOL bina had", o, 0);
    o.perTF = 1; o.dayLoss = 5; GO("MOOL + had", o, 0);
    for (int i = 0; i < 2; i++) for (int j = 0; j < 3; j++) {
      Cfg c = mk(SL[i], 0, TR[j], TR[j], SP[s], 0); FILE *T = 0;
      if (tr && s == 0 && gi % PN == PI) { snprintf(nm, sizeof nm, "%s-sl%g-tr%g.csv", tr, SL[i], TR[j]); T = fopen(nm, "w"); fprintf(T, "open,close,tf,side,entry,exit,pl,why\n"); }
      snprintf(nm, sizeof nm, "SL%g TR%g", SL[i], TR[j]); GO(nm, c, T); if (T) fclose(T);
    }
  }
  if (quick) return 0;
  // slippage jaanch: (lat) chhue second ke close par fill, aur har fill / SL par +$3, +$10, +$20 bura
  double SX[4] = {0, 3, 10, 20};
  for (int z = 0; z < 8; z++) {
    int lat = z / 4; double sx = SX[z % 4]; if ((!lat && sx == 0) || (lat && tick)) continue;   // tick me fill asli agle bhaav par hi hoti hai
    Cfg o = mk(250, 400, 50, 50, 7, sx); o.lat = lat; o.slFromLevel = 1; o.perTF = 0; o.dayLoss = 0; snprintf(nm, sizeof nm, "STRESS lat%d slip%g MOOL bina had", lat, sx); GO(nm, o, 0);
    o.perTF = 1; o.dayLoss = 5; snprintf(nm, sizeof nm, "STRESS lat%d slip%g MOOL + had", lat, sx); GO(nm, o, 0);
    for (int i = 0; i < 2; i++) for (int j = 0; j < 3; j++) { Cfg c = mk(SL[i], 0, TR[j], TR[j], 7, sx); c.lat = lat; snprintf(nm, sizeof nm, "STRESS lat%d slip%g SL%g TR%g", lat, sx, SL[i], TR[j]); GO(nm, c, 0); }
  }
  if (!tick) for (int s = 1; s < 3; s++) for (int i = 0; i < 2; i++) for (int j = 0; j < 3; j++) { Cfg c = mk(SL[i], 0, TR[j], TR[j], SP[s], 0); c.lat = 1; snprintf(nm, sizeof nm, "LAT SL%g TR%g", SL[i], TR[j]); GO(nm, c, 0); }
  // padosi settings
  double S2[] = {50, 75, 100, 150, 200, 250, 400}, T2[] = {30, 50, 75, 100, 150, 200, 300, 500};
  for (int i = 0; i < 7; i++) for (int j = 0; j < 8; j++) { Cfg c = mk(S2[i], 0, T2[j], T2[j], 7, 0); c.lat = !tick; snprintf(nm, sizeof nm, "GRID lat SL%g TR%g", S2[i], T2[j]); GO(nm, c, 0); }
  // control: usi waqt par sikke se disha, 20 seed
  for (int i = 0; i < 2; i++) for (int j = 0; j < 3; j++) for (int k = 1; k <= 20; k++) for (int q = 0; q < (tick ? 1 : 2); q++) { Cfg c = mk(SL[i], 0, TR[j], TR[j], 7, 0); c.rnd = k; c.lat = q; snprintf(nm, sizeof nm, "RND lat%d SL%g TR%g", q, SL[i], TR[j]); GO(nm, c, 0); }
  return 0;
}

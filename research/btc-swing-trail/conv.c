// Binance kline CSV (stdin: open_time,o,h,l,c,...) ya Lab M1 CSV -> binary Bar {uint32 t(sec); float o,h,l,c}
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
typedef struct { uint32_t t; float o, h, l, c; } Bar;
int main(int argc, char **argv) {
  if (argc > 1 && argv[1][0] == 't') {          // tick: aggTrades CSV (id,price,qty,first,last,time,...) -> har badla hua bhaav: {uint32 sec; uint16 ms, 0; float bhaav}
    static char s[4096]; struct { uint32_t t; uint16_t ms, z; float p; } b = {0}; double lp = 0; long n = 0, all = 0, bad = 0; uint32_t lt = 0;
    while (fgets(s, sizeof s, stdin)) {
      if (*s < '0' || *s > '9') continue;
      char *p = strchr(s, ','); if (!p) continue; double px = strtod(p + 1, &p); for (int k = 0; k < 3 && p; k++) p = strchr(p + 1, ',');
      if (!p) continue; long long t = strtoll(p + 1, &p, 10); if (t > 100000000000000LL) t /= 1000; int ms = t % 1000; t /= 1000; all++;
      if (px <= 0 || (uint32_t)t < lt) { bad++; continue; } if (px == lp) continue;
      lp = px; lt = b.t = (uint32_t)t; b.ms = ms; b.p = px; fwrite(&b, sizeof b, 1, stdout); n++;
    }
    fprintf(stderr, "%ld sauda, %ld bhaav-badlaav, %ld chhode\n", all, n, bad); return 0;
  }
  static char s[4096]; Bar b; uint32_t last = 0; long n = 0, gap = 0;
  while (fgets(s, sizeof s, stdin)) {
    char *p = s; if (*p < '0' || *p > '9') continue;
    long long t = strtoll(p, &p, 10);
    if (t > 100000000000000LL) t /= 1000000; else if (t > 100000000000LL) t /= 1000;
    if (*p != ',') continue;
    b.o = strtod(p + 1, &p); b.h = strtod(p + 1, &p); b.l = strtod(p + 1, &p); b.c = strtod(p + 1, &p);
    if ((uint32_t)t <= last || b.l <= 0) { gap++; continue; }
    b.t = (uint32_t)t; last = b.t; fwrite(&b, sizeof b, 1, stdout); n++;
  }
  fprintf(stderr, "%ld bars, %ld chhode\n", n, gap);
  return 0;
}

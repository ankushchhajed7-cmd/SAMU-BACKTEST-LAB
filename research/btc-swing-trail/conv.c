// Binance kline CSV (stdin: open_time,o,h,l,c,...) ya Lab M1 CSV -> binary Bar {uint32 t(sec); float o,h,l,c}
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
typedef struct { uint32_t t; float o, h, l, c; } Bar;
int main(void) {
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

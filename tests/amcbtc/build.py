# EA file se <LOGIC> hissa nikal kar C++ banata hai: python3 build.py "ea/AMCBTC v1.00.mq5" out.cpp [NAAM=value ...]
import re, sys
s = open(sys.argv[1], encoding='utf-8').read(); ov = dict(a.split('=') for a in sys.argv[3:])
inp = re.findall(r'^input (bool|long|int|double)\s+(\w+)\s*=\s*([^;]+);', s, re.M)
L = s[s.index('// <LOGIC>'):s.index('// </LOGIC>')]
L = re.sub(r'const (double) &(\w+)\[\]', r'const vector<\1> &\2', L)
L = re.sub(r'static double (\w+)\[\], (\w+)\[\];', r'static vector<double> \1, \2;', L)
L = re.sub(r'\bdouble (\w+)\[\], (\w+)\[\];', r'vector<double> \1, \2;', L)
L = re.sub(r'\bMqlRates (\w+)\[\];', r'vector<MqlRates> \1;', L)
D = '\n'.join(re.findall(r'^#define (?:EA_NAME|EA_VERSION|NT|LMAX|ZWIN)\s.*$', s, re.M))
fwd = 'static bool OrderAt(int, bool, double);\n'
o = '#include "shim.h"\n' + D + '\n' + '\n'.join(f'static {t} {n} = {ov.get(n, v.strip())};' for t, n, v in inp)
o += '\nENUM_TIMEFRAMES TF[NT] = {PERIOD_M15, PERIOD_M30, PERIOD_H1};\nstring TFN[NT] = {"M15", "M30", "H1"};\nbool g_on[NT];\n' + L
o += '''
static void OnFill(long mg, bool buy, double lv) { g_dirty = true; KillUpTo(TfOfMagic(mg), buy, lv); }
#include <set>
static std::set<std::pair<long long, int>> DUP_; static long dupTicks = 0;
static void dupCheck() {
  struct It { double px; int side; }; It it[64]; int n = 0;
  for (auto &o : OR) if (n < 64) it[n++] = {o.px, o.ty == ORDER_TYPE_BUY_STOP ? 0 : 1};
  for (auto &p : PS) if (n < 64) it[n++] = {p.lv, p.ty == 0 ? 0 : 1};
  bool any = false;
  for (int a = 0; a < n; a++) for (int b = a + 1; b < n; b++) if (it[a].side == it[b].side && fabs(it[a].px - it[b].px) < 20) { any = true; DUP_.insert({llround(it[a].px), it[a].side}); }
  if (any) dupTicks++;
}
#pragma pack(push, 1)
struct Tick { uint32_t t; uint16_t ms, z; float p; };
#pragma pack(pop)
int main(int c, char **v) {
  FILE *f = fopen(v[1], "rb"); uint32_t from = c > 2 ? strtoul(v[2], 0, 10) : 0; int restart = c > 3 ? atoi(v[3]) : 0; if (c > 4) SP = atof(v[4]);
  g_on[0] = InpM15; g_on[1] = InpM30; g_on[2] = InpH1; g_ready = true; g_ddStart = 0;
  static Tick b[1 << 16]; size_t n; long cnt = 0; datetime nextR = 0; long nR = 0;
  while ((n = fread(b, sizeof(Tick), 1 << 16, f)) > 0) for (size_t i = 0; i < n; i++) {
    gNow = b[i].t; gMs = b[i].t * 1000LL + b[i].ms; gBid = round(b[i].p * 100.0) / 100; gAsk = round((gBid + SP) * 100) / 100;
    feed(SM1); feed(S15); feed(S30); feed(S60);
    if (b[i].t < from) continue;
    if (restart) { if (!nextR) nextR = gNow + restart; if (gNow >= nextR) { nextR = gNow + restart; nR++; for (int k = 0; k < NT; k++) { g_nl[k] = 0; g_bar[k] = 0; g_seenH[k] = g_seenL[k] = 0; } g_day = -1; g_dirty = true; } }   // EA band karke dobara chalu
    broker(); Engine(); dupCheck(); cnt++;
  }
  printf("open,close,tf,side,entry,exit,pl\\n"); double net = 0, pk = 0, dd = 0;
  for (auto &t : TR_) { net += t.pl; pk = std::max(pk, net); dd = std::max(dd, pk - net); printf("%lld,%lld,%s,%s,%.2f,%.2f,%.4f\\n", t.a, t.b, TFN[t.mg - InpMagic - 1].c_str(), t.buy ? "BUY" : "SELL", t.op, t.cl, t.pl); }
  fprintf(stderr, "EA: %zu trade $%.2f DD $%.2f | tick %ld | request %ld (lagaye %ld, hataye %ld, SL %ld), error %ld, restart %ld | EK BHAAV PAR 2+ (20 ke andar): %zu bhaav, %ld tick\\n", TR_.size(), net, dd, cnt, nReq, nPl, nDel, nMod, nErr, nR, DUP_.size(), dupTicks);
}
'''
open(sys.argv[2], 'w').write(o)

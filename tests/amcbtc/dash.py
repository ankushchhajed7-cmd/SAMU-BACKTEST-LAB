# EA ka Dash() C++ me chalakar PNG banata hai (layout jaanch): python3 dash.py "ea/AMCBTC v1.00.mq5" outdir
import re, sys, subprocess, json, os
from PIL import Image, ImageDraw, ImageFont
s = open(sys.argv[1], encoding='utf-8').read(); od = sys.argv[2]; here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(od, exist_ok=True)
subprocess.run(['python3', here + '/build.py', sys.argv[1], od + '/base.cpp'], check=True)
base = open(od + '/base.cpp').read(); base = base[:base.index('static void OnFill(long mg')]
D = s[s.index('#define C_BG'):s.index('//  EVENTS')]; D = D[:D.rindex('//====')]
def cut(name):
    global D
    i = D.index('void ' + name + '('); j = D.index('\n  }\n', i) + 5; D = D[:i] + D[j:]
for n in ('Rect', 'Lbl', 'Btn'): cut(n)
D = re.sub(r"C'(\d+),(\d+),(\d+)'", lambda m: '0x%02X%02X%02X' % tuple(map(int, m.groups())), D)
D = re.sub(r'\(string\)(\w+)', r'S_(\1)', D).replace('StringFormat(', 'StringFormat(')
D = re.sub(r'"(?:[^"\\]|\\.)*"', lambda m: f'string({m[0]})' if D[m.end():m.end() + 3] == ' + ' else m[0], D)
pre = r'''
#define PFX string("AMCB_")
typedef int color; static string S_(long v) { return std::to_string(v); } static string S_(int v) { return std::to_string(v); } static string S_(ulong v) { return std::to_string(v); }
static int StringLen(const string &s) { return (int)s.size(); } static string StringSubstr(const string &s, int a, int n = -1) { return n < 0 ? s.substr(a) : s.substr(a, n); } static int StringFind(const string &s, const string &f) { size_t p = s.find(f); return p == string::npos ? -1 : (int)p; }
static string DoubleToString(double v, int d) { char b[64]; snprintf(b, 64, "%.*f", d, v); return b; } static string ShortToString(int) { return "\xC2\xB7"; } static double MathFloor(double x) { return floor(x); }
enum { ACCOUNT_CURRENCY, ACCOUNT_EQUITY, ACCOUNT_BALANCE, CHART_WIDTH_IN_PIXELS, CHART_HEIGHT_IN_PIXELS, TERMINAL_SCREEN_DPI, MQL_VISUAL_MODE, TIME_SECONDS, TIME_MINUTES, POSITION_VOLUME = 20, ORDER_VOLUME_CURRENT = 21, ORDER_SL = 22 };
static int WW, HH, DP; static bool REAL = false; static double EQ = 1002.30;
static string AccountInfoString(int) { return "USD"; } static double AccountInfoDouble(int w) { return w == ACCOUNT_EQUITY ? EQ : 1001.18; } static long ChartGetInteger(int, int w, int = 0) { return w == CHART_WIDTH_IN_PIXELS ? WW : HH; } static long TerminalInfoInteger(int) { return DP; } static long MQLInfoInteger(int) { return 1; } static bool InTester() { return false; }
static datetime TimeTradeServer() { return gNow; } static datetime ToIst(datetime t) { return t + 19800; } static string TimeToString(datetime t, int w) { char b[32]; long x = t % 86400; if (w == TIME_SECONDS) snprintf(b, 32, "%02ld:%02ld:%02ld", x / 3600, x / 60 % 60, x % 60); else snprintf(b, 32, "%02ld:%02ld", x / 3600, x / 60 % 60); return b; } static string DayIst() { return "05:30"; }
static double MoveMoney(double d, double l) { return d * l; } static void ChartRedraw(int) {} static void ObjectDelete(int, const string &) {}
#define F_ERR 1
static string g_nNext = "Core PCE Price Index m/m kal+ 19:00 IST"; static bool IsDemo_() { return !REAL; }
static string esc(const string &s) { string o; for (char c : s) { if (c == '"' || c == '\\') o += '\\'; o += c; } return o; }
static void Rect(const string &, int x, int y, int w, int h, color bg, color bd, int z = 0) { printf("[\"R\",%d,%d,%d,%d,%d,%d,%d]\n", x, y, w, h, bg, bd, z); }
static void Lbl(const string &n, const string &t, int x, int y, double px, color c, const string &f = "Segoe UI", bool r = false);
static void Btn(const string &, const string &t, int x, int y, int w, int h, color bg, color fg) { printf("[\"B\",%d,%d,%d,%d,%d,%d,\"%s\"]\n", x, y, w, h, bg, fg, esc(t).c_str()); }
'''
post = r'''
static void Lbl(const string &n, const string &t, int x, int y, double px, color c, const string &f, bool r) { printf("[\"L\",%d,%d,%d,%d,\"%s\",%d,\"%s\",\"%s\"]\n", x, y, FontPt(px), c, f.c_str(), (int)r, esc(t).c_str(), n.c_str()); }
int main(int c, char **v) {
  WW = atoi(v[1]); HH = atoi(v[2]); DP = atoi(v[3]); int sc = atoi(v[4]); gNow = 1798219920; gMs = gNow * 1000; gBid = 49432.51; gAsk = 49439.51;
  for (int k = 0; k < 3; k++) g_on[k] = true; g_leg[0] = 1; g_leg[1] = -1; g_leg[2] = 1; g_ready = true; g_dPL = 1.18; g_dN = 4; g_dW = 3; g_mPL = 68.42; g_mN = 198; g_mW = 143; g_slN = 87; g_slSum = 87 * 9.4; g_slMax = 61; g_xsN = 60; g_xsSum = 130; g_cum = 68.42; g_peak = 74.1;
  long M = InpMagic; so = 0;
  if (sc != 2) { PS.push_back({5551001, M + 1, 0, 49320.10, 49382.51, 0, 0}); }
  if (sc == 1) { PS.push_back({5551002, M + 2, 1, 49410.00, 49510.00, 0, 0}); PS.push_back({5551003, M + 3, 0, 49210.00, 49382.51, 0, 0}); }
  if (sc != 1) { OR.push_back({7001, M + 3, 5, 49049.75, 49149.75, 0}); OR.push_back({7002, M + 3, 4, 49910.40, 49810.40, 0}); OR.push_back({7003, M + 2, 5, 49050.20, 49150.20, 0}); OR.push_back({7004, M + 2, 4, 49620.00, 49520.00, 0}); }
  if (sc == 2) { REAL = true; g_paused = true; g_halted = true; g_dPL = -5.02; g_peak = 120; }
  if (sc == 3) { g_cf = "close"; g_cfT = gMs + 5000; g_newsNow = "Nonfarm Payrolls 19:00 IST"; }
  for (int i = 0; i < 0; i++); Dash(true); }
'''
D = D.replace('PositionGetDouble(POSITION_VOLUME)', '0.01').replace('OrderGetDouble(ORDER_VOLUME_CURRENT)', '0.01').replace('OrderGetDouble(ORDER_SL)', 'so->sl').replace('IsDemo()', 'IsDemo_()')
D = D.replace('F_SERIF  "Georgia"', 'F_SERIF  string("Georgia")')
open(od + '/dash.cpp', 'w').write(base.replace('static void OnFill', '//') + '\nstatic void OnFill(long, bool, double) {}\n' + pre + D + post)
r = subprocess.run(['g++', '-O1', '-w', '-I', here, '-o', od + '/dash', od + '/dash.cpp'], capture_output=True, text=True)
if r.returncode: print(r.stderr[:3500]); sys.exit(1)
import glob
def pick(*n):
    for x in n:
        g = glob.glob('/usr/share/fonts/**/' + x, recursive=True)
        if g: return g[0]
FT = {'Georgia': pick('Gelasio[[]wght[]].ttf', 'DejaVuSerif.ttf', 'LiberationSerif-Regular.ttf'), 'Segoe UI': pick('OpenSans[[]wdth,wght[]].ttf', 'NotoSans-Regular.ttf', 'LiberationSans-Regular.ttf', 'DejaVuSans.ttf'), 'Consolas': pick('Inconsolata*.ttf', 'LiberationMono-Regular.ttf', 'DejaVuSansMono.ttf')}
print(FT)
hx = lambda c: ((c >> 16) & 255, (c >> 8) & 255, c & 255)
for W, H, dpi, sc in ((1200, 560, 96, 0), (1200, 560, 96, 1), (1200, 560, 96, 2), (1000, 440, 96, 3), (820, 430, 96, 0), (1880, 900, 120, 0), (700, 600, 96, 1)):
    im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im); box = []
    for ln in subprocess.run([od + '/dash', str(W), str(H), str(dpi), str(sc)], capture_output=True, text=True).stdout.splitlines():
        o = json.loads(ln)
        if o[0] == 'R': d.rectangle([o[1], o[2], o[1] + o[3] - 1, o[2] + o[4] - 1], fill=hx(o[5]), outline=hx(o[6]))
        elif o[0] == 'B':
            f = ImageFont.truetype(FT['Segoe UI'], round(11 * o[4] / 30)); d.rectangle([o[1], o[2], o[1] + o[3] - 1, o[2] + o[4] - 1], fill=hx(o[5]), outline=(212, 175, 55)); tw = d.textlength(o[7], f)
            d.text((o[1] + (o[3] - tw) / 2, o[2] + o[4] * .25), o[7], fill=hx(o[6]), font=f)
            if tw > o[3]: print('BUTTON TEXT BADA', W, H, o[7])
        else:
            f = ImageFont.truetype(FT[o[5]], round(o[3] * dpi / 72)); tw = d.textlength(o[7], f); x = o[1] - (tw if o[6] else 0); d.text((x, o[2]), o[7], fill=hx(o[4]), font=f)
            if o[7].strip(): box.append((x, o[2] + 2, x + tw, o[2] + round(o[3] * dpi / 72 * 1.05), o[7], o[8]))
            if x + tw > W: print('BAHAR', W, H, sc, o[7][:50])
    for i in range(len(box)):
        for j in range(i):
            a, b = box[i], box[j]
            if min(a[2], b[2]) - max(a[0], b[0]) > 2 and min(a[3], b[3]) - max(a[1], b[1]) > 2: print('CHADHA', W, H, 'scene', sc, '|', a[5], a[4][:40], '|', b[5], b[4][:40])
    im.save(f'{od}/d_{W}x{H}_{sc}.png')

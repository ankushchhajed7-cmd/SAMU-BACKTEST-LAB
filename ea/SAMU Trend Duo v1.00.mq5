//+------------------------------------------------------------------+
//|                                       SAMU Trend Duo v1.00.mq5   |
//|  2 trend setup, har trade par SL + TP = 2 x SL (1:2), risk %.    |
//|  Same rules as SAMU Backtest Lab: research/setup-12 (S22 + S15)  |
//+------------------------------------------------------------------+
// v1.00 (25 Dec 2026) — Ankush ka Christmas gift
//  - Module A "MA50 TREND" (Lab S22): H4 close SMA50 ko upar kaate + kal ka D1 close D1 SMA50 ke upar = BUY (ulta = SELL)
//      SL = ATR(H4,14 Wilder) x 2, TP = SL x 2, max 10 din
//  - Module B "MACD TREND" (Lab S15): H1 MACD(12,26,9 EMA) signal ko upar kaate, MACD < 0, close > EMA200 = BUY (ulta = SELL)
//      SL = ATR(H1,14 Wilder) x 1.5, TP = SL x 2, max 72 ghante
//  - Ek symbol par har module ka ek hi trade; module + symbol par din me max 2 trade; koi time-of-day filter nahi
//  - Lot = risk % balance / (entry se SL tak 1 lot ka nuksaan). Default 0.5% har trade
//  - 3 symbol ek chart se: XAUUSDm, USOILm, BTCUSDm (BTC par Module B default band: Lab me BTC par MACD ~0)
//  - Sirf DEMO: InpDemoOnly = true par real account me koi order nahi
//  - Full-screen Gold Luxe dashboard, PAUSE / CLOSE ALL, koi popup nahi
#property copyright   "SAMU"
#property version     "1.00"
#property description "SAMU Trend Duo: H4 MA50 trend + H1 MACD trend, SL + TP 1:2, risk % per trade. Rules = SAMU Backtest Lab research/setup-12."

#include <Trade\Trade.mqh>
CTrade trade;

input group "Mode"
input bool   InpLiveTrading  = true;       // true = order lagao; false = sirf signal (dashboard + log)
input bool   InpDemoOnly     = true;       // true = real account par koi order nahi (sirf DEMO)
input long   InpMagic        = 771200;     // Magic (Module A = +1, Module B = +2)
input int    InpSlippagePts  = 50;         // Max slippage (points)
input double InpServerGMT    = 0;          // Server GMT offset (Exness = 0)
input group "Symbols (khaali = band)"
input string InpSym1         = "XAUUSDm";  // Symbol 1 (gold)
input string InpSym2         = "USOILm";   // Symbol 2 (US OIL)
input string InpSym3         = "BTCUSDm";  // Symbol 3 (BTC)
input group "Module A: MA50 TREND (H4 + D1 filter)"
input bool   InpA_On         = true;       // Module A chalu
input int    InpA_Ma         = 50;         // H4 SMA period
input int    InpA_DMa        = 50;         // D1 SMA period (filter)
input double InpA_SlAtr      = 2.0;        // SL = ATR(H4,14) x ye
input double InpA_TpR        = 2.0;        // TP = SL x ye (1:2)
input int    InpA_MaxDays    = 10;         // Max din (phir market par band)
input group "Module B: MACD TREND (H1 + EMA200)"
input bool   InpB_On         = true;       // Module B chalu
input bool   InpB_OnSym3     = false;      // Module B symbol 3 (BTC) par bhi (Lab: BTC par ~0, default band)
input int    InpB_Fast       = 12;         // MACD fast EMA
input int    InpB_Slow       = 26;         // MACD slow EMA
input int    InpB_Sig        = 9;          // MACD signal EMA
input int    InpB_Trend      = 200;        // Trend EMA
input double InpB_SlAtr      = 1.5;        // SL = ATR(H1,14) x ye
input double InpB_TpR        = 2.0;        // TP = SL x ye (1:2)
input int    InpB_MaxHours   = 72;         // Max ghante
input group "Risk"
input double InpRiskPct      = 0.5;        // Har trade ka risk (% balance)
input double InpRiskMoney    = 0;          // Fixed risk $ har trade (0 = % wala)
input int    InpMaxPerDay    = 2;          // Module + symbol par din me max trade
input int    InpMaxOpen      = 6;          // Max khule trades (sab milakar)
input double InpDDGuardPct   = 20;         // Equity peak se itna % neeche = nayi entry band (0 = off)
input double InpMonthTarget  = 3;          // Mahine ka target % (sirf dashboard bar)
input int    InpMaxSpreadPts = 0;          // Max spread points (0 = off)
input group "Dashboard"
input bool   InpDashboard    = true;       // Gold Luxe dashboard (full screen)
input bool   InpHidePrice    = true;       // Price chart chhupao
input bool   InpLog          = true;       // Log CSV (MQL5\Files)

#define EA_NAME    "SAMU Trend Duo"
#define EA_VERSION "v1.00"
#define PFX        "STD_"
#define IST_SEC    19800
#define NS         3

string   g_sym[NS];
bool     g_ok[NS];
datetime g_lastA[NS], g_lastB[NS];
string   g_stA[NS], g_stB[NS];
int      g_trA[NS], g_trB[NS];      // +1 / -1 trend dikhane ke liye
bool     g_ready = false, g_paused = false, g_halted = false;
string   g_cfgErr = "", g_lastErr = "", g_lastSig = "";
datetime g_lastErrT = 0;
double   g_peak = 0;
uint     g_lastDash = 0;

string GVN(const string k) { return PFX + (string)InpMagic + "_" + k; }
void   GVSet(const string k, const double v) { GlobalVariableSet(GVN(k), v); }
double GVGet(const string k, const double d) { return GlobalVariableCheck(GVN(k)) ? GlobalVariableGet(GVN(k)) : d; }
void   SetErr(const string e) { g_lastErr = e; g_lastErrT = TimeCurrent(); Print(EA_NAME, ": ", e); }

datetime NowServer() { return MQLInfoInteger(MQL_TESTER) ? TimeCurrent() : TimeTradeServer(); }
datetime ToUtc(const datetime s) { return (datetime)((long)s - (long)(InpServerGMT * 3600)); }
datetime ToIst(const datetime s) { return (datetime)((long)ToUtc(s) + IST_SEC); }
string   IstHM(const datetime s) { return TimeToString(ToIst(s), TIME_MINUTES); }
long     UtcDay(const datetime s) { return (long)ToUtc(s) / 86400; }

double Balance() { return AccountInfoDouble(ACCOUNT_BALANCE); }
double Equity()  { return AccountInfoDouble(ACCOUNT_EQUITY); }
bool   IsDemo()  { return AccountInfoInteger(ACCOUNT_TRADE_MODE) == ACCOUNT_TRADE_MODE_DEMO; }

//====================================================================
//  INDICATORS (Lab jaisa: pandas ewm adjust=False -> pehle value se seed; ATR Wilder alpha 1/14)
//  arrays oldest -> newest
//====================================================================
void EmaArr(const double &x[], const int n, double &r[])
  {
   int L = ArraySize(x); ArrayResize(r, L);
   if(L == 0) return;
   double a = 2.0 / (n + 1);
   r[0] = x[0];
   for(int i = 1; i < L; i++) r[i] = a * x[i] + (1 - a) * r[i - 1];
  }
double SmaAt(const double &x[], const int n, const int i)
  {
   if(i < n - 1) return EMPTY_VALUE;
   double s = 0; for(int j = i - n + 1; j <= i; j++) s += x[j];
   return s / n;
  }
void AtrArr(const MqlRates &b[], const int n, double &r[])
  {
   int L = ArraySize(b); ArrayResize(r, L);
   if(L == 0) return;
   double a = 1.0 / n;
   for(int i = 0; i < L; i++)
     {
      double pc = (i == 0) ? b[i].open : b[i - 1].close;
      double tr = MathMax(b[i].high - b[i].low, MathMax(MathAbs(b[i].high - pc), MathAbs(b[i].low - pc)));
      r[i] = (i == 0) ? tr : a * tr + (1 - a) * r[i - 1];
     }
  }
// oldest -> newest BAND bars (aakhri element = aakhri band bar)
int ClosedRates(const string sym, const ENUM_TIMEFRAMES tf, const int count, MqlRates &out[])
  {
   MqlRates r[];
   ArraySetAsSeries(r, false);
   int got = CopyRates(sym, tf, 1, count, r);
   if(got <= 0) return 0;
   ArrayResize(out, got);
   for(int i = 0; i < got; i++) out[i] = r[i];
   return got;
  }

//====================================================================
//  POSITIONS
//====================================================================
long MagicOf(const int mod) { return InpMagic + mod; }      // mod 1 = A, 2 = B
bool MinePos(const int i)
  {
   ulong tk = PositionGetTicket(i);
   if(tk == 0) return false;
   long m = PositionGetInteger(POSITION_MAGIC);
   return m == MagicOf(1) || m == MagicOf(2);
  }
int CountOpen() { int n = 0; for(int i = PositionsTotal() - 1; i >= 0; i--) if(MinePos(i)) n++; return n; }
bool HasPos(const string sym, const int mod)
  {
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong tk = PositionGetTicket(i);
      if(tk == 0) continue;
      if(PositionGetInteger(POSITION_MAGIC) == MagicOf(mod) && PositionGetString(POSITION_SYMBOL) == sym) return true;
     }
   return false;
  }
// aaj (UTC din) is module + symbol par kitni entry hui
int EntriesToday(const string sym, const int mod)
  {
   datetime srv = NowServer();
   datetime t0 = (datetime)((UtcDay(srv) * 86400) + (long)(InpServerGMT * 3600));
   if(!HistorySelect(t0, srv + 86400)) return 0;
   int n = 0;
   for(int i = HistoryDealsTotal() - 1; i >= 0; i--)
     {
      ulong d = HistoryDealGetTicket(i);
      if(d == 0) continue;
      if(HistoryDealGetInteger(d, DEAL_MAGIC) != MagicOf(mod) || HistoryDealGetString(d, DEAL_SYMBOL) != sym) continue;
      if(HistoryDealGetInteger(d, DEAL_ENTRY) == DEAL_ENTRY_IN) n++;
     }
   return n;
  }
// realized P/L + trades (t0 se ab tak)
void Realized(const datetime t0, double &pl, int &n, int &wins)
  {
   pl = 0; n = 0; wins = 0;
   if(!HistorySelect(t0, NowServer() + 86400)) return;
   for(int i = HistoryDealsTotal() - 1; i >= 0; i--)
     {
      ulong d = HistoryDealGetTicket(i);
      if(d == 0) continue;
      long m = HistoryDealGetInteger(d, DEAL_MAGIC);
      if(m != MagicOf(1) && m != MagicOf(2)) continue;
      long en = HistoryDealGetInteger(d, DEAL_ENTRY);
      if(en != DEAL_ENTRY_OUT && en != DEAL_ENTRY_OUT_BY && en != DEAL_ENTRY_INOUT) continue;
      double p = HistoryDealGetDouble(d, DEAL_PROFIT) + HistoryDealGetDouble(d, DEAL_SWAP) + HistoryDealGetDouble(d, DEAL_COMMISSION);
      pl += p; n++; if(p > 0) wins++;
     }
  }
double LossPerLot(const string sym, const int dir, const double ep, const double sl)
  {
   double p = 0;
   if(!OrderCalcProfit(dir > 0 ? ORDER_TYPE_BUY : ORDER_TYPE_SELL, sym, 1.0, ep, sl, p)) return 0;
   return MathAbs(p);
  }
double NormLotDown(const string sym, double v)
  {
   double mn = SymbolInfoDouble(sym, SYMBOL_VOLUME_MIN), mx = SymbolInfoDouble(sym, SYMBOL_VOLUME_MAX), st = SymbolInfoDouble(sym, SYMBOL_VOLUME_STEP);
   if(st <= 0) st = 0.01;
   v = MathFloor(v / st + 1e-9) * st;
   if(v < mn - 1e-12) return 0;
   if(v > mx) v = mx;
   return NormalizeDouble(v, 2);
  }
void LogLine(const string s)
  {
   if(!InpLog) return;
   int h = FileOpen("STD_log_" + (string)InpMagic + ".csv", FILE_READ | FILE_WRITE | FILE_CSV | FILE_ANSI | FILE_SHARE_READ, ',');
   if(h == INVALID_HANDLE) return;
   FileSeek(h, 0, SEEK_END);
   FileWrite(h, TimeToString(TimeTradeServer(), TIME_DATE | TIME_SECONDS), s);
   FileClose(h);
  }
void ClosePos(const ulong tk, const string why)
  {
   if(!PositionSelectByTicket(tk)) return;
   string sym = PositionGetString(POSITION_SYMBOL);
   trade.SetTypeFillingBySymbol(sym);
   trade.SetExpertMagicNumber((ulong)PositionGetInteger(POSITION_MAGIC));
   if(!trade.PositionClose(tk)) SetErr(StringFormat("%s close fail: %d", sym, trade.ResultRetcode()));
   else LogLine(sym + ",CLOSE," + why);
  }
void CloseAll(const string why)
  {
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      if(!MinePos(i)) continue;
      ClosePos(PositionGetTicket(i), why);
     }
  }
// Lab: time stop (A 10 din, B 72 ghante) -> market par band
void TimeExits()
  {
   datetime srv = NowServer();
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      if(!MinePos(i)) continue;
      ulong tk = PositionGetTicket(i);
      long m = PositionGetInteger(POSITION_MAGIC);
      long age = (long)srv - (long)PositionGetInteger(POSITION_TIME);
      long lim = (m == MagicOf(1)) ? (long)InpA_MaxDays * 86400 : (long)InpB_MaxHours * 3600;
      if(age >= lim) ClosePos(tk, "TIME_STOP");
     }
  }

//====================================================================
//  ENTRY
//====================================================================
bool EntryGate(const int k, const int mod, string &why)
  {
   why = "";
   if(g_paused) { why = "PAUSED"; return false; }
   if(g_halted) { why = "DD guard"; return false; }
   if(HasPos(g_sym[k], mod)) { why = "is module ka trade khula"; return false; }
   if(CountOpen() >= InpMaxOpen) { why = "max " + (string)InpMaxOpen + " khule"; return false; }
   if(EntriesToday(g_sym[k], mod) >= InpMaxPerDay) { why = "aaj " + (string)InpMaxPerDay + " trade ho gaye"; return false; }
   return true;
  }

bool Enter(const int k, const int mod, const int dir, const double slDist, const double tpR, const string why)
  {
   string sym = g_sym[k];
   string mn = mod == 1 ? "A" : "B";
   double ask = SymbolInfoDouble(sym, SYMBOL_ASK), bid = SymbolInfoDouble(sym, SYMBOL_BID);
   double ep = dir > 0 ? ask : bid;
   if(ep <= 0 || slDist <= 0) { SetErr(sym + ": price / ATR nahi"); return false; }
   string gw;
   if(!EntryGate(k, mod, gw)) { LogLine(sym + ",SKIP," + mn + "," + why + "," + gw); if(mod == 1) g_stA[k] = "signal skip: " + gw; else g_stB[k] = "signal skip: " + gw; return false; }
   if(InpMaxSpreadPts > 0 && SymbolInfoInteger(sym, SYMBOL_SPREAD) > InpMaxSpreadPts) { LogLine(sym + ",SKIP," + mn + ",spread"); return false; }
   double sl = ep - dir * slDist, tp = ep + dir * slDist * tpR;
   double risk = InpRiskMoney > 0 ? InpRiskMoney : InpRiskPct / 100.0 * Balance();
   double lpl = LossPerLot(sym, dir, ep, sl);
   if(lpl <= 0) { SetErr(sym + ": lot hisaab nahi"); return false; }
   double lot = NormLotDown(sym, risk / lpl);
   int dg = (int)SymbolInfoInteger(sym, SYMBOL_DIGITS);
   string sig = StringFormat("%s %s %s @ %s SL %s TP %s lot %.2f", sym, mn, dir > 0 ? "BUY" : "SELL", DoubleToString(ep, dg), DoubleToString(sl, dg), DoubleToString(tp, dg), lot);
   if(lot <= 0) { LogLine(sym + ",SKIP," + mn + ",lot<min"); SetErr(sym + ": risk ke hisaab se lot min se chhota, risk % badhao"); return false; }
   g_lastSig = sig + "  (" + IstHM(NowServer()) + " IST)";
   bool canTrade = InpLiveTrading && (!InpDemoOnly || IsDemo());
   if(!canTrade)
     {
      LogLine(sym + ",SIGNAL," + mn + "," + why + "," + sig);
      if(mod == 1) g_stA[k] = "SIGNAL (order nahi): " + (dir > 0 ? "BUY" : "SELL"); else g_stB[k] = "SIGNAL (order nahi): " + (dir > 0 ? "BUY" : "SELL");
      return true;
     }
   trade.SetExpertMagicNumber((ulong)MagicOf(mod));
   trade.SetDeviationInPoints(InpSlippagePts);
   trade.SetTypeFillingBySymbol(sym);
   string cm = "TD" + mn;
   bool ok = dir > 0 ? trade.Buy(lot, sym, 0, NormalizeDouble(sl, dg), NormalizeDouble(tp, dg), cm)
                     : trade.Sell(lot, sym, 0, NormalizeDouble(sl, dg), NormalizeDouble(tp, dg), cm);
   if(!ok || (trade.ResultRetcode() != TRADE_RETCODE_DONE && trade.ResultRetcode() != TRADE_RETCODE_PLACED))
     {
      SetErr(StringFormat("%s order fail: %d %s", sym, trade.ResultRetcode(), trade.ResultRetcodeDescription()));
      return false;
     }
   // fill ke baad SL/TP asli bhaav se dobara (Lab: entry = asli fill)
   double fp = trade.ResultPrice();
   if(fp > 0 && MathAbs(fp - ep) > 0)
     {
      for(int i = PositionsTotal() - 1; i >= 0; i--)
        {
         ulong pt = PositionGetTicket(i);
         if(pt == 0 || PositionGetInteger(POSITION_MAGIC) != MagicOf(mod) || PositionGetString(POSITION_SYMBOL) != sym) continue;
         double op = PositionGetDouble(POSITION_PRICE_OPEN);
         trade.PositionModify(pt, NormalizeDouble(op - dir * slDist, dg), NormalizeDouble(op + dir * slDist * tpR, dg));
         break;
        }
     }
   LogLine(sym + ",OPEN," + mn + "," + why + "," + sig);
   if(mod == 1) g_stA[k] = (dir > 0 ? "BUY" : "SELL") + StringFormat(" khula, lot %.2f", lot); else g_stB[k] = (dir > 0 ? "BUY" : "SELL") + StringFormat(" khula, lot %.2f", lot);
   return true;
  }

// Module A: H4 SMA cross + D1 SMA filter
void ModuleA(const int k)
  {
   string sym = g_sym[k];
   datetime t = iTime(sym, PERIOD_H4, 0);
   if(t == 0 || t == g_lastA[k]) return;
   MqlRates h[], d[];
   int nh = ClosedRates(sym, PERIOD_H4, 600, h), nd = ClosedRates(sym, PERIOD_D1, InpA_DMa + 10, d);
   if(nh < InpA_Ma + 20 || nd < InpA_DMa + 1) { g_stA[k] = "data kam (H4/D1 history load karo)"; return; }
   g_lastA[k] = t;
   double c[]; ArrayResize(c, nh); for(int i = 0; i < nh; i++) c[i] = h[i].close;
   double dc[]; ArrayResize(dc, nd); for(int i = 0; i < nd; i++) dc[i] = d[i].close;
   double atr[]; AtrArr(h, 14, atr);
   int i1 = nh - 1;
   double ma1 = SmaAt(c, InpA_Ma, i1), ma0 = SmaAt(c, InpA_Ma, i1 - 1), dma = SmaAt(dc, InpA_DMa, nd - 1);
   bool dUp = dc[nd - 1] > dma, dDn = dc[nd - 1] < dma;
   g_trA[k] = c[i1] > ma1 ? 1 : -1;
   string st = StringFormat("H4 %s MA%d, D1 %s", c[i1] > ma1 ? "upar" : "neeche", InpA_Ma, dUp ? "UP" : (dDn ? "DOWN" : "-"));
   bool cu = c[i1] > ma1 && c[i1 - 1] <= ma0 && dUp;
   bool cd = c[i1] < ma1 && c[i1 - 1] >= ma0 && dDn;
   if(cu || cd)
     {
      g_stA[k] = st + " -> " + (cu ? "BUY" : "SELL");
      Enter(k, 1, cu ? 1 : -1, InpA_SlAtr * atr[i1], InpA_TpR, cu ? "MA50 cross up + D1 up" : "MA50 cross down + D1 down");
     }
   else if(!HasPos(sym, 1)) g_stA[k] = st + ", signal ka intezaar";
  }

// Module B: H1 MACD cross + EMA200
void ModuleB(const int k)
  {
   string sym = g_sym[k];
   datetime t = iTime(sym, PERIOD_H1, 0);
   if(t == 0 || t == g_lastB[k]) return;
   MqlRates h[];
   int n = ClosedRates(sym, PERIOD_H1, 1500, h);
   if(n < InpB_Trend + 50) { g_stB[k] = "data kam (H1 history load karo)"; return; }
   g_lastB[k] = t;
   double c[]; ArrayResize(c, n); for(int i = 0; i < n; i++) c[i] = h[i].close;
   double ef[], es[], et[], atr[];
   EmaArr(c, InpB_Fast, ef); EmaArr(c, InpB_Slow, es); EmaArr(c, InpB_Trend, et); AtrArr(h, 14, atr);
   double mac[]; ArrayResize(mac, n); for(int i = 0; i < n; i++) mac[i] = ef[i] - es[i];
   double sg[]; EmaArr(mac, InpB_Sig, sg);
   int i1 = n - 1;
   g_trB[k] = c[i1] > et[i1] ? 1 : -1;
   string st = StringFormat("H1 %s EMA%d, MACD %s", c[i1] > et[i1] ? "upar" : "neeche", InpB_Trend, mac[i1] > sg[i1] ? "upar" : "neeche");
   bool cu = mac[i1] > sg[i1] && mac[i1 - 1] <= sg[i1 - 1] && mac[i1] < 0 && c[i1] > et[i1];
   bool cd = mac[i1] < sg[i1] && mac[i1 - 1] >= sg[i1 - 1] && mac[i1] > 0 && c[i1] < et[i1];
   if(cu || cd)
     {
      g_stB[k] = st + " -> " + (cu ? "BUY" : "SELL");
      Enter(k, 2, cu ? 1 : -1, InpB_SlAtr * atr[i1], InpB_TpR, cu ? "MACD cross up <0 + EMA200 up" : "MACD cross down >0 + EMA200 down");
     }
   else if(!HasPos(sym, 2)) g_stB[k] = st + ", signal ka intezaar";
  }

//====================================================================
//  DASHBOARD (Gold Luxe, full screen)
//====================================================================
#define C_BG     C'0,0,0'
#define C_PANEL  C'20,18,11'
#define C_LINE   C'74,61,26'
#define C_GOLD   C'212,175,55'
#define C_GOLD2  C'243,215,122'
#define C_TXT    C'233,228,212'
#define C_MUT    C'143,136,122'
#define C_OK     C'79,209,139'
#define C_BAD    C'255,93,93'
#define C_WARN   C'255,181,71'
#define F_SERIF  "Georgia"
#define F_SANS   "Segoe UI"
#define F_MONO   "Consolas"

double g_s = 1.0, g_k = 1.0;
int    P(const double v) { return (int)MathRound(v * g_s * g_k); }
int    FontPt(const double px) { return (int)MathMax(7, MathRound(px * g_s * 0.75)); }
void   Del(const string nm) { ObjectDelete(0, PFX + nm); }
string Dot() { return " " + ShortToString(0x00B7) + " "; }
string Spaced(const string s) { string o = ""; int n = StringLen(s); for(int i = 0; i < n; i++) o += StringSubstr(s, i, 1) + (i < n - 1 ? " " : ""); return o; }
string Cut(const string s, const int n) { return StringLen(s) <= n ? s : StringSubstr(s, 0, n - 1) + ".."; }
string Money(double v)
  {
   string cur = AccountInfoString(ACCOUNT_CURRENCY), sg = v < 0 ? "-" : "";
   v = MathAbs(v);
   string s = DoubleToString(v, 2);
   int dot = StringFind(s, ".");
   string ip = StringSubstr(s, 0, dot), fp = StringSubstr(s, dot), o = "";
   int c = 0;
   for(int i = StringLen(ip) - 1; i >= 0; i--) { o = StringSubstr(ip, i, 1) + o; c++; if(c % 3 == 0 && i > 0) o = "," + o; }
   return sg + o + fp + " " + cur;
  }
void Rect(const string nm, const int x, const int y, const int w, const int h, const color bg, const color bd, const int z = 0)
  {
   string n = PFX + nm;
   if(ObjectFind(0, n) < 0)
     {
      ObjectCreate(0, n, OBJ_RECTANGLE_LABEL, 0, 0, 0);
      ObjectSetInteger(0, n, OBJPROP_CORNER, CORNER_LEFT_UPPER);
      ObjectSetInteger(0, n, OBJPROP_BORDER_TYPE, BORDER_FLAT);
      ObjectSetInteger(0, n, OBJPROP_SELECTABLE, false);
      ObjectSetInteger(0, n, OBJPROP_HIDDEN, true);
      ObjectSetInteger(0, n, OBJPROP_BACK, false);
     }
   ObjectSetInteger(0, n, OBJPROP_XDISTANCE, x);
   ObjectSetInteger(0, n, OBJPROP_YDISTANCE, y);
   ObjectSetInteger(0, n, OBJPROP_XSIZE, MathMax(1, w));
   ObjectSetInteger(0, n, OBJPROP_YSIZE, MathMax(1, h));
   ObjectSetInteger(0, n, OBJPROP_BGCOLOR, bg);
   ObjectSetInteger(0, n, OBJPROP_COLOR, bd);
   ObjectSetInteger(0, n, OBJPROP_ZORDER, z);
  }
void Lbl(const string nm, const string txt, const int x, const int y, const double px, const color c, const string font = F_SANS, const bool right = false)
  {
   string n = PFX + nm;
   if(ObjectFind(0, n) < 0)
     {
      ObjectCreate(0, n, OBJ_LABEL, 0, 0, 0);
      ObjectSetInteger(0, n, OBJPROP_CORNER, CORNER_LEFT_UPPER);
      ObjectSetInteger(0, n, OBJPROP_SELECTABLE, false);
      ObjectSetInteger(0, n, OBJPROP_HIDDEN, true);
      ObjectSetInteger(0, n, OBJPROP_BACK, false);
      ObjectSetInteger(0, n, OBJPROP_ZORDER, 5);
     }
   ObjectSetInteger(0, n, OBJPROP_ANCHOR, right ? ANCHOR_RIGHT_UPPER : ANCHOR_LEFT_UPPER);
   ObjectSetInteger(0, n, OBJPROP_XDISTANCE, x);
   ObjectSetInteger(0, n, OBJPROP_YDISTANCE, y);
   ObjectSetString(0, n, OBJPROP_TEXT, txt == "" ? " " : txt);
   ObjectSetString(0, n, OBJPROP_FONT, font);
   ObjectSetInteger(0, n, OBJPROP_FONTSIZE, FontPt(px));
   ObjectSetInteger(0, n, OBJPROP_COLOR, c);
  }
void Btn(const string nm, const string txt, const int x, const int y, const int w, const int h, const color bg, const color fg)
  {
   string n = PFX + nm;
   if(ObjectFind(0, n) < 0)
     {
      ObjectCreate(0, n, OBJ_BUTTON, 0, 0, 0);
      ObjectSetInteger(0, n, OBJPROP_CORNER, CORNER_LEFT_UPPER);
      ObjectSetInteger(0, n, OBJPROP_SELECTABLE, false);
      ObjectSetInteger(0, n, OBJPROP_HIDDEN, true);
      ObjectSetInteger(0, n, OBJPROP_ZORDER, 10);
     }
   ObjectSetInteger(0, n, OBJPROP_XDISTANCE, x);
   ObjectSetInteger(0, n, OBJPROP_YDISTANCE, y);
   ObjectSetInteger(0, n, OBJPROP_XSIZE, w);
   ObjectSetInteger(0, n, OBJPROP_YSIZE, h);
   ObjectSetString(0, n, OBJPROP_TEXT, txt);
   ObjectSetString(0, n, OBJPROP_FONT, F_SANS);
   ObjectSetInteger(0, n, OBJPROP_FONTSIZE, FontPt(12));
   ObjectSetInteger(0, n, OBJPROP_BGCOLOR, bg);
   ObjectSetInteger(0, n, OBJPROP_COLOR, fg);
   ObjectSetInteger(0, n, OBJPROP_BORDER_COLOR, C_GOLD);
   ObjectSetInteger(0, n, OBJPROP_STATE, false);
  }
void Bar(const string nm, const string title, const string valTxt, double frac, const color fill, const int x, const int y, const int w)
  {
   frac = MathMax(0, MathMin(1, frac));
   Lbl(nm + "_t", title, x, y, 10, C_GOLD);
   Lbl(nm + "_v", valTxt, x + w, y, 10, C_TXT, F_MONO, true);
   Rect(nm + "_tr", x, y + P(18), w, (int)MathMax(3, P(7)), C'48,41,20', C'48,41,20', 1);
   Rect(nm + "_f", x, y + P(18), (int)MathMax(1, w * frac), (int)MathMax(3, P(7)), fill, fill, 2);
  }
void Card(const string nm, const int x, const int y, const int w, const int h, const string title, const string val, const color vc, const string s1, const string s2)
  {
   Rect(nm, x, y, w, h, C_PANEL, C_LINE, 1);
   Lbl(nm + "_t", Spaced(title), x + P(12), y + P(9), 10, C_GOLD);
   Lbl(nm + "_v", val, x + P(12), y + P(25), 19, vc, F_SERIF);
   Lbl(nm + "_1", s1, x + P(12), y + P(58), 9, C_TXT);
   Lbl(nm + "_2", s2, x + P(12), y + P(75), 9, C_MUT);
  }

void Dash()
  {
   if(!InpDashboard) return;
   if(MQLInfoInteger(MQL_TESTER) && !MQLInfoInteger(MQL_VISUAL_MODE)) return;
   int W = (int)ChartGetInteger(0, CHART_WIDTH_IN_PIXELS), H = (int)ChartGetInteger(0, CHART_HEIGHT_IN_PIXELS, 0);
   if(W < 50 || H < 50) return;
   int dpi = (int)TerminalInfoInteger(TERMINAL_SCREEN_DPI); if(dpi <= 0) dpi = 96;
   g_k = dpi / 96.0;
   double Wl = W / g_k, Hl = H / g_k;
   g_s = MathMax(0.8, MathMin(2.2, MathMin(Wl / 1000.0, Hl / 420.0)));
   double LW = Wl / g_s, LH = Hl / g_s;
   double M = 18, IW = LW - 2 * M;
   bool showInfo = LH >= 362, showTable = LH >= 400;
   Rect("bg", 0, 0, W, H, C_BG, C_BG, 0);
   datetime srv = NowServer();

   Lbl("brand", Spaced("SAMU TREND DUO") + "   " + EA_VERSION, P(M), P(10), 11, C_GOLD);
   Lbl("sub", "A: H4 MA50 + D1" + Dot() + "B: H1 MACD + EMA200" + Dot() + "SL + TP 1:2" + Dot() + "Magic " + (string)InpMagic + Dot() + "Lab: research/setup-12", P(M), P(28), 10, C_MUT);
   Lbl("ist", "IST  " + TimeToString(ToIst(srv), TIME_SECONDS), P(M + IW), P(9), 13, C_GOLD2, F_MONO, true);
   Lbl("srv", "SERVER  " + TimeToString(srv, TIME_SECONDS), P(M + IW), P(28), 10, C_MUT, F_MONO, true);

   double eq = Equity(), bal = Balance();
   bool canTrade = InpLiveTrading && (!InpDemoOnly || IsDemo());
   Lbl("eqT", Spaced(canTrade ? (IsDemo() ? "EQUITY  (DEMO)" : "EQUITY") : "EQUITY  (SIGNAL ONLY)"), P(M), P(52), 10, C_GOLD);
   Lbl("eq", Money(eq), P(M), P(64), 36, eq >= bal ? C_GOLD : C_BAD, F_SERIF);
   Lbl("eqS", "Balance " + Money(bal) + "     Peak " + Money(g_peak) + "     Khule trades " + (string)CountOpen() + " / " + (string)InpMaxOpen, P(M), P(112), 10, C_MUT);

   int bw = P(112), bh = P(30);
   Btn("btnClose", "CLOSE ALL", P(M + IW) - bw, P(66), bw, bh, C'48,10,10', C_BAD);
   Btn("btnPause", g_paused ? "RESUME" : "PAUSE", P(M + IW) - 2 * bw - P(8), P(66), bw, bh, g_paused ? C_GOLD : C_PANEL, g_paused ? C_BG : C_GOLD);
   Btn("btnReset", "RESET GUARD", P(M + IW) - 3 * bw - P(16), P(66), bw, bh, g_halted ? C_WARN : C_PANEL, g_halted ? C_BG : C_MUT);

   double ddp = g_peak > 0 ? MathMax(0, (g_peak - eq) / g_peak * 100) : 0;
   string al; color ac = C_GOLD2, ab = C'18,15,7';
   if(!g_ready) { al = "INPUT GALAT: " + g_cfgErr; ac = C_BAD; ab = C'34,8,8'; }
   else if(InpLiveTrading && InpDemoOnly && !IsDemo()) { al = "REAL ACCOUNT: ye EA abhi sirf DEMO ke liye hai, koi order nahi lagega (InpDemoOnly)"; ac = C_BAD; ab = C'34,8,8'; }
   else if(g_halted) { al = StringFormat("DD GUARD: equity peak se %.1f%% neeche gaya, nayi entry band. Khule trade SL/TP par chal rahe. Jaanch ke baad RESET GUARD", InpDDGuardPct); ac = C_BAD; ab = C'34,8,8'; }
   else if(g_lastErr != "" && TimeCurrent() - g_lastErrT < 60) { al = g_lastErr; ac = C_BAD; ab = C'34,8,8'; }
   else if(!InpLiveTrading) { al = "SIGNAL ONLY: koi order nahi, sirf log. Order ke liye InpLiveTrading = true"; ac = C_WARN; ab = C'34,24,6'; }
   else if(g_paused) { al = "PAUSED: nayi entry band, khule trades ke SL/TP chal rahe hain"; ac = C_WARN; ab = C'34,24,6'; }
   else if(g_lastSig != "") al = "Aakhri signal: " + g_lastSig;
   else al = "READY: H4 / H1 candle band hone par signal dekhta hai (trend setup, din me 0-2 trade, kabhi kai din koi nahi)";
   Rect("al", P(M), P(136), P(IW), P(30), ab, ac, 1);
   Lbl("alT", Cut(al, 150), P(M + 12), P(143), 11, ac);

   // cards: TREND / BASKET / TODAY / CYCLE
   double gap = 10, cw = (IW - 3 * gap) / 4.0;
   string tr1 = "", tr2 = "";
   for(int k = 0; k < NS; k++)
     {
      if(!g_ok[k]) continue;
      string s = StringFormat("%s A%s B%s", g_sym[k], g_trA[k] > 0 ? "+" : (g_trA[k] < 0 ? "-" : "?"), g_trB[k] > 0 ? "+" : (g_trB[k] < 0 ? "-" : "?"));
      if(StringLen(tr1) < 30) tr1 += (tr1 == "" ? "" : "  ") + s; else tr2 += (tr2 == "" ? "" : "  ") + s;
     }
   int up = 0, dn = 0; for(int k = 0; k < NS; k++) if(g_ok[k]) { if(g_trA[k] > 0) up++; if(g_trA[k] < 0) dn++; }
   Card("cT", P(M), P(176), P(cw), P(96), "TREND", up > dn ? "UP" : (dn > up ? "DOWN" : "MIXED"), up > dn ? C_OK : (dn > up ? C_BAD : C_GOLD2), Cut(tr1, 40), Cut(tr2 == "" ? "+ = upar, - = neeche (A H4 MA50, B H1 EMA200)" : tr2, 46));
   double fl = 0, lots = 0; int nb = 0, ns = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      if(!MinePos(i)) continue;
      fl += PositionGetDouble(POSITION_PROFIT) + PositionGetDouble(POSITION_SWAP);
      lots += PositionGetDouble(POSITION_VOLUME);
      if(PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY) nb++; else ns++;
     }
   Card("cB", P(M + cw + gap), P(176), P(cw), P(96), "BASKET", Money(fl), fl >= 0 ? C_OK : C_BAD, StringFormat("%d BUY  %d SELL  lot %.2f", nb, ns, lots), "Har trade ka apna SL + TP (1:2)");
   datetime d0 = (datetime)((UtcDay(srv) * 86400) + (long)(InpServerGMT * 3600));
   double tpl; int tn, tw; Realized(d0, tpl, tn, tw);
   Card("cD", P(M + 2 * (cw + gap)), P(176), P(cw), P(96), "TODAY", Money(tpl), tpl >= 0 ? C_OK : C_BAD, StringFormat("%d trade band, %d jeet", tn, tw), "Din 00:00 UTC = 05:30 IST se");
   MqlDateTime md; TimeToStruct(ToUtc(srv), md); md.day = 1; md.hour = 0; md.min = 0; md.sec = 0;
   datetime m0 = (datetime)((long)StructToTime(md) + (long)(InpServerGMT * 3600));
   double mpl; int mn, mw; Realized(m0, mpl, mn, mw);
   Card("cC", P(M + 3 * (cw + gap)), P(176), P(cw), P(96), "CYCLE  (MAHINA)", Money(mpl), mpl >= 0 ? C_OK : C_BAD, StringFormat("%d trade, jeet %.0f%%", mn, mn > 0 ? 100.0 * mw / mn : 0), "1:2 me 34% jeet = barabar");

   // bars
   double bg2 = 26, bwl = (IW - 2 * bg2) / 3.0;
   double mstart = bal - mpl, mtp = mstart > 0 ? mpl / mstart * 100 : 0;
   double riskOpen = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      if(!MinePos(i)) continue;
      string sy = PositionGetString(POSITION_SYMBOL);
      int dr = PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY ? 1 : -1;
      double op = PositionGetDouble(POSITION_PRICE_OPEN), sl = PositionGetDouble(POSITION_SL);
      if(sl > 0 && dr * (op - sl) > 0) riskOpen += LossPerLot(sy, dr, op, sl) * PositionGetDouble(POSITION_VOLUME);
     }
   double rop = bal > 0 ? riskOpen / bal * 100 : 0;
   Bar("pT", "TARGET (MAHINA)", StringFormat("%+.2f%% / %.1f%%", mtp, InpMonthTarget), InpMonthTarget > 0 ? mtp / InpMonthTarget : 0, C_OK, P(M), P(284), P(bwl));
   Bar("pD", "DRAWDOWN OF LIMIT", StringFormat("%.2f%% / %.0f%%", ddp, InpDDGuardPct), InpDDGuardPct > 0 ? ddp / InpDDGuardPct : 0, ddp > InpDDGuardPct * 0.7 ? C_BAD : C_GOLD, P(M + bwl + bg2), P(284), P(bwl));
   Bar("pR", "KHULA RISK (SL TAK)", StringFormat("%.2f%% balance", rop), rop / MathMax(0.01, InpRiskPct * InpMaxOpen), C_WARN, P(M + 2 * (bwl + bg2)), P(284), P(bwl));

   if(showInfo)
     {
      string spr = "";
      for(int k = 0; k < NS; k++) if(g_ok[k]) spr += (spr == "" ? "" : ", ") + g_sym[k] + " " + (string)SymbolInfoInteger(g_sym[k], SYMBOL_SPREAD);
      Lbl("info", StringFormat("Trades %d", CountOpen()) + Dot() + StringFormat("Lot %.2f", lots) + Dot() + (InpRiskMoney > 0 ? "Risk/trade " + Money(InpRiskMoney) : StringFormat("Risk/trade %.2f%%", InpRiskPct)) + Dot() +
          "Spread pts: " + spr + Dot() + "News: filter nahi (Lab me bhi nahi)", P(M), P(322), 10, C_MUT);
      string a1 = "", b1 = "";
      for(int k = 0; k < NS; k++) if(g_ok[k]) { a1 += (a1 == "" ? "" : " | ") + g_sym[k] + ": " + g_stA[k]; b1 += (b1 == "" ? "" : " | ") + g_sym[k] + ": " + g_stB[k]; }
      Lbl("info2", Cut("A " + a1, 170), P(M), P(340), 9, C_TXT);
      Lbl("info3", Cut("B " + b1, 170), P(M), P(354), 9, C_TXT);
     }
   else { Del("info"); Del("info2"); Del("info3"); }

   double cx[8]; cx[0] = M; cx[1] = M + 110; cx[2] = M + 150; cx[3] = M + 210; cx[4] = M + 280; cx[5] = M + 390; cx[6] = M + 560; cx[7] = M + IW;
   string hd[8] = {"SYMBOL", "MOD", "TYPE", "LOT", "OPEN", "SL / TP", "BACHA SAMAY", "P/L"};
   int maxRows = showTable ? (int)MathMax(0, MathMin(8, MathFloor((LH - 400) / 19.0))) : 0;
   if(showTable) { for(int c = 0; c < 8; c++) Lbl("th" + (string)c, hd[c], P(cx[c]), P(374), 9, C_GOLD, F_SANS, c == 7); Rect("thl", P(M), P(390), P(IW), 1, C_LINE, C_LINE, 1); }
   else { for(int c = 0; c < 8; c++) Del("th" + (string)c); Del("thl"); }
   int row = 0;
   for(int i = PositionsTotal() - 1; i >= 0 && row < maxRows; i--)
     {
      if(!MinePos(i)) continue;
      string sym = PositionGetString(POSITION_SYMBOL);
      int dg = (int)SymbolInfoInteger(sym, SYMBOL_DIGITS);
      bool buy = PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY;
      long m = PositionGetInteger(POSITION_MAGIC);
      double pr = PositionGetDouble(POSITION_PROFIT) + PositionGetDouble(POSITION_SWAP);
      long lim = (m == MagicOf(1)) ? (long)InpA_MaxDays * 86400 : (long)InpB_MaxHours * 3600;
      long left = lim - ((long)srv - (long)PositionGetInteger(POSITION_TIME)); if(left < 0) left = 0;
      double y = 396 + row * 19;
      string r = "r" + (string)row + "_";
      Lbl(r + "0", sym, P(cx[0]), P(y), 10, C_TXT, F_MONO);
      Lbl(r + "1", m == MagicOf(1) ? "A" : "B", P(cx[1]), P(y), 10, C_GOLD2, F_MONO);
      Lbl(r + "2", buy ? "BUY" : "SELL", P(cx[2]), P(y), 10, buy ? C_OK : C_BAD, F_MONO);
      Lbl(r + "3", DoubleToString(PositionGetDouble(POSITION_VOLUME), 2), P(cx[3]), P(y), 10, C_TXT, F_MONO);
      Lbl(r + "4", DoubleToString(PositionGetDouble(POSITION_PRICE_OPEN), dg), P(cx[4]), P(y), 10, C_TXT, F_MONO);
      Lbl(r + "5", DoubleToString(PositionGetDouble(POSITION_SL), dg) + " / " + DoubleToString(PositionGetDouble(POSITION_TP), dg), P(cx[5]), P(y), 10, C_MUT, F_MONO);
      Lbl(r + "6", StringFormat("%dd %02dh", (int)(left / 86400), (int)((left % 86400) / 3600)), P(cx[6]), P(y), 10, C_MUT, F_MONO);
      Lbl(r + "7", Money(pr), P(cx[7]), P(y), 10, pr >= 0 ? C_OK : C_BAD, F_MONO, true);
      row++;
     }
   for(int r = row; r < 8; r++) for(int c = 0; c < 8; c++) Del("r" + (string)r + "_" + (string)c);
   if(showTable && row == 0) Lbl("empty", "Koi khuli trade nahi", P(M), P(398), 10, C_MUT); else Del("empty");
   ChartRedraw(0);
  }

//====================================================================
//  EVENTS
//====================================================================
bool CheckInputs(string &err)
  {
   err = "";
   if(InpRiskPct <= 0 || InpRiskPct > 3) err += "Risk/trade 0-3% ke beech; ";
   if(InpRiskMoney < 0) err += "Fixed risk >= 0; ";
   if(InpA_Ma < 2 || InpA_DMa < 2 || InpA_SlAtr <= 0 || InpA_TpR <= 0 || InpA_MaxDays < 1) err += "Module A inputs galat; ";
   if(InpB_Fast < 1 || InpB_Slow <= InpB_Fast || InpB_Sig < 1 || InpB_Trend < 2 || InpB_SlAtr <= 0 || InpB_TpR <= 0 || InpB_MaxHours < 1) err += "Module B inputs galat; ";
   if(InpMaxPerDay < 1 || InpMaxOpen < 1) err += "Max per day / max open >= 1; ";
   g_sym[0] = InpSym1; g_sym[1] = InpSym2; g_sym[2] = InpSym3;
   int ok = 0;
   for(int k = 0; k < NS; k++)
     {
      g_ok[k] = g_sym[k] != "" && SymbolSelect(g_sym[k], true);
      if(g_ok[k]) ok++;
      else if(g_sym[k] != "") Print(EA_NAME, ": symbol nahi mila: ", g_sym[k], " (Market Watch me naam dekho)");
     }
   if(ok == 0) err += "Koi symbol nahi mila (Exness: XAUUSDm, USOILm, BTCUSDm); ";
   return err == "";
  }

int OnInit()
  {
   for(int k = 0; k < NS; k++) { g_lastA[k] = 0; g_lastB[k] = 0; g_stA[k] = "-"; g_stB[k] = "-"; g_trA[k] = 0; g_trB[k] = 0; }
   g_ready = CheckInputs(g_cfgErr);
   if(!g_ready)
     {
      Print(EA_NAME, " input error: ", g_cfgErr);   // popup nahi, dashboard banner me dikhega
      if(MQLInfoInteger(MQL_TESTER)) return INIT_PARAMETERS_INCORRECT;
     }
   for(int k = 0; k < NS; k++) if(g_ok[k] && k == 2 && !InpB_OnSym3) g_stB[k] = "band (InpB_OnSym3)";
   g_peak = MathMax(GVGet("peak", 0), Balance());
   GVSet("peak", g_peak);
   g_paused = GVGet("paused", 0) == 1;
   g_halted = GVGet("halted", 0) == 1;
   if(InpDashboard && !(MQLInfoInteger(MQL_TESTER) && !MQLInfoInteger(MQL_VISUAL_MODE)))
     {
      if(InpHidePrice) ChartSetInteger(0, CHART_SHOW, false);
      Dash();
     }
   EventSetTimer(1);
   PrintFormat("%s %s ready [%s%s]: risk %.2f%%/trade, A %s, B %s", EA_NAME, EA_VERSION, InpLiveTrading ? "LIVE" : "SIGNAL ONLY", IsDemo() ? " DEMO" : " REAL",
               InpRiskPct, InpA_On ? "on" : "off", InpB_On ? "on" : "off");
   return INIT_SUCCEEDED;
  }

void OnDeinit(const int reason)
  {
   EventKillTimer();
   ObjectsDeleteAll(0, PFX);
   ChartSetInteger(0, CHART_SHOW, true);
   ChartRedraw(0);
  }

void Engine()
  {
   if(!g_ready) return;
   double eq = Equity();
   if(eq > g_peak && CountOpen() == 0) { g_peak = eq; GVSet("peak", g_peak); }
   if(Balance() > g_peak) { g_peak = Balance(); GVSet("peak", g_peak); }
   if(InpDDGuardPct > 0 && !g_halted && g_peak > 0 && (g_peak - eq) / g_peak * 100 >= InpDDGuardPct)
     {
      g_halted = true; GVSet("halted", 1);
      SetErr(StringFormat("DD GUARD: equity peak se %.1f%% neeche, nayi entry band", InpDDGuardPct));
     }
   TimeExits();
   for(int k = 0; k < NS; k++)
     {
      if(!g_ok[k]) continue;
      if(InpA_On) ModuleA(k);
      if(InpB_On && (k != 2 || InpB_OnSym3)) ModuleB(k);
     }
  }

void OnTick()
  {
   Engine();
   if(GetTickCount() - g_lastDash > 500) { g_lastDash = GetTickCount(); Dash(); }
  }

void OnTimer()
  {
   Engine();   // chart ka symbol band ho tab bhi baaki symbols chalte rahen
   if(InpDashboard) Dash();
  }

void OnChartEvent(const int id, const long &lparam, const double &dparam, const string &sparam)
  {
   if(id == CHARTEVENT_CHART_CHANGE) { Dash(); return; }
   if(id != CHARTEVENT_OBJECT_CLICK) return;
   if(sparam == PFX + "btnPause") { g_paused = !g_paused; GVSet("paused", g_paused ? 1 : 0); Print(EA_NAME, g_paused ? ": PAUSED" : ": RESUMED"); }
   else if(sparam == PFX + "btnClose") { CloseAll("MANUAL_CLOSE_ALL"); Print(EA_NAME, ": CLOSE ALL button"); }
   else if(sparam == PFX + "btnReset") { if(g_halted) { g_halted = false; GVSet("halted", 0); g_peak = Equity(); GVSet("peak", g_peak); Print(EA_NAME, ": RESET GUARD, naya peak ", g_peak); } }
   else return;
   ObjectSetInteger(0, sparam, OBJPROP_STATE, false);
   Dash();
  }
//+------------------------------------------------------------------+

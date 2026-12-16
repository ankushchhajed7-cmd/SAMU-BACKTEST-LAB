//+------------------------------------------------------------------+
//|                                    SAMU Core3 Shield v1.00.mq5   |
//|  3 alag strategy, har trade par SL, ek risk budget (DD hadd).    |
//|  Same rules as SAMU Backtest Lab: research/core3/lib.mjs         |
//+------------------------------------------------------------------+
// v1.00 (16 Dec 2026)
//  - Leg G: XAUUSD Asian range (00:00-06:59 srv) breakout 07:00-12:59 srv, SL = range ka doosra sira, TP = k x SL, 20:00 srv band
//  - Leg T: EURUSD / GBPUSD H1 trend pullback (EMA50/200 + ADX + EMA20 reclaim), SL ATR x, TP R x, max 72 ghante
//  - Leg M: EURGBP / AUDCAD Asian session mean reversion (M15 BB + RSI), TP = BB mid, SL ATR x, 07:00 srv band
//  - Risk budget: risk = min(base %, (DD hadd - buffer) - DD% - khule trades ka risk%) -> DD hadd ke andar (gap/slippage chhod kar)
//  - Din loss %, hafta loss %, max 3 khule, ek symbol ek trade, Friday 18:00 ke baad nayi entry nahi, 20:00 sab band
//  - Hard guard: equity peak balance se hard % neeche -> sab band + EA ruk jaata hai (RESET GUARD button)
//  - News filter (MT5 calendar, high impact) sirf nayi entry rokta hai
//  - Full-screen Gold Luxe dashboard
#property copyright   "SAMU"
#property version     "1.00"
#property description "SAMU Core3 Shield: gold breakout + H1 trend + Asian mean reversion, har trade par SL, risk budget se drawdown hadd. Rules = SAMU Backtest Lab research/core3."

#include <Trade\Trade.mqh>
CTrade trade;

input group "Mode"
input bool   InpLiveTrading    = false;     // false = SIGNAL ONLY (koi order nahi, sirf dashboard + log); true = asli trade
input long   InpMagic          = 770700;    // Magic number
input int    InpSlippagePts    = 50;        // Max slippage (points)
input double InpServerGMT      = 0;         // Server GMT offset (Exness = 0). Rules UTC ke hisaab se hain.
input group "Symbols (Exness = m suffix)"
input string InpSymGold        = "XAUUSDm"; // Leg G symbol
input string InpSymT1          = "EURUSDm"; // Leg T symbol 1
input string InpSymT2          = "GBPUSDm"; // Leg T symbol 2
input string InpSymM1          = "EURGBPm"; // Leg M symbol 1
input string InpSymM2          = "AUDCADm"; // Leg M symbol 2
input group "Leg G: gold Asian range breakout"
input bool   InpLegG           = true;      // Leg G chalu
input double InpG_RangeMin     = 0.25;      // Range >= ATR(D1,14) x ye
input double InpG_RangeMax     = 1.0;       // Range <= ATR(D1,14) x ye
input double InpG_BufAtr       = 0.02;      // Breakout buffer = ATR(D1) x ye
input double InpG_TpR          = 2.0;       // TP = SL doori x ye
input bool   InpG_Trend        = true;      // Sirf D1 EMA50 ki disha me (kal ka close vs EMA50)
input int    InpG_ExitHour     = 20;        // Time exit (UTC ghanta)
input group "Leg T: H1 trend pullback"
input bool   InpLegT           = false;     // Leg T chalu (backtest 2021-26 minus, isliye default band)
input double InpT_AdxMin       = 22;        // ADX(14) >= ye
input double InpT_SlAtr        = 1.5;       // SL = ATR(H1,14) x ye
input double InpT_TpR          = 2.0;       // TP = SL x ye
input int    InpT_MaxHours     = 72;        // Max ghante
input group "Leg M: Asian mean reversion"
input bool   InpLegM           = false;     // Leg M chalu (backtest 2021-26 minus, isliye default band)
input double InpM_Dev          = 2.0;       // Bollinger(20) deviation
input double InpM_RsiLo        = 30;        // RSI(14) < ye = BUY, > 100-ye = SELL
input double InpM_SlAtr        = 2.0;       // SL = ATR(M15,14) x ye
input int    InpM_ExitHour     = 7;         // Time exit (UTC ghanta)
input group "Risk budget (drawdown hadd)"
input double InpBaseRiskPct    = 0.25;      // Har trade ka risk (% balance)
input double InpDDCapPct       = 5.0;       // Drawdown hadd (% peak balance)
input double InpBufferPct      = 1.0;       // Gap/slippage ke liye chhoda hissa (budget = hadd - ye)
input double InpMinRiskPct     = 0.05;      // Isse kam risk bache to trade nahi
input double InpHardStopPct    = 4.5;       // Equity itna % peak se neeche = sab band + EA ruka
input double InpDayLossPct     = 1.0;       // Din ka realized loss % -> us din nayi entry nahi
input double InpWeekLossPct    = 2.5;       // Hafte ka realized loss % -> hafta nayi entry nahi
input int    InpMaxOpen        = 3;         // Max khule trades (sab legs milakar)
input group "Filters"
input bool   InpNewsFilter     = true;      // News filter (high impact, sirf nayi entry)
input string InpNewsCurrencies = "USD,EUR,GBP,AUD,CAD"; // News currencies
input int    InpNewsBeforeMin  = 30;        // News se pehle (min)
input int    InpNewsAfterMin   = 30;        // News ke baad (min)
input int    InpMaxSpreadPts   = 0;         // Max spread (points, 0 = off)
input group "Dashboard"
input bool   InpDashboard      = true;      // Gold Luxe dashboard (full screen)
input bool   InpHidePriceChart = true;      // Price chart chhupao
input bool   InpLogTrades      = true;      // Signal / trade log CSV (MQL5\Files)

#define EA_NAME    "SAMU Core3 Shield"
#define EA_VERSION "v1.00"
#define PFX        "C3S_"
#define IST_SEC    19800
#define NSYM       5

//====================================================================
//  STATE
//====================================================================
string   g_sym[NSYM];
string   g_leg[NSYM] = {"G", "T", "T", "M", "M"};
bool     g_symOk[NSYM];
datetime g_lastH1[NSYM], g_lastM15[NSYM];
string   g_lastNight[NSYM];
string   g_status[NSYM];

// leg G (gold) day state
long     g_gDay = -1;
double   g_gHi = 0, g_gLo = 0, g_gAtr = 0, g_gBuf = 0;
int      g_gTrend = 0;
bool     g_gValid = false, g_gDone = false;
string   g_gWhy = "";

bool     g_ready = false;
string   g_cfgErr = "";
bool     g_paused = false;
bool     g_halted = false;
double   g_peak = 0;
long     g_dayKey = -1, g_weekKey = -1;
double   g_dayStartBal = 0, g_weekStartBal = 0;
double   g_dayReal = 0, g_weekReal = 0;
string   g_lastErr = "";
datetime g_lastErrT = 0;
string   g_lastSignal = "";
bool     g_newsBlock = false;
string   g_newsTxt = "";
datetime g_newsLoaded = 0;
datetime g_newsT[];
string   g_newsN[];
uint     g_lastDash = 0;

string GVN(const string k) { return PFX + (string)InpMagic + "_" + k; }
void   GVSet(const string k, const double v) { GlobalVariableSet(GVN(k), v); }
double GVGet(const string k, const double def) { return GlobalVariableCheck(GVN(k)) ? GlobalVariableGet(GVN(k)) : def; }
void   SetErr(const string e) { g_lastErr = e; g_lastErrT = TimeCurrent(); Print(EA_NAME, ": ", e); }

//====================================================================
//  TIME (rules UTC me; server = UTC + InpServerGMT)
//====================================================================
datetime NowServer() { return MQLInfoInteger(MQL_TESTER) ? TimeCurrent() : TimeTradeServer(); }
datetime ToUtc(const datetime srv) { return (datetime)((long)srv - (long)(InpServerGMT * 3600)); }
datetime ToIst(const datetime srv) { return (datetime)((long)ToUtc(srv) + IST_SEC); }
string   IstHM(const datetime srv) { return TimeToString(ToIst(srv), TIME_MINUTES); }
int      UtcDow(const datetime srv) { MqlDateTime d; TimeToStruct(ToUtc(srv), d); return d.day_of_week; }
int      UtcMin(const datetime srv) { MqlDateTime d; TimeToStruct(ToUtc(srv), d); return d.hour * 60 + d.min; }
int      UtcDayOfMonth(const datetime srv) { MqlDateTime d; TimeToStruct(ToUtc(srv), d); return d.day; }
long     UtcDayKey(const datetime srv) { return (long)ToUtc(srv) / 86400; }
long     UtcWeekKey(const datetime srv) { long d = UtcDayKey(srv); return (d + 3) / 7; } // 1 Jan 1970 = Thursday -> Monday se hafta
string   UtcDateStr(const datetime utc) { return TimeToString(utc, TIME_DATE); }
// Lab: Friday 18:00 UTC ke baad / weekend nayi entry nahi; Friday 20:00 UTC sab band
bool NoNewEntry(const datetime srv) { int w = UtcDow(srv), m = UtcMin(srv); return (w == 5 && m >= 18 * 60) || w == 6 || w == 0; }
bool FriClose(const datetime srv) { return UtcDow(srv) == 5 && UtcMin(srv) >= 20 * 60; }
// Lab: NFP (pehla Friday) 12:00-14:30 UTC nayi entry nahi
bool NfpBlock(const datetime srv) { if(UtcDow(srv) != 5 || UtcDayOfMonth(srv) > 7) return false; int m = UtcMin(srv); return m >= 12 * 60 && m < 14 * 60 + 30; }

//====================================================================
//  NEWS FILTER (MT5 calendar)
//====================================================================
void LoadNews()
  {
   g_newsLoaded = TimeCurrent();
   ArrayResize(g_newsT, 0); ArrayResize(g_newsN, 0);
   if(!InpNewsFilter || MQLInfoInteger(MQL_TESTER)) return;
   datetime now = TimeTradeServer();
   string cur[];
   int nc = StringSplit(InpNewsCurrencies, ',', cur);
   for(int c = 0; c < nc; c++)
     {
      string ccy = cur[c];
      StringTrimLeft(ccy); StringTrimRight(ccy);
      if(ccy == "") continue;
      MqlCalendarValue vals[];
      CalendarValueHistory(vals, now - 6 * 3600, now + 36 * 3600, NULL, ccy);
      for(int i = 0; i < ArraySize(vals); i++)
        {
         MqlCalendarEvent ev;
         if(!CalendarEventById(vals[i].event_id, ev)) continue;
         if(ev.importance != CALENDAR_IMPORTANCE_HIGH) continue;
         int k = ArraySize(g_newsT);
         ArrayResize(g_newsT, k + 1); ArrayResize(g_newsN, k + 1);
         g_newsT[k] = vals[i].time; g_newsN[k] = ccy + " " + ev.name;
        }
     }
  }

void UpdateNews()
  {
   g_newsBlock = false;
   if(!InpNewsFilter) { g_newsTxt = "off"; return; }
   if(MQLInfoInteger(MQL_TESTER)) { g_newsTxt = "tester: sirf NFP rule"; return; }
   if(TimeCurrent() - g_newsLoaded > 600) LoadNews();
   datetime now = TimeTradeServer(), nextT = 0;
   for(int i = 0; i < ArraySize(g_newsT); i++)
     {
      datetime t = g_newsT[i];
      if(now >= t - InpNewsBeforeMin * 60 && now <= t + InpNewsAfterMin * 60)
        {
         g_newsBlock = true;
         g_newsTxt = "NEWS " + g_newsN[i] + " " + IstHM(t) + " IST  -  " + IstHM(t + InpNewsAfterMin * 60) + " IST tak nayi entry band";
         return;
        }
      if(t > now && (nextT == 0 || t < nextT)) nextT = t;
     }
   g_newsTxt = (nextT > 0) ? "next " + IstHM(nextT) + " IST" : "clear";
  }

bool EntryBlocked(const datetime srv, string &why)
  {
   why = "";
   if(g_halted) { why = "HARD GUARD"; return true; }
   if(g_paused) { why = "PAUSED"; return true; }
   if(NoNewEntry(srv)) { why = "Friday/weekend"; return true; }
   if(NfpBlock(srv)) { why = "NFP"; return true; }
   if(g_newsBlock) { why = "news"; return true; }
   return false;
  }

//====================================================================
//  INDICATORS (Lab jaisa: EMA SMA se seed, ATR = SMA(TR), RSI/ADX Wilder, BB population SD)
//  arrays oldest -> newest (index 0 = sabse purana)
//====================================================================
void EmaArr(const double &x[], const int n, double &r[])
  {
   int L = ArraySize(x); ArrayResize(r, L); ArrayInitialize(r, EMPTY_VALUE);
   if(L < n) return;
   double a = 2.0 / (n + 1), s = 0;
   for(int j = 0; j < n; j++) s += x[j];
   r[n - 1] = s / n;
   for(int i = n; i < L; i++) r[i] = a * x[i] + (1 - a) * r[i - 1];
  }
double SmaAt(const double &x[], const int n, const int i)
  {
   if(i < n - 1) return EMPTY_VALUE;
   double s = 0; for(int j = i - n + 1; j <= i; j++) s += x[j];
   return s / n;
  }
void TrArr(const MqlRates &b[], double &tr[])
  {
   int L = ArraySize(b); ArrayResize(tr, L);
   for(int i = 0; i < L; i++)
      tr[i] = (i == 0) ? b[i].high - b[i].low : MathMax(b[i].high, b[i - 1].close) - MathMin(b[i].low, b[i - 1].close);
  }
double AtrAt(const MqlRates &b[], const int n, const int i) { double tr[]; TrArr(b, tr); return SmaAt(tr, n, i); }
void RsiArr(const double &x[], const int n, double &r[])
  {
   int L = ArraySize(x); ArrayResize(r, L); ArrayInitialize(r, EMPTY_VALUE);
   double g = 0, l = 0;
   for(int i = 1; i < L; i++)
     {
      double d = x[i] - x[i - 1], up = d > 0 ? d : 0, dn = d < 0 ? -d : 0;
      if(i <= n)
        {
         g += up; l += dn;
         if(i == n) { g /= n; l /= n; r[i] = (l == 0) ? 100 : 100 - 100 / (1 + g / l); }
        }
      else
        {
         g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n;
         r[i] = (l == 0) ? 100 : 100 - 100 / (1 + g / l);
        }
     }
  }
void AdxArr(const MqlRates &b[], const int n, double &r[])
  {
   int L = ArraySize(b); ArrayResize(r, L); ArrayInitialize(r, EMPTY_VALUE);
   double tr = 0, pd = 0, md = 0, ad = EMPTY_VALUE, dsum = 0; int dcnt = 0;
   for(int i = 1; i < L; i++)
     {
      double up = b[i].high - b[i - 1].high, dn = b[i - 1].low - b[i].low;
      double p = (up > dn && up > 0) ? up : 0, m = (dn > up && dn > 0) ? dn : 0;
      double t = MathMax(b[i].high, b[i - 1].close) - MathMin(b[i].low, b[i - 1].close);
      if(i <= n) { tr += t; pd += p; md += m; if(i < n) continue; }
      else { tr = tr - tr / n + t; pd = pd - pd / n + p; md = md - md / n + m; }
      double pdi = tr > 0 ? 100 * pd / tr : 0, mdi = tr > 0 ? 100 * md / tr : 0;
      double dx = (pdi + mdi) > 0 ? 100 * MathAbs(pdi - mdi) / (pdi + mdi) : 0;
      if(ad == EMPTY_VALUE)
        {
         dsum += dx; dcnt++;
         if(dcnt == n) { ad = dsum / n; r[i] = ad; }
        }
      else { ad = (ad * (n - 1) + dx) / n; r[i] = ad; }
     }
  }

// oldest->newest closed bars (last element = aakhri BAND bar)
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
//  POSITIONS + RISK
//====================================================================
bool MinePos(const int i)
  {
   ulong tk = PositionGetTicket(i);
   if(tk == 0) return false;
   return PositionGetInteger(POSITION_MAGIC) == InpMagic;
  }
int CountOpen()
  {
   int n = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--) if(MinePos(i)) n++;
   return n;
  }
bool HasPos(const string sym)
  {
   for(int i = PositionsTotal() - 1; i >= 0; i--)
      if(MinePos(i) && PositionGetString(POSITION_SYMBOL) == sym) return true;
   return false;
  }
// ek lot par entry se SL tak ka nuksaan (account currency, positive)
double LossPerLot(const string sym, const int dir, const double ep, const double sl)
  {
   double p = 0;
   if(!OrderCalcProfit(dir > 0 ? ORDER_TYPE_BUY : ORDER_TYPE_SELL, sym, 1.0, ep, sl, p)) return 0;
   return MathAbs(p);
  }
// khule trades ka bacha risk (SL tak), account currency
double OpenRiskMoney()
  {
   double s = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      if(!MinePos(i)) continue;
      string sym = PositionGetString(POSITION_SYMBOL);
      double sl = PositionGetDouble(POSITION_SL), op = PositionGetDouble(POSITION_PRICE_OPEN), v = PositionGetDouble(POSITION_VOLUME);
      int dir = PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY ? 1 : -1;
      if(sl <= 0) { s += 0; continue; }
      if(dir * (sl - op) >= 0) continue; // SL profit side me (BE) = risk 0
      s += LossPerLot(sym, dir, op, sl) * v;
     }
   return s;
  }
double Balance() { return AccountInfoDouble(ACCOUNT_BALANCE); }
double Equity()  { return AccountInfoDouble(ACCOUNT_EQUITY); }
double DDPct()   { return g_peak > 0 ? MathMax(0, (g_peak - Balance()) / g_peak * 100.0) : 0; }
double OpenRiskPct() { return g_peak > 0 ? OpenRiskMoney() / g_peak * 100.0 : 0; }
double BudgetPct() { return (InpDDCapPct - InpBufferPct) - DDPct() - OpenRiskPct(); }

// realized P/L of this EA between t0..now (deal history)
double RealizedSince(const datetime t0)
  {
   if(!HistorySelect(t0, TimeCurrent() + 86400)) return 0;
   double s = 0;
   for(int i = HistoryDealsTotal() - 1; i >= 0; i--)
     {
      ulong d = HistoryDealGetTicket(i);
      if(d == 0) continue;
      if(HistoryDealGetInteger(d, DEAL_MAGIC) != InpMagic) continue;
      long en = HistoryDealGetInteger(d, DEAL_ENTRY);
      if(en != DEAL_ENTRY_OUT && en != DEAL_ENTRY_OUT_BY && en != DEAL_ENTRY_INOUT) continue;
      s += HistoryDealGetDouble(d, DEAL_PROFIT) + HistoryDealGetDouble(d, DEAL_SWAP) + HistoryDealGetDouble(d, DEAL_COMMISSION);
     }
   return s;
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

// Lab portfolio() jaisa: max open, ek symbol ek trade, din/hafta loss, risk budget
bool RiskGate(const string sym, double &riskPct, string &why)
  {
   why = ""; riskPct = 0;
   if(CountOpen() >= InpMaxOpen) { why = "max " + (string)InpMaxOpen + " khule"; return false; }
   if(HasPos(sym)) { why = "is symbol par trade khula"; return false; }
   if(g_dayStartBal > 0 && -g_dayReal / g_dayStartBal * 100.0 >= InpDayLossPct) { why = "din ka loss hadd"; return false; }
   if(g_weekStartBal > 0 && -g_weekReal / g_weekStartBal * 100.0 >= InpWeekLossPct) { why = "hafte ka loss hadd"; return false; }
   double b = BudgetPct();
   riskPct = MathMin(InpBaseRiskPct, b);
   if(riskPct < InpMinRiskPct) { why = StringFormat("risk budget khatam (%.2f%%)", b); return false; }
   return true;
  }

string LegComment(const string leg) { return "C3" + leg; }

void LogLine(const string s)
  {
   if(!InpLogTrades) return;
   int h = FileOpen("C3S_log_" + (string)InpMagic + ".csv", FILE_READ | FILE_WRITE | FILE_CSV | FILE_ANSI | FILE_SHARE_READ, ',');
   if(h == INVALID_HANDLE) return;
   FileSeek(h, 0, SEEK_END);
   FileWrite(h, TimeToString(TimeTradeServer(), TIME_DATE | TIME_SECONDS), s);
   FileClose(h);
  }

// market entry: dir, SL price, TP price (TP 0 = none)
bool Enter(const int k, const int dir, const double sl, const double tp, const string why)
  {
   string sym = g_sym[k];
   double ask = SymbolInfoDouble(sym, SYMBOL_ASK), bid = SymbolInfoDouble(sym, SYMBOL_BID);
   double ep = dir > 0 ? ask : bid;
   if(ep <= 0) { SetErr(sym + ": price nahi"); return false; }
   if(dir * (ep - sl) <= 0) { SetErr(sym + ": SL galat side"); return false; }
   if(InpMaxSpreadPts > 0 && SymbolInfoInteger(sym, SYMBOL_SPREAD) > InpMaxSpreadPts) { g_status[k] = "spread zyada, skip"; return false; }
   double riskPct; string rw;
   if(!RiskGate(sym, riskPct, rw)) { g_status[k] = "signal skip: " + rw; LogLine(sym + ",SKIP," + why + "," + rw); return false; }
   double riskMoney = riskPct / 100.0 * Balance();
   double lpl = LossPerLot(sym, dir, ep, sl);
   if(lpl <= 0) { SetErr(sym + ": lot hisaab nahi"); return false; }
   double lot = NormLotDown(sym, riskMoney / lpl);
   string sig = StringFormat("%s %s %s SL %s TP %s risk %.2f%%", sym, g_leg[k], dir > 0 ? "BUY" : "SELL",
                             DoubleToString(sl, (int)SymbolInfoInteger(sym, SYMBOL_DIGITS)), tp > 0 ? DoubleToString(tp, (int)SymbolInfoInteger(sym, SYMBOL_DIGITS)) : "-", riskPct);
   if(lot <= 0) { g_status[k] = "lot min se chhota, skip"; LogLine(sym + ",SKIP," + why + ",lot<min"); return false; }
   g_lastSignal = sig + " lot " + DoubleToString(lot, 2) + "  (" + IstHM(NowServer()) + " IST)";
   if(!InpLiveTrading)
     {
      g_status[k] = "SIGNAL (order nahi): " + (dir > 0 ? "BUY" : "SELL");
      LogLine(sym + ",SIGNAL," + why + "," + sig + ",lot " + DoubleToString(lot, 2));
      return true;
     }
   int dg = (int)SymbolInfoInteger(sym, SYMBOL_DIGITS);
   double slN = NormalizeDouble(sl, dg), tpN = tp > 0 ? NormalizeDouble(tp, dg) : 0;
   trade.SetTypeFillingBySymbol(sym);
   bool ok = dir > 0 ? trade.Buy(lot, sym, 0, slN, tpN, LegComment(g_leg[k])) : trade.Sell(lot, sym, 0, slN, tpN, LegComment(g_leg[k]));
   if(!ok || (trade.ResultRetcode() != TRADE_RETCODE_DONE && trade.ResultRetcode() != TRADE_RETCODE_PLACED))
     {
      SetErr(StringFormat("%s order fail: %d %s", sym, trade.ResultRetcode(), trade.ResultRetcodeDescription()));
      return false;
     }
   g_status[k] = (dir > 0 ? "BUY" : "SELL") + StringFormat(" khula, lot %.2f", lot);
   LogLine(sym + ",OPEN," + why + "," + sig + ",lot " + DoubleToString(lot, 2));
   return true;
  }

void ClosePos(const ulong tk, const string reason)
  {
   if(!PositionSelectByTicket(tk)) return;
   string sym = PositionGetString(POSITION_SYMBOL);
   trade.SetTypeFillingBySymbol(sym);
   if(trade.PositionClose(tk, InpSlippagePts)) LogLine(sym + ",CLOSE," + reason);
   else SetErr(StringFormat("%s close fail: %d", sym, trade.ResultRetcode()));
  }

void CloseAll(const string reason)
  {
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong tk = PositionGetTicket(i);
      if(tk == 0 || PositionGetInteger(POSITION_MAGIC) != InpMagic) continue;
      ClosePos(tk, reason);
     }
  }

// time exits: G -> InpG_ExitHour UTC (same din), T -> open + InpT_MaxHours, M -> agla InpM_ExitHour UTC; Friday 20:00 UTC sab
void TimeExits()
  {
   datetime srv = NowServer();
   bool fri = FriClose(srv);
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong tk = PositionGetTicket(i);
      if(tk == 0 || PositionGetInteger(POSITION_MAGIC) != InpMagic) continue;
      if(fri) { ClosePos(tk, "FRIDAY"); continue; }
      string cm = PositionGetString(POSITION_COMMENT);
      datetime ot = (datetime)PositionGetInteger(POSITION_TIME);
      long otU = (long)ToUtc(ot), nowU = (long)ToUtc(srv);
      if(StringFind(cm, "C3G") == 0)
        {
         long ex = otU - otU % 86400 + InpG_ExitHour * 3600;
         if(nowU >= ex) ClosePos(tk, "G_TIME");
        }
      else if(StringFind(cm, "C3T") == 0)
        {
         if(nowU >= otU + InpT_MaxHours * 3600) ClosePos(tk, "T_TIME");
        }
      else if(StringFind(cm, "C3M") == 0)
        {
         long ex = otU - otU % 86400 + InpM_ExitHour * 3600;
         if(ex <= otU) ex += 86400;
         if(nowU >= ex) ClosePos(tk, "M_TIME");
        }
     }
  }

//====================================================================
//  LEG G: XAUUSD Asian range breakout (tick par stop-entry, Lab: fill = max(stop, ask))
//====================================================================
void PrepareGoldDay(const datetime srv)
  {
   long dk = UtcDayKey(srv);
   if(dk == g_gDay) return;
   int w = UtcDow(srv);
   if(w == 0 || w == 6) { g_gDay = dk; g_gValid = false; g_gWhy = "weekend"; return; }
   if(UtcMin(srv) < 7 * 60) { g_gValid = false; g_gWhy = "range ban raha (07:00 UTC tak)"; return; } // abhi range poora nahi
   string sym = g_sym[0];
   // D1 (UTC din) bars: server GMT 0 par broker D1 = UTC din
   MqlRates d[];
   int nd = ClosedRates(sym, PERIOD_D1, 120, d);
   if(nd < 60) { g_gWhy = "D1 history kam"; return; }
   // aaj ke din ka bar closed list me nahi (shift 1 se) -> d[nd-1] = kal
   double tr[]; TrArr(d, tr);
   g_gAtr = SmaAt(tr, 14, nd - 1);
   double cl[]; ArrayResize(cl, nd); for(int i = 0; i < nd; i++) cl[i] = d[i].close;
   double e[]; EmaArr(cl, 50, e);
   g_gTrend = (cl[nd - 1] > e[nd - 1]) ? 1 : (cl[nd - 1] < e[nd - 1]) ? -1 : 0;
   // range: aaj 00:00-06:59 UTC ke M1 bars
   datetime d0 = (datetime)((long)srv - ((long)ToUtc(srv) % 86400));   // aaj 00:00 UTC (server time me)
   MqlRates m[];
   ArraySetAsSeries(m, false);
   int nm = CopyRates(sym, PERIOD_M1, d0, d0 + 7 * 3600 - 60, m);
   if(nm < 60) { g_gDay = dk; g_gValid = false; g_gWhy = "range data kam"; return; }
   double hi = -DBL_MAX, lo = DBL_MAX;
   for(int i = 0; i < nm; i++) { if(m[i].high > hi) hi = m[i].high; if(m[i].low < lo) lo = m[i].low; }
   g_gHi = hi; g_gLo = lo; g_gBuf = InpG_BufAtr * g_gAtr;
   double W = hi - lo;
   g_gDay = dk; g_gDone = false;
   if(!(g_gAtr > 0) || W < InpG_RangeMin * g_gAtr || W > InpG_RangeMax * g_gAtr)
     { g_gValid = false; g_gWhy = StringFormat("range %.2f / ATR %.2f bahar, aaj trade nahi", W, g_gAtr); return; }
   g_gValid = true; g_gWhy = "";
   // restart ke baad: aaj G trade ho chuka?
   if(HistorySelect(d0, srv + 60))
      for(int i = HistoryDealsTotal() - 1; i >= 0; i--)
        {
         ulong dl = HistoryDealGetTicket(i);
         if(dl == 0) continue;
         if(HistoryDealGetInteger(dl, DEAL_MAGIC) == InpMagic && HistoryDealGetString(dl, DEAL_SYMBOL) == sym && HistoryDealGetInteger(dl, DEAL_ENTRY) == DEAL_ENTRY_IN) g_gDone = true;
        }
   if(HasPos(sym)) g_gDone = true;
   if(GVGet("gDoneDay", -1) == (double)dk) g_gDone = true;
  }

void LegG(const datetime srv)
  {
   if(!InpLegG || !g_symOk[0]) { g_status[0] = InpLegG ? "symbol nahi mila" : "band"; return; }
   PrepareGoldDay(srv);
   int um = UtcMin(srv);
   int dg = (int)SymbolInfoInteger(g_sym[0], SYMBOL_DIGITS);
   if(!g_gValid) { g_status[0] = g_gWhy; return; }
   if(g_gDone) { if(!HasPos(g_sym[0])) g_status[0] = "aaj ka trade ho gaya"; return; }
   if(um < 7 * 60) { g_status[0] = "range ban raha"; return; }
   if(um >= 13 * 60) { g_status[0] = "window band (13:00 UTC), aaj breakout nahi"; return; }
   double bs = g_gHi + g_gBuf, ss = g_gLo - g_gBuf;
   string bw;
   if(EntryBlocked(srv, bw)) { g_status[0] = "ruka: " + bw; return; }
   g_status[0] = StringFormat("wait: BUY > %s / SELL < %s%s", DoubleToString(bs, dg), DoubleToString(ss, dg), InpG_Trend ? (g_gTrend > 0 ? " (sirf BUY)" : g_gTrend < 0 ? " (sirf SELL)" : " (trend 0)") : "");
   double ask = SymbolInfoDouble(g_sym[0], SYMBOL_ASK), bid = SymbolInfoDouble(g_sym[0], SYMBOL_BID);
   int tdir = InpG_Trend ? g_gTrend : 0;
   bool up = ask >= bs && tdir >= 0, dn = bid <= ss && tdir <= 0;
   if(!up && !dn) return;
   int dir = up ? 1 : -1;
   double ep = dir > 0 ? MathMax(bs, ask) : MathMin(ss, bid);
   double sl = dir > 0 ? ss : bs;
   double tp = ep + dir * InpG_TpR * MathAbs(ep - sl);
   // jo bhi ho (order / skip), aaj ka G khatam (Lab: din me pehla breakout hi)
   g_gDone = true; GVSet("gDoneDay", (double)g_gDay);
   Enter(0, dir, sl, tp, "G breakout");
  }

//====================================================================
//  LEG T: H1 trend pullback (naye H1 bar par)
//====================================================================
void LegT(const int k, const datetime srv)
  {
   string sym = g_sym[k];
   if(!InpLegT || !g_symOk[k]) { g_status[k] = InpLegT ? "symbol nahi mila" : "band"; return; }
   datetime bt = iTime(sym, PERIOD_H1, 0);
   if(bt == 0 || bt == g_lastH1[k]) return;
   g_lastH1[k] = bt;
   MqlRates b[];
   int n = ClosedRates(sym, PERIOD_H1, 1200, b);
   if(n < 260) { g_status[k] = "H1 history kam"; return; }
   double cl[]; ArrayResize(cl, n); for(int i = 0; i < n; i++) cl[i] = b[i].close;
   double e20[], e50[], e200[], ax[], tr[];
   EmaArr(cl, 20, e20); EmaArr(cl, 50, e50); EmaArr(cl, 200, e200); AdxArr(b, 14, ax); TrArr(b, tr);
   int i = n - 1;
   double atr = SmaAt(tr, 14, i);
   int dg = (int)SymbolInfoInteger(sym, SYMBOL_DIGITS);
   string trendTxt = e50[i] > e200[i] ? "UP" : "DOWN";
   if(HasPos(sym)) { g_status[k] = "trade khula"; return; }
   string bw;
   if(EntryBlocked(srv, bw)) { g_status[k] = trendTxt + StringFormat(" ADX %.0f, ruka: ", ax[i]) + bw; return; }
   int dir = 0;
   if(ax[i] >= InpT_AdxMin)
     {
      if(e50[i] > e200[i] && cl[i] > e20[i] && cl[i - 1] <= e20[i - 1]) dir = 1;
      else if(e50[i] < e200[i] && cl[i] < e20[i] && cl[i - 1] >= e20[i - 1]) dir = -1;
     }
   if(dir == 0) { g_status[k] = trendTxt + StringFormat(" ADX %.0f, signal nahi", ax[i]); return; }
   double ep = dir > 0 ? SymbolInfoDouble(sym, SYMBOL_ASK) : SymbolInfoDouble(sym, SYMBOL_BID);
   double sd = InpT_SlAtr * atr;
   Enter(k, dir, ep - dir * sd, ep + dir * InpT_TpR * sd, "T pullback");
  }

//====================================================================
//  LEG M: Asian mean reversion (naye M15 bar par; bar shuru 23:00-05:45 UTC)
//====================================================================
void LegM(const int k, const datetime srv)
  {
   string sym = g_sym[k];
   if(!InpLegM || !g_symOk[k]) { g_status[k] = InpLegM ? "symbol nahi mila" : "band"; return; }
   datetime bt = iTime(sym, PERIOD_M15, 0);
   if(bt == 0 || bt == g_lastM15[k]) return;
   g_lastM15[k] = bt;
   MqlRates b[];
   int n = ClosedRates(sym, PERIOD_M15, 600, b);
   if(n < 100) { g_status[k] = "M15 history kam"; return; }
   int i = n - 1;
   datetime lastBarU = ToUtc(b[i].time);
   MqlDateTime d; TimeToStruct(lastBarU, d);
   if(!(d.hour == 23 || d.hour < 6)) { g_status[k] = "din ka samay, raat 23:00-06:00 UTC ka intezaar"; return; }
   string night = UtcDateStr(lastBarU + 3600);
   if(night == g_lastNight[k]) { g_status[k] = "aaj raat ka trade ho gaya"; return; }
   if(HasPos(sym)) { g_status[k] = "trade khula"; return; }
   string bw;
   if(EntryBlocked(srv, bw)) { g_status[k] = "ruka: " + bw; return; }
   double cl[]; ArrayResize(cl, n); for(int j = 0; j < n; j++) cl[j] = b[j].close;
   double mid = SmaAt(cl, 20, i), s = 0;
   for(int j = i - 19; j <= i; j++) s += (cl[j] - mid) * (cl[j] - mid);
   double sd = MathSqrt(s / 20.0), upB = mid + InpM_Dev * sd, loB = mid - InpM_Dev * sd;
   double rs[]; RsiArr(cl, 14, rs);
   double tr[]; TrArr(b, tr); double atr = SmaAt(tr, 14, i);
   int dir = 0;
   if(cl[i] < loB && rs[i] < InpM_RsiLo) dir = 1;
   else if(cl[i] > upB && rs[i] > 100 - InpM_RsiLo) dir = -1;
   if(dir == 0) { g_status[k] = StringFormat("raat: RSI %.0f, signal nahi", rs[i]); return; }
   double ep = dir > 0 ? SymbolInfoDouble(sym, SYMBOL_ASK) : SymbolInfoDouble(sym, SYMBOL_BID);
   if(dir * (mid - ep) <= 0) { g_status[k] = "TP (BB mid) paar ho chuka, skip"; return; }
   // Lab jaisa: raat ka pehla signal hi (order lage ya risk gate skip kare), us raat aur nahi
   g_lastNight[k] = night; GVSet("night" + (string)k, (double)(lastBarU + 3600) / 86400);
   Enter(k, dir, ep - dir * InpM_SlAtr * atr, mid, "M reversion");
  }

//====================================================================
//  DAY / WEEK / GUARD
//====================================================================
uint g_lastPeriod = 0;
void PeriodCheck()
  {
   if(g_lastPeriod != 0 && GetTickCount() - g_lastPeriod < 2000 && !MQLInfoInteger(MQL_TESTER)) return;
   g_lastPeriod = GetTickCount();
   datetime srv = NowServer();
   double bal = Balance();
   if(bal > g_peak) { g_peak = bal; GVSet("peak", g_peak); }
   long dk = UtcDayKey(srv), wk = UtcWeekKey(srv);
   if(dk != g_dayKey) { g_dayKey = dk; g_dayStartBal = bal; GVSet("dayKey", (double)dk); GVSet("dayStartBal", bal); }
   if(wk != g_weekKey) { g_weekKey = wk; g_weekStartBal = bal; GVSet("weekKey", (double)wk); GVSet("weekStartBal", bal); }
   datetime d0 = (datetime)((long)srv - ((long)ToUtc(srv) % 86400));
   g_dayReal = RealizedSince(d0);
   long wdays = (dk + 3) % 7;   // Monday = 0
   g_weekReal = RealizedSince((datetime)((long)d0 - wdays * 86400));
   // hard guard
   if(!g_halted && g_peak > 0 && (g_peak - Equity()) / g_peak * 100.0 >= InpHardStopPct)
     {
      g_halted = true; GVSet("halted", 1);
      CloseAll("HARD_GUARD");
      SetErr(StringFormat("HARD GUARD: equity peak se %.2f%% neeche, sab band, EA ruka", (g_peak - Equity()) / g_peak * 100.0));
     }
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
int    g_dpi = 96;
int    P(const double v) { return (int)MathRound(v * g_s * g_k); }
int    FontPt(const double px) { return (int)MathMax(7, MathRound(px * g_s * 0.75)); }
void   Del(const string nm) { ObjectDelete(0, PFX + nm); }
string Dot() { return " " + ShortToString(0x00B7) + " "; }
string Spaced(const string s) { string o = ""; int n = StringLen(s); for(int i = 0; i < n; i++) o += StringSubstr(s, i, 1) + (i < n - 1 ? " " : ""); return o; }
string Money(double v)
  {
   string cur = AccountInfoString(ACCOUNT_CURRENCY);
   string sg = (v < 0) ? "-" : "";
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
string Cut(const string s, const int n) { return StringLen(s) <= n ? s : StringSubstr(s, 0, n - 1) + ".."; }

void Dash()
  {
   if(!InpDashboard) return;
   if(MQLInfoInteger(MQL_TESTER) && !MQLInfoInteger(MQL_VISUAL_MODE)) return;
   int W = (int)ChartGetInteger(0, CHART_WIDTH_IN_PIXELS), H = (int)ChartGetInteger(0, CHART_HEIGHT_IN_PIXELS, 0);
   if(W < 50 || H < 50) return;
   g_dpi = (int)TerminalInfoInteger(TERMINAL_SCREEN_DPI); if(g_dpi <= 0) g_dpi = 96;
   g_k = g_dpi / 96.0;
   double Wl = W / g_k, Hl = H / g_k;
   g_s = MathMax(0.8, MathMin(2.2, MathMin(Wl / 1000.0, Hl / 420.0)));
   double LW = Wl / g_s, LH = Hl / g_s;
   double M = 18, IW = LW - 2 * M;
   bool showInfo = LH >= 362, showTable = LH >= 400;
   Rect("bg", 0, 0, W, H, C_BG, C_BG, 0);
   datetime srv = NowServer();

   // header
   Lbl("brand", Spaced("SAMU CORE3 SHIELD") + "   " + EA_VERSION, P(M), P(10), 11, C_GOLD);
   Lbl("sub", "G gold breakout" + Dot() + "T H1 trend" + Dot() + "M raat reversion" + Dot() + "Magic " + (string)InpMagic + Dot() + "Lab: research/core3", P(M), P(28), 10, C_MUT);
   Lbl("ist", "IST  " + TimeToString(ToIst(srv), TIME_SECONDS), P(M + IW), P(9), 13, C_GOLD2, F_MONO, true);
   Lbl("srv", "SERVER  " + TimeToString(srv, TIME_SECONDS), P(M + IW), P(28), 10, C_MUT, F_MONO, true);

   // big equity
   double eq = Equity(), bal = Balance();
   Lbl("eqT", Spaced(InpLiveTrading ? "EQUITY" : "EQUITY  (SIGNAL ONLY)"), P(M), P(52), 10, C_GOLD);
   Lbl("eq", Money(eq), P(M), P(64), 36, eq >= bal ? C_GOLD : C_BAD, F_SERIF);
   Lbl("eqS", "Balance " + Money(bal) + "     Peak " + Money(g_peak) + "     Khule trades " + (string)CountOpen() + " / " + (string)InpMaxOpen, P(M), P(112), 10, C_MUT);

   // buttons
   int bw = P(112), bh = P(30);
   Btn("btnClose", "CLOSE ALL", P(M + IW) - bw, P(66), bw, bh, C'48,10,10', C_BAD);
   Btn("btnPause", g_paused ? "RESUME" : "PAUSE", P(M + IW) - 2 * bw - P(8), P(66), bw, bh, g_paused ? C_GOLD : C_PANEL, g_paused ? C_BG : C_GOLD);
   Btn("btnReset", "RESET GUARD", P(M + IW) - 3 * bw - P(16), P(66), bw, bh, g_halted ? C_WARN : C_PANEL, g_halted ? C_BG : C_MUT);

   // banner
   string al; color ac = C_TXT, ab = C'18,15,7';
   double ddp = DDPct(), orp = OpenRiskPct(), bud = BudgetPct();
   if(!g_ready) { al = "CONFIG ERROR: " + g_cfgErr; ac = C_BAD; ab = C'34,8,8'; }
   else if(g_halted) { al = StringFormat("HARD GUARD: equity peak se %.1f%% neeche gaya tha. Sab band, EA ruka. Jaanch ke baad RESET GUARD dabao.", InpHardStopPct); ac = C_BAD; ab = C'34,8,8'; }
   else if(g_lastErr != "" && TimeCurrent() - g_lastErrT < 60) { al = g_lastErr; ac = C_BAD; ab = C'34,8,8'; }
   else if(!InpLiveTrading) { al = "SIGNAL ONLY: koi asli order nahi. Live ke liye input 'InpLiveTrading' = true (pehle demo/cent par)"; ac = C_WARN; ab = C'34,24,6'; }
   else if(g_paused) { al = "PAUSED: nayi entry band, khule trades ke SL/TP chal rahe hain"; ac = C_WARN; ab = C'34,24,6'; }
   else if(bud < InpMinRiskPct) { al = StringFormat("RISK BUDGET KHATAM: DD %.2f%% + khula risk %.2f%%. Naya peak banne tak nayi entry nahi", ddp, orp); ac = C_WARN; ab = C'34,24,6'; }
   else if(g_dayStartBal > 0 && -g_dayReal / g_dayStartBal * 100 >= InpDayLossPct) { al = "DIN KA LOSS HADD: aaj nayi entry nahi (00:00 UTC = 05:30 IST se phir)"; ac = C_BAD; ab = C'34,8,8'; }
   else if(g_weekStartBal > 0 && -g_weekReal / g_weekStartBal * 100 >= InpWeekLossPct) { al = "HAFTE KA LOSS HADD: Monday tak nayi entry nahi"; ac = C_BAD; ab = C'34,8,8'; }
   else if(NoNewEntry(srv)) { al = "FRIDAY / WEEKEND: Friday 18:00 UTC ke baad nayi entry nahi, 20:00 UTC sab band"; ac = C_WARN; ab = C'34,24,6'; }
   else if(g_newsBlock) { al = g_newsTxt; ac = C_WARN; ab = C'34,24,6'; }
   else if(g_lastSignal != "") { al = "Aakhri signal: " + g_lastSignal; ac = C_GOLD2; }
   else { al = "READY: teeno leg signal ka intezaar kar rahe hain"; ac = C_GOLD2; }
   Rect("al", P(M), P(136), P(IW), P(30), ab, ac, 1);
   Lbl("alT", Cut(al, 150), P(M + 12), P(143), 11, ac);

   // 4 cards
   double gap = 10, cw = (IW - 3 * gap) / 4.0;
   int dg0 = g_symOk[0] ? (int)SymbolInfoInteger(g_sym[0], SYMBOL_DIGITS) : 2;
   Card("cG", P(M), P(176), P(cw), P(96), "GOLD  G", g_sym[0], C_GOLD2, Cut(g_status[0], 46),
        g_gValid ? "Range " + DoubleToString(g_gLo, dg0) + " - " + DoubleToString(g_gHi, dg0) + Dot() + "ATR " + DoubleToString(g_gAtr, 1) : "Range: " + Cut(g_gWhy, 34));
   Card("cT", P(M + cw + gap), P(176), P(cw), P(96), "TREND  T", g_sym[1] + " / " + g_sym[2], C_GOLD2, Cut(g_sym[1] + ": " + g_status[1], 46), Cut(g_sym[2] + ": " + g_status[2], 46));
   Card("cM", P(M + 2 * (cw + gap)), P(176), P(cw), P(96), "NIGHT  M", g_sym[3] + " / " + g_sym[4], C_GOLD2, Cut(g_sym[3] + ": " + g_status[3], 46), Cut(g_sym[4] + ": " + g_status[4], 46));
   Card("cR", P(M + 3 * (cw + gap)), P(176), P(cw), P(96), "RISK BUDGET", StringFormat("%.2f%%", MathMax(0, bud)), bud >= InpBaseRiskPct ? C_OK : bud >= InpMinRiskPct ? C_WARN : C_BAD,
        StringFormat("DD %.2f%% + khula risk %.2f%%", ddp, orp), StringFormat("Hadd %.1f%% (buffer %.1f%%)", InpDDCapPct, InpBufferPct));

   // bars
   double bg2 = 26, bwl = (IW - 2 * bg2) / 3.0;
   double eqDD = g_peak > 0 ? MathMax(0, (g_peak - eq) / g_peak * 100) : 0;
   double dl = g_dayStartBal > 0 ? MathMax(0, -g_dayReal / g_dayStartBal * 100) : 0;
   double wl = g_weekStartBal > 0 ? MathMax(0, -g_weekReal / g_weekStartBal * 100) : 0;
   Bar("pD", "DRAWDOWN OF LIMIT", StringFormat("%.2f%% / %.1f%%", eqDD, InpDDCapPct), eqDD / InpDDCapPct, eqDD > InpDDCapPct - InpBufferPct ? C_BAD : C_GOLD, P(M), P(284), P(bwl));
   Bar("pY", "TODAY LOSS OF LIMIT", StringFormat("%.2f%% / %.1f%%", dl, InpDayLossPct), dl / InpDayLossPct, C_BAD, P(M + bwl + bg2), P(284), P(bwl));
   Bar("pW", "WEEK LOSS OF LIMIT", StringFormat("%.2f%% / %.1f%%", wl, InpWeekLossPct), wl / InpWeekLossPct, C_WARN, P(M + 2 * (bwl + bg2)), P(284), P(bwl));

   // info
   if(showInfo)
     {
      double todayPL = g_dayReal, todayPct = g_dayStartBal > 0 ? todayPL / g_dayStartBal * 100 : 0;
      Lbl("info", "Aaj band trades " + Money(todayPL) + StringFormat(" (%+.2f%%)", todayPct) + Dot() + "Hafta " + Money(g_weekReal) + Dot() + StringFormat("Risk/trade %.2f%%", InpBaseRiskPct) + Dot() +
          StringFormat("Hard guard %.1f%%", InpHardStopPct) + Dot() + "News " + (g_newsBlock ? "BLOCK" : g_newsTxt), P(M), P(322), 10, C_MUT);
      Lbl("info2", "Legs: G " + (InpLegG ? "on" : "off") + ", T " + (InpLegT ? "on" : "off") + ", M " + (InpLegM ? "on" : "off") + Dot() + "Friday 18:00 UTC nayi entry band, 20:00 UTC sab band" + Dot() +
          (InpLiveTrading ? "LIVE" : "SIGNAL ONLY") + Dot() + "Log: MQL5\\Files\\C3S_log_" + (string)InpMagic + ".csv", P(M), P(340), 10, C_MUT);
     }
   else { Del("info"); Del("info2"); }

   // table
   double cx[7]; cx[0] = M; cx[1] = M + 110; cx[2] = M + 150; cx[3] = M + 210; cx[4] = M + 300; cx[5] = M + 420; cx[6] = M + IW;
   string hd[7] = {"SYMBOL", "LEG", "TYPE", "LOT", "OPEN", "SL / TP", "P/L"};
   int maxRows = showTable ? (int)MathMax(0, MathMin(8, MathFloor((LH - 396) / 19.0))) : 0;
   if(showTable) { for(int c = 0; c < 7; c++) Lbl("th" + (string)c, hd[c], P(cx[c]), P(372), 9, C_GOLD, F_SANS, c == 6); Rect("thl", P(M), P(388), P(IW), 1, C_LINE, C_LINE, 1); }
   else { for(int c = 0; c < 7; c++) Del("th" + (string)c); Del("thl"); }
   int row = 0;
   for(int i = PositionsTotal() - 1; i >= 0 && row < maxRows; i--)
     {
      ulong tk = PositionGetTicket(i);
      if(tk == 0 || PositionGetInteger(POSITION_MAGIC) != InpMagic) continue;
      string sym = PositionGetString(POSITION_SYMBOL), cm = PositionGetString(POSITION_COMMENT);
      int dg = (int)SymbolInfoInteger(sym, SYMBOL_DIGITS);
      bool buy = PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY;
      double pr = PositionGetDouble(POSITION_PROFIT) + PositionGetDouble(POSITION_SWAP);
      double y = 394 + row * 19;
      string r = "r" + (string)row + "_";
      Lbl(r + "0", sym, P(cx[0]), P(y), 10, C_TXT, F_MONO);
      Lbl(r + "1", StringSubstr(cm, 2, 1), P(cx[1]), P(y), 10, C_GOLD2, F_MONO);
      Lbl(r + "2", buy ? "BUY" : "SELL", P(cx[2]), P(y), 10, buy ? C_OK : C_BAD, F_MONO);
      Lbl(r + "3", DoubleToString(PositionGetDouble(POSITION_VOLUME), 2), P(cx[3]), P(y), 10, C_TXT, F_MONO);
      Lbl(r + "4", DoubleToString(PositionGetDouble(POSITION_PRICE_OPEN), dg), P(cx[4]), P(y), 10, C_TXT, F_MONO);
      Lbl(r + "5", DoubleToString(PositionGetDouble(POSITION_SL), dg) + " / " + DoubleToString(PositionGetDouble(POSITION_TP), dg), P(cx[5]), P(y), 10, C_MUT, F_MONO);
      Lbl(r + "6", Money(pr), P(cx[6]), P(y), 10, pr >= 0 ? C_OK : C_BAD, F_MONO, true);
      row++;
     }
   for(int r = row; r < 8; r++) for(int c = 0; c < 7; c++) Del("r" + (string)r + "_" + (string)c);
   if(showTable && row == 0) Lbl("empty", "Koi khuli trade nahi", P(M), P(396), 10, C_MUT); else Del("empty");
   ChartRedraw(0);
  }

//====================================================================
//  EVENTS
//====================================================================
bool CheckInputs(string &err)
  {
   err = "";
   if(InpBaseRiskPct <= 0 || InpBaseRiskPct > 2) err += "Risk/trade 0-2% ke beech; ";
   if(InpDDCapPct <= 0 || InpBufferPct < 0 || InpBufferPct >= InpDDCapPct) err += "DD hadd > buffer >= 0 chahiye; ";
   if(InpHardStopPct <= 0 || InpHardStopPct > InpDDCapPct) err += "Hard guard <= DD hadd chahiye; ";
   if(InpMaxOpen < 1) err += "Max open >= 1; ";
   if(InpG_RangeMin <= 0 || InpG_RangeMax <= InpG_RangeMin || InpG_TpR <= 0) err += "Leg G inputs galat; ";
   if(InpT_SlAtr <= 0 || InpT_TpR <= 0 || InpT_MaxHours < 1) err += "Leg T inputs galat; ";
   if(InpM_Dev <= 0 || InpM_RsiLo <= 0 || InpM_RsiLo >= 50 || InpM_SlAtr <= 0) err += "Leg M inputs galat; ";
   g_sym[0] = InpSymGold; g_sym[1] = InpSymT1; g_sym[2] = InpSymT2; g_sym[3] = InpSymM1; g_sym[4] = InpSymM2;
   int ok = 0;
   for(int i = 0; i < NSYM; i++)
     {
      g_symOk[i] = g_sym[i] != "" && SymbolSelect(g_sym[i], true);
      if(g_symOk[i]) ok++;
      else if(g_sym[i] != "") Print(EA_NAME, ": symbol nahi mila: ", g_sym[i], " (Market Watch me naam check karo)");
     }
   if(ok == 0) err += "Koi symbol nahi mila (Exness: XAUUSDm, EURUSDm...); ";
   return err == "";
  }

int OnInit()
  {
   trade.SetExpertMagicNumber(InpMagic);
   trade.SetDeviationInPoints(InpSlippagePts);
   for(int i = 0; i < NSYM; i++) { g_lastH1[i] = 0; g_lastM15[i] = 0; g_lastNight[i] = ""; g_status[i] = "-"; }
   g_ready = CheckInputs(g_cfgErr);
   if(!g_ready)
     {
      Print(EA_NAME, " input error: ", g_cfgErr);
      Alert(EA_NAME, ": ", g_cfgErr);
      if(MQLInfoInteger(MQL_TESTER)) return INIT_PARAMETERS_INCORRECT;
     }
   g_peak = MathMax(GVGet("peak", 0), Balance());
   GVSet("peak", g_peak);
   g_halted = GVGet("halted", 0) == 1;
   g_paused = GVGet("paused", 0) == 1;
   g_dayKey = (long)GVGet("dayKey", -1); g_dayStartBal = GVGet("dayStartBal", Balance());
   g_weekKey = (long)GVGet("weekKey", -1); g_weekStartBal = GVGet("weekStartBal", Balance());
   for(int i = 3; i < NSYM; i++)
     {
      double nv = GVGet("night" + (string)i, 0);
      if(nv > 0) g_lastNight[i] = UtcDateStr((datetime)(long)MathRound(nv * 86400));
     }
   if(g_ready) { PeriodCheck(); UpdateNews(); }
   if(InpDashboard && !(MQLInfoInteger(MQL_TESTER) && !MQLInfoInteger(MQL_VISUAL_MODE)))
     {
      if(InpHidePriceChart) ChartSetInteger(0, CHART_SHOW, false);
      Dash();
     }
   EventSetTimer(1);
   PrintFormat("%s %s ready [%s]: risk %.2f%%/trade, DD hadd %.1f%% (buffer %.1f%%), hard guard %.1f%%, din %.1f%%, hafta %.1f%%, peak %.2f",
               EA_NAME, EA_VERSION, InpLiveTrading ? "LIVE" : "SIGNAL ONLY", InpBaseRiskPct, InpDDCapPct, InpBufferPct, InpHardStopPct, InpDayLossPct, InpWeekLossPct, g_peak);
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
   datetime srv = NowServer();
   PeriodCheck();
   TimeExits();
   if(g_halted) return;
   LegG(srv);
   LegT(1, srv); LegT(2, srv);
   LegM(3, srv); LegM(4, srv);
  }

void OnTick()
  {
   Engine();
   if(GetTickCount() - g_lastDash > 500) { g_lastDash = GetTickCount(); Dash(); }
  }

void OnTimer()
  {
   // chart ka symbol band ho tab bhi baaki symbols chalte rahen
   if(g_ready) { UpdateNews(); Engine(); }
   if(InpDashboard) Dash();
  }

void OnChartEvent(const int id, const long &lparam, const double &dparam, const string &sparam)
  {
   if(id == CHARTEVENT_CHART_CHANGE) { Dash(); return; }
   if(id != CHARTEVENT_OBJECT_CLICK) return;
   if(sparam == PFX + "btnPause") { g_paused = !g_paused; GVSet("paused", g_paused ? 1 : 0); Print(EA_NAME, g_paused ? ": PAUSED" : ": RESUMED"); }
   else if(sparam == PFX + "btnClose") { CloseAll("MANUAL_CLOSE_ALL"); Print(EA_NAME, ": CLOSE ALL button"); }
   else if(sparam == PFX + "btnReset")
     {
      if(g_halted) { g_halted = false; GVSet("halted", 0); g_peak = Balance(); GVSet("peak", g_peak); Print(EA_NAME, ": RESET GUARD, naya peak ", g_peak); }
     }
   else return;
   ObjectSetInteger(0, sparam, OBJPROP_STATE, false);
   Dash();
  }
//+------------------------------------------------------------------+

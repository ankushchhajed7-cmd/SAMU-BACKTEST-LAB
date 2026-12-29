// EMA DEMO ka ek chakkar: dl/<SYM>.csv (Dukascopy M1) → poore din ki file jamaa → START se hisaab → state.json
// node live/ema-demo/run.mjs --dl dl --data <data branch ka folder> [--now ISO]
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib'; import { createHash } from 'node:crypto'; import { join } from 'node:path';
import { clean, joinBars, runAccount, compare, DAY, HOUR } from './engine.mjs';
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; }, here = new URL('.', import.meta.url);
const dl = arg('dl'), data = arg('data'), now = arg('now') ? Date.parse(arg('now')) : Date.now(), cfgRaw = readFileSync(arg('cfg') || new URL('config.json', here)), cfg = JSON.parse(cfgRaw), start = Date.parse(cfg.start), iso = t => new Date(t).toISOString().slice(0, 10);
const M1_FROM = '2026-12-24'; // seed (30m) yahan tak, iske baad M1

const parse = txt => txt.split('\n').map(s => s.split(',').slice(0, 5).map(Number)).filter(p => p.length === 5 && p.every(Number.isFinite) && p[0] > 1e12 && p[1] > 0);
export function loadSeed(sym) { const R = gunzipSync(readFileSync(new URL(`seed/${sym}_30m.csv.gz`, here))).toString().split('\n').map(s => s.split(',').map(Number)).filter(p => p.length === 5 && p.every(Number.isFinite)).map(([t, ...x]) => [t * 1000, ...x]), f = k => Float64Array.from(R.map(x => x[k])); return { n: R.length, t: f(0), o: f(1), h: f(2), l: f(3), c: f(4) }; }

const syms = {}, prevFile = join(data, 'state.json'), prev = existsSync(prevFile) ? JSON.parse(readFileSync(prevFile)) : null;
for (const sym of Object.keys(cfg.symbols)) {
  const dir = join(data, 'm1', sym); mkdirSync(dir, { recursive: true }); const map = new Map(); let err = null;
  const files = readdirSync(dir).filter(f => f.endsWith('.csv.gz')).sort(), have = new Set(files.map(f => f.slice(0, 10)));
  for (const f of files) for (const r of parse(gunzipSync(readFileSync(join(dir, f))).toString())) map.set(r[0], r);
  const src = join(dl, sym + '.csv'); let fresh = [];
  if (existsSync(src)) fresh = parse(readFileSync(src, 'utf8')).filter(r => r[0] <= now); if (!fresh.length) err = 'is baar naya bhaav nahi aaya';
  const byDay = new Map(); for (const r of fresh) { const d = iso(r[0]); if (d < M1_FROM || have.has(d)) continue; map.set(r[0], r); if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(r); }
  const lastFresh = fresh.length ? fresh.at(-1)[0] : 0;
  for (const [d, rows] of byDay) { const end = Date.parse(d + 'T00:00:00Z') + DAY; // din poora: 2 ghante beet gaye aur (agla bhaav aa chuka ya din ke ant tak bhaav hai)
    if (now >= end + 2 * HOUR && (lastFresh >= end || rows.at(-1)[0] >= end - 3 * HOUR) && rows.length > 5) writeFileSync(join(dir, d + '.csv.gz'), gzipSync(rows.map(r => r.join(',')).join('\n') + '\n', { level: 9 })); }
  const M = clean([...map.values()].sort((a, b) => a[0] - b[0])); syms[sym] = { M, B: joinBars(loadSeed(sym), M), err };
}
const accounts = cfg.accounts.map(a => { const { M, B } = syms[a.sym], S = cfg.symbols[a.sym], r = runAccount(a, S, B, M, start), f = runAccount({ ...a, bal: 1e5 }, S, B, M, start, { noStop: true }); delete r.eq;
  return { ...r, group: a.group, sym: a.sym, tf: a.tf, type: a.type, set: a.set, rule: a.rule, poora: { n: f.n, win: f.win, net: r2(f.net), float: f.float, dd: f.dd, pf: f.pf } }; });
function r2(x) { return Math.round(x * 100) / 100; }
const hash = createHash('sha256').update(cfgRaw).digest('hex').slice(0, 12), badla = [...(prev?.badla || []), ...compare(prev, accounts).map(x => ({ ...x, at: now }))].slice(-20);
const state = { v: 1, naam: cfg.naam, start, updated: now, run: process.env.GITHUB_RUN_ID || null, config: hash, configBadla: prev ? prev.configBadla || (prev.config !== hash && prev.updated >= start) : false, badla,
  symbols: Object.fromEntries(Object.entries(syms).map(([k, x]) => [k, { bid: x.M.n ? x.M.c[x.M.n - 1] : null, till: x.M.n ? x.M.t[x.M.n - 1] : null, err: x.err, spread: cfg.symbols[k].spread, dp: cfg.symbols[k].dp, uv: cfg.symbols[k].uv }])), accounts };
writeFileSync(prevFile, JSON.stringify(state)); console.log(JSON.stringify({ ...state, accounts: accounts.map(({ trades, ...a }) => ({ ...a, trades: trades.length })) }, null, 1));
if (Object.values(syms).every(x => x.err)) { console.error('kisi bhi symbol ka bhaav nahi aaya'); process.exit(2); }

// NSE Market Data Service
// Real prices from Yahoo Finance (refreshed every 60 s).
// Between Yahoo refreshes, GBM micro-fluctuation keeps the ticker alive.
// All exports are identical to the original so nothing else needs changing.

import { fetchStockQuotes, fetchIndexQuotes } from './yahooService.js';

// ── Static metadata ───────────────────────────────────────────────────────────

const STOCK_SECTORS = {
  'RELIANCE':   'Energy',
  'TCS':        'IT',
  'INFY':       'IT',
  'HDFCBANK':   'Banking',
  'ICICIBANK':  'Banking',
  'SBIN':       'Banking',
  'BAJFINANCE': 'Financial Services',
  'WIPRO':      'IT',
  'HCLTECH':    'IT',
  'AXISBANK':   'Banking',
  'LTIM':       'IT',
  'MARUTI':     'Auto',
  'TATAMOTORS': 'Auto',
  'SUNPHARMA':  'Pharma',
  'ASIANPAINT': 'FMCG',
  'TATASTEEL':  'Metals',
  'HINDUNILVR': 'FMCG',
  'KOTAKBANK':  'Banking',
  'ADANIENT':   'Conglomerate',
  'ONGC':       'Energy',
};

// ── Fallback seed data (used when Yahoo Finance is unreachable) ───────────────

const FALLBACK_STOCKS = {
  'RELIANCE':   { price: 2941.50, open: 2910.20, high: 2968.40, low: 2905.10, prev: 2916.20, change: 25.30,  pChange: 0.87,  volume: 8420150  },
  'TCS':        { price: 3812.75, open: 3790.00, high: 3845.20, low: 3782.10, prev: 3798.45, change: 14.30,  pChange: 0.38,  volume: 3210480  },
  'INFY':       { price: 1624.30, open: 1610.50, high: 1638.90, low: 1605.20, prev: 1598.75, change: 25.55,  pChange: 1.60,  volume: 6840320  },
  'HDFCBANK':   { price: 1798.60, open: 1805.20, high: 1820.50, low: 1790.30, prev: 1812.40, change: -13.80, pChange: -0.76, volume: 12450670 },
  'ICICIBANK':  { price: 1285.40, open: 1278.60, high: 1298.70, low: 1272.40, prev: 1270.80, change: 14.60,  pChange: 1.15,  volume: 9820450  },
  'SBIN':       { price: 812.35,  open: 808.20,  high: 820.50,  low: 804.10,  prev: 805.60,  change: 6.75,   pChange: 0.84,  volume: 18420300 },
  'BAJFINANCE': { price: 7248.90, open: 7190.00, high: 7312.50, low: 7175.20, prev: 7182.40, change: 66.50,  pChange: 0.93,  volume: 2180540  },
  'WIPRO':      { price: 298.45,  open: 294.20,  high: 302.80,  low: 292.10,  prev: 291.70,  change: 6.75,   pChange: 2.31,  volume: 11240780 },
  'HCLTECH':    { price: 1842.60, open: 1828.40, high: 1858.90, low: 1820.10, prev: 1815.30, change: 27.30,  pChange: 1.50,  volume: 4120540  },
  'AXISBANK':   { price: 1198.75, open: 1205.40, high: 1218.90, low: 1188.20, prev: 1210.30, change: -11.55, pChange: -0.95, volume: 8420160  },
  'LTIM':       { price: 5920.40, open: 5880.20, high: 5968.50, low: 5862.10, prev: 5842.30, change: 78.10,  pChange: 1.34,  volume: 980420   },
  'MARUTI':     { price: 12840.60,open: 12780.20,high: 12910.50,low: 12750.10,prev: 12690.30,change: 150.30, pChange: 1.18,  volume: 680240   },
  'TATAMOTORS': { price: 1012.45, open: 1020.80, high: 1035.20, low: 1005.40, prev: 1028.60, change: -16.15, pChange: -1.57, volume: 14280650 },
  'SUNPHARMA':  { price: 1782.30, open: 1798.50, high: 1810.20, low: 1770.40, prev: 1795.80, change: -13.50, pChange: -0.75, volume: 3420780  },
  'ASIANPAINT': { price: 2580.40, open: 2612.20, high: 2625.80, low: 2568.10, prev: 2618.90, change: -38.50, pChange: -1.47, volume: 1820460  },
  'TATASTEEL':  { price: 162.45,  open: 158.20,  high: 165.80,  low: 157.40,  prev: 157.90,  change: 4.55,   pChange: 2.88,  volume: 42180950 },
  'HINDUNILVR': { price: 2398.60, open: 2420.40, high: 2435.20, low: 2385.10, prev: 2415.30, change: -16.70, pChange: -0.69, volume: 2480650  },
  'KOTAKBANK':  { price: 1985.40, open: 2010.60, high: 2020.80, low: 1978.20, prev: 2005.70, change: -20.30, pChange: -1.01, volume: 5840320  },
  'ADANIENT':   { price: 2840.60, open: 2780.20, high: 2892.40, low: 2768.10, prev: 2768.40, change: 72.20,  pChange: 2.61,  volume: 8420650  },
  'ONGC':       { price: 268.45,  open: 265.20,  high: 272.80,  low: 263.10,  prev: 264.80,  change: 3.65,   pChange: 1.38,  volume: 22480750 },
};

const FALLBACK_INDICES = {
  'NIFTY 50':          { value: 24850.50, prev: 24725.20, change: 125.30,  pChange: 0.51  },
  'NIFTY BANK':        { value: 53420.80, prev: 53631.25, change: -210.45, pChange: -0.39 },
  'NIFTY FIN SERVICE': { value: 23180.60, prev: 23091.40, change: 89.20,   pChange: 0.39  },
  'SENSEX':            { value: 81620.35, prev: 81207.65, change: 412.70,  pChange: 0.51  },
  'INDIA VIX':         { value: 14.82,    prev: 15.46,    change: -0.64,   pChange: -4.14 },
  'NIFTY IT':          { value: 40250.10, prev: 39669.90, change: 580.20,  pChange: 1.46  },
  'NIFTY PHARMA':      { value: 22410.50, prev: 22530.80, change: -120.30, pChange: -0.53 },
  'NIFTY AUTO':        { value: 24180.90, prev: 23870.30, change: 310.60,  pChange: 1.30  },
  'NIFTY FMCG':        { value: 56320.40, prev: 56405.60, change: -85.20,  pChange: -0.15 },
  'NIFTY METAL':       { value: 9180.70,  prev: 8940.20,  change: 240.50,  pChange: 2.69  },
  'NIFTY ENERGY':      { value: 42150.30, prev: 42330.70, change: -180.40, pChange: -0.43 },
  'NIFTY REALTY':      { value: 1050.20,  prev: 1021.60,  change: 28.60,   pChange: 2.80  },
};

// ── Live state (mutated by GBM ticks and Yahoo refreshes) ────────────────────

let liveStocks  = JSON.parse(JSON.stringify(FALLBACK_STOCKS));
let liveIndices = JSON.parse(JSON.stringify(FALLBACK_INDICES));

// Attach sector to each stock
for (const sym of Object.keys(liveStocks)) {
  liveStocks[sym].sector = STOCK_SECTORS[sym] || 'Other';
}

// ── Yahoo Finance sync ────────────────────────────────────────────────────────

/**
 * Load real prices from Yahoo Finance into liveStocks / liveIndices.
 * Called once on startup and every 60 seconds thereafter.
 */
export async function initializeFromYahoo() {
  console.log('[Yahoo] Fetching real market data...');
  try {
    const [stocks, indices] = await Promise.all([
      fetchStockQuotes(),
      fetchIndexQuotes(),
    ]);

    let stockCount = 0;
    for (const [sym, data] of Object.entries(stocks)) {
      liveStocks[sym] = { ...data, sector: STOCK_SECTORS[sym] || 'Other' };
      stockCount++;
    }

    let indexCount = 0;
    for (const [name, data] of Object.entries(indices)) {
      if (liveIndices[name]) {
        Object.assign(liveIndices[name], data);
        indexCount++;
      }
    }

    if (stockCount > 0) {
      console.log(`\x1b[32m[Yahoo] ✓ Real-time data active — ${stockCount} stocks, ${indexCount} indices\x1b[0m`);
    } else {
      console.log('\x1b[33m[Yahoo] ⚠ Yahoo unavailable — using fallback seed data\x1b[0m');
    }
  } catch (err) {
    console.warn('[Yahoo] Init failed, using fallback:', err.message);
  }
}

/**
 * Merge fresh Yahoo prices back into live state.
 * Called every 60 seconds by the WebSocket server scheduler.
 * Preserves intraday high/low accumulated since last refresh.
 */
export async function refreshFromYahoo() {
  try {
    const [stocks, indices] = await Promise.all([
      fetchStockQuotes(),
      fetchIndexQuotes(),
    ]);

    for (const [sym, real] of Object.entries(stocks)) {
      if (!liveStocks[sym]) continue;
      const prev = liveStocks[sym];
      liveStocks[sym] = {
        ...real,
        sector: STOCK_SECTORS[sym] || 'Other',
        // Preserve widest intraday high/low seen since session open
        high: Math.max(prev.high, real.high),
        low:  Math.min(prev.low,  real.low),
      };
    }

    for (const [name, real] of Object.entries(indices)) {
      if (liveIndices[name]) Object.assign(liveIndices[name], real);
    }
  } catch (err) {
    console.warn('[Yahoo] Refresh failed:', err.message);
  }
}

// ── GBM tick fluctuation (runs every 1.5 s between Yahoo refreshes) ──────────

export function applyTickFluctuation() {
  const drift      = 0.00002;
  const volatility = 0.0018;

  for (const [, data] of Object.entries(liveStocks)) {
    const z         = (Math.random() - 0.5) * 2;
    const newPrice  = +(data.price * (1 + drift + volatility * z)).toFixed(2);
    const prev      = data.prev || data.price;
    data.price   = newPrice;
    data.change  = +(newPrice - prev).toFixed(2);
    data.pChange = +(data.change / prev * 100).toFixed(2);
    data.high    = Math.max(data.high, newPrice);
    data.low     = Math.min(data.low,  newPrice);
    data.volume += Math.floor(Math.random() * 5000);
  }

  for (const [name, data] of Object.entries(liveIndices)) {
    const vol      = name === 'INDIA VIX' ? 0.005 : 0.0008;
    const z        = (Math.random() - 0.5) * 2;
    const newValue = +(data.value * (1 + vol * z)).toFixed(2);
    const prev     = data.prev || data.value;
    data.change  = +(newValue - prev).toFixed(2);
    data.pChange = +(data.change / prev * 100).toFixed(2);
    data.value   = newValue;
  }
}

// ── Accessors (unchanged API) ─────────────────────────────────────────────────

export function getLiveStocks()         { return liveStocks; }
export function getLiveIndices()        { return liveIndices; }
export function getStockData(symbol)    { return liveStocks[symbol.toUpperCase()] || null; }

export function getTopGainers(n = 5) {
  return Object.entries(liveStocks)
    .sort(([, a], [, b]) => b.pChange - a.pChange)
    .slice(0, n)
    .map(([symbol, data]) => ({ symbol, ...data }));
}

export function getTopLosers(n = 5) {
  return Object.entries(liveStocks)
    .sort(([, a], [, b]) => a.pChange - b.pChange)
    .slice(0, n)
    .map(([symbol, data]) => ({ symbol, ...data }));
}

export function getMostActive(n = 5) {
  return Object.entries(liveStocks)
    .sort(([, a], [, b]) => b.volume - a.volume)
    .slice(0, n)
    .map(([symbol, data]) => ({ symbol, ...data }));
}

export function getSectorPerformance() {
  const sectors = {};
  for (const [sym, data] of Object.entries(liveStocks)) {
    if (!sectors[data.sector]) sectors[data.sector] = { changes: [], stocks: [] };
    sectors[data.sector].changes.push(data.pChange);
    sectors[data.sector].stocks.push(sym);
  }
  return Object.entries(sectors).map(([sector, d]) => ({
    sector,
    pChange: +(d.changes.reduce((a, b) => a + b, 0) / d.changes.length).toFixed(2),
    stocks: d.stocks,
    count: d.stocks.length,
  })).sort((a, b) => b.pChange - a.pChange);
}

export function getMarketBreadth() {
  const stocks    = Object.values(liveStocks);
  const advancing = stocks.filter(s => s.pChange > 0).length;
  const declining = stocks.filter(s => s.pChange < 0).length;
  return { advancing, declining, unchanged: stocks.length - advancing - declining, total: stocks.length };
}

// ── Simulated candle fallback (anchored to current live price) ───────────────

export function generateCandlesticks(symbol, bars = 120) {
  const live     = liveStocks[symbol.toUpperCase()];
  let   price    = live ? (live.prev || live.price) * 0.985 : 990;
  const now      = Date.now();
  const interval = 5 * 60 * 1000;
  const candles  = [];

  for (let i = bars; i >= 0; i--) {
    const time  = Math.floor((now - i * interval) / 1000);
    const open  = price;
    const close = +(price * (1 + (Math.random() - 0.48) * 0.006)).toFixed(2);
    const high  = +(Math.max(open, close) * (1 + Math.random() * 0.003)).toFixed(2);
    const low   = +(Math.min(open, close) * (1 - Math.random() * 0.003)).toFixed(2);
    candles.push({ time, open: +open.toFixed(2), high, low, close, volume: Math.floor(50000 + Math.random() * 200000) });
    price = close;
  }
  return candles;
}

// ── Legacy NSE fetch (kept for compatibility, rarely succeeds) ────────────────

import axios from 'axios';

const NSE_BASE    = 'https://www.nseindia.com/api';
let   nseSession  = { cookies: '', lastFetched: 0 };
const NSE_HEADERS = {
  'User-Agent':      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept':          'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  'Referer':         'https://www.nseindia.com/',
};

async function ensureNSESession() {
  const now = Date.now();
  if (nseSession.cookies && (now - nseSession.lastFetched) < 5 * 60 * 1000) return true;
  try {
    const res = await axios.get('https://www.nseindia.com', { headers: NSE_HEADERS, timeout: 8000 });
    const setCookies = res.headers['set-cookie'];
    if (setCookies) {
      nseSession.cookies    = setCookies.map(c => c.split(';')[0]).join('; ');
      nseSession.lastFetched = now;
      return true;
    }
  } catch {}
  return false;
}

export async function fetchIndices() {
  await ensureNSESession();
  try {
    const res = await axios.get(`${NSE_BASE}/allIndices`, {
      headers: { ...NSE_HEADERS, Cookie: nseSession.cookies }, timeout: 8000,
    });
    if (res.data?.data) {
      for (const item of res.data.data) {
        if (liveIndices[item.indexSymbol]) {
          Object.assign(liveIndices[item.indexSymbol], {
            value: item.last, change: item.change, pChange: item.percentChange,
          });
        }
      }
    }
  } catch {}
  return liveIndices;
}

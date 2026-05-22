// NSE Market Data Service
// Fetches real data from NSE India public endpoints with fallback to simulated data

import axios from 'axios';

const NSE_BASE = 'https://www.nseindia.com/api';

// Session cookies for NSE (required for API access)
let nseSession = {
  cookies: '',
  lastFetched: 0
};

const NSE_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
  'Referer': 'https://www.nseindia.com/',
  'Connection': 'keep-alive',
};

async function ensureNSESession() {
  const now = Date.now();
  if (nseSession.cookies && (now - nseSession.lastFetched) < 5 * 60 * 1000) {
    return true;
  }
  try {
    const res = await axios.get('https://www.nseindia.com', {
      headers: NSE_HEADERS,
      timeout: 8000
    });
    const setCookies = res.headers['set-cookie'];
    if (setCookies) {
      nseSession.cookies = setCookies.map(c => c.split(';')[0]).join('; ');
      nseSession.lastFetched = now;
      return true;
    }
  } catch (err) {
    console.log('[NSE] Session refresh failed, using fallback data');
  }
  return false;
}

async function nseGet(endpoint) {
  await ensureNSESession();
  try {
    const res = await axios.get(`${NSE_BASE}${endpoint}`, {
      headers: {
        ...NSE_HEADERS,
        Cookie: nseSession.cookies
      },
      timeout: 8000
    });
    return res.data;
  } catch (err) {
    return null;
  }
}

// ── Simulated fallback data ────────────────────────────────────────────────

const INDICES_SEED = {
  'NIFTY 50': { value: 24850.50, change: 125.30, pChange: 0.51 },
  'NIFTY BANK': { value: 53420.80, change: -210.45, pChange: -0.39 },
  'NIFTY FIN SERVICE': { value: 23180.60, change: 89.20, pChange: 0.39 },
  'SENSEX': { value: 81620.35, change: 412.70, pChange: 0.51 },
  'INDIA VIX': { value: 14.82, change: -0.64, pChange: -4.14 },
  'NIFTY IT': { value: 40250.10, change: 580.20, pChange: 1.46 },
  'NIFTY PHARMA': { value: 22410.50, change: -120.30, pChange: -0.53 },
  'NIFTY AUTO': { value: 24180.90, change: 310.60, pChange: 1.30 },
  'NIFTY FMCG': { value: 56320.40, change: -85.20, pChange: -0.15 },
  'NIFTY METAL': { value: 9180.70, change: 240.50, pChange: 2.69 },
  'NIFTY ENERGY': { value: 42150.30, change: -180.40, pChange: -0.43 },
  'NIFTY REALTY': { value: 1050.20, change: 28.60, pChange: 2.80 },
};

const STOCKS_SEED = {
  'RELIANCE': { price: 2941.50, open: 2910.20, high: 2968.40, low: 2905.10, prev: 2916.20, change: 25.30, pChange: 0.87, volume: 8420150, sector: 'Energy' },
  'TCS': { price: 3812.75, open: 3790.00, high: 3845.20, low: 3782.10, prev: 3798.45, change: 14.30, pChange: 0.38, volume: 3210480, sector: 'IT' },
  'INFY': { price: 1624.30, open: 1610.50, high: 1638.90, low: 1605.20, prev: 1598.75, change: 25.55, pChange: 1.60, volume: 6840320, sector: 'IT' },
  'HDFCBANK': { price: 1798.60, open: 1805.20, high: 1820.50, low: 1790.30, prev: 1812.40, change: -13.80, pChange: -0.76, volume: 12450670, sector: 'Banking' },
  'ICICIBANK': { price: 1285.40, open: 1278.60, high: 1298.70, low: 1272.40, prev: 1270.80, change: 14.60, pChange: 1.15, volume: 9820450, sector: 'Banking' },
  'SBIN': { price: 812.35, open: 808.20, high: 820.50, low: 804.10, prev: 805.60, change: 6.75, pChange: 0.84, volume: 18420300, sector: 'Banking' },
  'BAJFINANCE': { price: 7248.90, open: 7190.00, high: 7312.50, low: 7175.20, prev: 7182.40, change: 66.50, pChange: 0.93, volume: 2180540, sector: 'Financial Services' },
  'WIPRO': { price: 298.45, open: 294.20, high: 302.80, low: 292.10, prev: 291.70, change: 6.75, pChange: 2.31, volume: 11240780, sector: 'IT' },
  'HCLTECH': { price: 1842.60, open: 1828.40, high: 1858.90, low: 1820.10, prev: 1815.30, change: 27.30, pChange: 1.50, volume: 4120540, sector: 'IT' },
  'AXISBANK': { price: 1198.75, open: 1205.40, high: 1218.90, low: 1188.20, prev: 1210.30, change: -11.55, pChange: -0.95, volume: 8420160, sector: 'Banking' },
  'LTIM': { price: 5920.40, open: 5880.20, high: 5968.50, low: 5862.10, prev: 5842.30, change: 78.10, pChange: 1.34, volume: 980420, sector: 'IT' },
  'MARUTI': { price: 12840.60, open: 12780.20, high: 12910.50, low: 12750.10, prev: 12690.30, change: 150.30, pChange: 1.18, volume: 680240, sector: 'Auto' },
  'TATAMOTORS': { price: 1012.45, open: 1020.80, high: 1035.20, low: 1005.40, prev: 1028.60, change: -16.15, pChange: -1.57, volume: 14280650, sector: 'Auto' },
  'SUNPHARMA': { price: 1782.30, open: 1798.50, high: 1810.20, low: 1770.40, prev: 1795.80, change: -13.50, pChange: -0.75, volume: 3420780, sector: 'Pharma' },
  'ASIANPAINT': { price: 2580.40, open: 2612.20, high: 2625.80, low: 2568.10, prev: 2618.90, change: -38.50, pChange: -1.47, volume: 1820460, sector: 'FMCG' },
  'TATASTEEL': { price: 162.45, open: 158.20, high: 165.80, low: 157.40, prev: 157.90, change: 4.55, pChange: 2.88, volume: 42180950, sector: 'Metals' },
  'HINDUNILVR': { price: 2398.60, open: 2420.40, high: 2435.20, low: 2385.10, prev: 2415.30, change: -16.70, pChange: -0.69, volume: 2480650, sector: 'FMCG' },
  'KOTAKBANK': { price: 1985.40, open: 2010.60, high: 2020.80, low: 1978.20, prev: 2005.70, change: -20.30, pChange: -1.01, volume: 5840320, sector: 'Banking' },
  'ADANIENT': { price: 2840.60, open: 2780.20, high: 2892.40, low: 2768.10, prev: 2768.40, change: 72.20, pChange: 2.61, volume: 8420650, sector: 'Conglomerate' },
  'ONGC': { price: 268.45, open: 265.20, high: 272.80, low: 263.10, prev: 264.80, change: 3.65, pChange: 1.38, volume: 22480750, sector: 'Energy' },
};

// Live market state with small random fluctuation each call
let liveStocks = JSON.parse(JSON.stringify(STOCKS_SEED));
let liveIndices = JSON.parse(JSON.stringify(INDICES_SEED));

export function applyTickFluctuation() {
  // Apply GBM-like micro fluctuations
  for (const [sym, data] of Object.entries(liveStocks)) {
    const drift = 0.00002;
    const volatility = 0.0018;
    const z = (Math.random() - 0.5) * 2;
    const pctChange = drift + volatility * z;
    const newPrice = +(data.price * (1 + pctChange)).toFixed(2);
    data.prev = data.price;
    data.price = newPrice;
    data.change = +(newPrice - STOCKS_SEED[sym].prev).toFixed(2);
    data.pChange = +((data.change / STOCKS_SEED[sym].prev) * 100).toFixed(2);
    data.high = Math.max(data.high, newPrice);
    data.low = Math.min(data.low, newPrice);
    data.volume += Math.floor(Math.random() * 5000);
  }
  for (const [idx, data] of Object.entries(liveIndices)) {
    const z = (Math.random() - 0.5) * 2;
    const vol = idx === 'INDIA VIX' ? 0.005 : 0.0008;
    const newValue = +(data.value * (1 + vol * z)).toFixed(2);
    data.change = +(newValue - INDICES_SEED[idx].value).toFixed(2);
    data.pChange = +((data.change / INDICES_SEED[idx].value) * 100).toFixed(2);
    data.value = newValue;
  }
}

export function getLiveStocks() { return liveStocks; }
export function getLiveIndices() { return liveIndices; }
export function getStockData(symbol) { return liveStocks[symbol.toUpperCase()] || null; }

export async function fetchIndices() {
  const data = await nseGet('/allIndices');
  if (data && data.data) {
    const result = {};
    for (const item of data.data) {
      if (INDICES_SEED[item.indexSymbol] !== undefined) {
        result[item.indexSymbol] = {
          value: item.last,
          change: item.change,
          pChange: item.percentChange,
        };
      }
    }
    if (Object.keys(result).length > 3) {
      Object.assign(liveIndices, result);
      return result;
    }
  }
  return liveIndices;
}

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
  const stocks = Object.values(liveStocks);
  const advancing = stocks.filter(s => s.pChange > 0).length;
  const declining = stocks.filter(s => s.pChange < 0).length;
  const unchanged = stocks.length - advancing - declining;
  return { advancing, declining, unchanged, total: stocks.length };
}

export function generateCandlesticks(symbol, bars = 120) {
  const seed = STOCKS_SEED[symbol] || { price: 1000, prev: 990 };
  let price = seed.prev * 0.985;
  const candles = [];
  const now = Date.now();
  const interval = 5 * 60 * 1000; // 5-min candles

  for (let i = bars; i >= 0; i--) {
    const time = Math.floor((now - i * interval) / 1000);
    const open = price;
    const close = +(price * (1 + (Math.random() - 0.48) * 0.006)).toFixed(2);
    const high = +(Math.max(open, close) * (1 + Math.random() * 0.003)).toFixed(2);
    const low = +(Math.min(open, close) * (1 - Math.random() * 0.003)).toFixed(2);
    const volume = Math.floor(50000 + Math.random() * 200000);
    candles.push({ time, open: +open.toFixed(2), high, low, close, volume });
    price = close;
  }
  return candles;
}

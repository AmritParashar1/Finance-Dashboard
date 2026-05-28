// Yahoo Finance Service
// Fetches real NSE market data (15-min delayed) for stocks and indices.
// All other services import from here; nothing else talks to Yahoo directly.

import YahooFinance from 'yahoo-finance2';

// yahoo-finance2 v3: default export is a class — must instantiate
const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

// ── Symbol mappings ───────────────────────────────────────────────────────────

const NSE_TO_YAHOO = {
  'RELIANCE':   'RELIANCE.NS',
  'TCS':        'TCS.NS',
  'INFY':       'INFY.NS',
  'HDFCBANK':   'HDFCBANK.NS',
  'ICICIBANK':  'ICICIBANK.NS',
  'SBIN':       'SBIN.NS',
  'BAJFINANCE': 'BAJFINANCE.NS',
  'WIPRO':      'WIPRO.NS',
  'HCLTECH':    'HCLTECH.NS',
  'AXISBANK':   'AXISBANK.NS',
  'LTIM':       'LTIM.NS',
  'MARUTI':     'MARUTI.NS',
  'TATAMOTORS': 'TATAMOTORS.NS',
  'SUNPHARMA':  'SUNPHARMA.NS',
  'ASIANPAINT': 'ASIANPAINT.NS',
  'TATASTEEL':  'TATASTEEL.NS',
  'HINDUNILVR': 'HINDUNILVR.NS',
  'KOTAKBANK':  'KOTAKBANK.NS',
  'ADANIENT':   'ADANIENT.NS',
  'ONGC':       'ONGC.NS',
};

const INDEX_TO_YAHOO = {
  'NIFTY 50':          '^NSEI',
  'NIFTY BANK':        '^NSEBANK',
  'SENSEX':            '^BSESN',
  'INDIA VIX':         '^INDIAVIX',
  'NIFTY IT':          '^CNXIT',
  'NIFTY PHARMA':      '^CNXPHARMA',
  'NIFTY AUTO':        '^CNXAUTO',
  'NIFTY FMCG':        '^CNXFMCG',
  'NIFTY METAL':       '^CNXMETAL',
  'NIFTY ENERGY':      '^CNXENERGY',
  'NIFTY REALTY':      '^CNXREALTY',
  'NIFTY FIN SERVICE': '^CNXFINANCE',
};

// Reverse lookups
const YAHOO_TO_NSE   = Object.fromEntries(Object.entries(NSE_TO_YAHOO).map(([k, v]) => [v, k]));
const YAHOO_TO_INDEX = Object.fromEntries(Object.entries(INDEX_TO_YAHOO).map(([k, v]) => [v, k]));

// ── Candle cache ──────────────────────────────────────────────────────────────

const candleCache = new Map(); // nseSymbol → { data: [], timestamp }
const CANDLE_TTL  = 5 * 60 * 1000; // 5 minutes

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Parse a Yahoo quote into our standard stock shape. */
function parseStockQuote(q) {
  const price = q.regularMarketPrice;
  const prev  = q.regularMarketPreviousClose || price;
  return {
    price:   +price.toFixed(2),
    open:    +((q.regularMarketOpen  || price)).toFixed(2),
    high:    +((q.regularMarketDayHigh  || price)).toFixed(2),
    low:     +((q.regularMarketDayLow   || price)).toFixed(2),
    prev:    +prev.toFixed(2),
    change:  +((price - prev)).toFixed(2),
    pChange: prev > 0 ? +((price - prev) / prev * 100).toFixed(2) : 0,
    volume:  Math.floor(q.regularMarketVolume || 0),
  };
}

/** Parse a Yahoo quote into our standard index shape. */
function parseIndexQuote(q) {
  const value = q.regularMarketPrice;
  const prev  = q.regularMarketPreviousClose || value;
  return {
    value:   +value.toFixed(2),
    prev:    +prev.toFixed(2),
    change:  +((value - prev)).toFixed(2),
    pChange: prev > 0 ? +((value - prev) / prev * 100).toFixed(2) : 0,
  };
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Fetch live quotes for all 20 NSE stocks.
 * Returns { [nseSymbol]: stockData } — empty object on failure.
 */
export async function fetchStockQuotes() {
  const tickers = Object.values(NSE_TO_YAHOO);
  try {
    const raw     = await yahooFinance.quote(tickers, {}, { validateResult: false });
    const results = Array.isArray(raw) ? raw : [raw];

    const out = {};
    for (const q of results) {
      if (!q?.regularMarketPrice) continue;
      const nse = YAHOO_TO_NSE[q.symbol];
      if (nse) out[nse] = parseStockQuote(q);
    }
    return out;
  } catch (err) {
    console.warn('[Yahoo] Stock quotes failed:', err.message);
    return {};
  }
}

/**
 * Fetch live quotes for all major NSE indices.
 * Returns { [indexName]: indexData } — empty object on failure.
 */
export async function fetchIndexQuotes() {
  const tickers = Object.values(INDEX_TO_YAHOO);
  try {
    const raw     = await yahooFinance.quote(tickers, {}, { validateResult: false });
    const results = Array.isArray(raw) ? raw : [raw];

    const out = {};
    for (const q of results) {
      if (!q?.regularMarketPrice) continue;
      const name = YAHOO_TO_INDEX[q.symbol];
      if (name) out[name] = parseIndexQuote(q);
    }
    return out;
  } catch (err) {
    console.warn('[Yahoo] Index quotes failed:', err.message);
    return {};
  }
}

/**
 * Fetch up to `bars` bars of 5-minute intraday candles for an NSE stock.
 * Results are cached for 5 minutes per symbol.
 * Returns array of { time, open, high, low, close, volume } or null on failure.
 */
export async function fetchRealCandles(nseSymbol, bars = 120) {
  const now    = Date.now();
  const cached = candleCache.get(nseSymbol);
  if (cached && (now - cached.timestamp) < CANDLE_TTL) {
    return cached.data.slice(-bars);
  }

  const ticker = NSE_TO_YAHOO[nseSymbol];
  if (!ticker) return null;

  try {
    const period1 = new Date(now - 7 * 24 * 60 * 60 * 1000); // last 7 days
    const result  = await yahooFinance.chart(ticker, {
      period1,
      interval: '5m',
    }, { validateResult: false });

    if (!result?.quotes?.length) return null;

    const candles = result.quotes
      .filter(q => q.open != null && q.close != null && q.high != null && q.low != null)
      .map(q => ({
        time:   Math.floor(new Date(q.date).getTime() / 1000),
        open:   +q.open.toFixed(2),
        high:   +q.high.toFixed(2),
        low:    +q.low.toFixed(2),
        close:  +q.close.toFixed(2),
        volume: Math.floor(q.volume || 0),
      }))
      .sort((a, b) => a.time - b.time);

    if (candles.length < 10) return null;

    candleCache.set(nseSymbol, { data: candles, timestamp: now });
    console.log(`[Yahoo] ✓ Candles: ${nseSymbol} — ${candles.length} bars`);
    return candles.slice(-bars);
  } catch (err) {
    console.warn(`[Yahoo] Candles failed for ${nseSymbol}:`, err.message);
    return null;
  }
}

export { NSE_TO_YAHOO, INDEX_TO_YAHOO };

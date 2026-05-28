// Forecast Service — Node.js proxy for the Python GARCH microservice
// Handles:
//   • axios calls to http://localhost:8000/forecast/garch
//   • 60-second per-symbol in-memory cache (GARCH fit is ~200ms)
//   • Timestamp injection (maps forecast arrays to { time, value } objects)
//   • Graceful degradation — returns null when Python service is offline

import axios from 'axios';
import { generateCandlesticks } from './nseService.js';
import { fetchRealCandles } from './yahooService.js';

const PYTHON_URL  = process.env.FORECAST_URL || 'http://localhost:8000';
const CACHE_TTL   = 60 * 1000;   // 60 seconds per symbol
const BARS_TO_FIT = 120;         // candles fed into GARCH
const BAR_SECONDS = 5 * 60;      // 5-minute candles

// Cache: symbol → { data: Object, timestamp: number }
const forecastCache = new Map();

/**
 * Fetch (or serve from cache) a GARCH forecast for `symbol`.
 *
 * @param {string} symbol   - Uppercase stock symbol (e.g. 'TCS')
 * @param {number} steps    - Bars to forecast ahead (default 20)
 * @returns {Object|null}   - Forecast payload with time-stamped band arrays,
 *                            or null when the Python service is unreachable.
 */
export async function getForecast(symbol, steps = 20) {
  const now    = Date.now();
  const cached = forecastCache.get(symbol);

  if (cached && (now - cached.timestamp) < CACHE_TTL) {
    return cached.data;
  }

  try {
    // ── Pull close prices: prefer real Yahoo Finance candles ────────────────
    const realCandles = await fetchRealCandles(symbol, BARS_TO_FIT);
    const candles     = (realCandles && realCandles.length >= 30)
      ? realCandles
      : generateCandlesticks(symbol, BARS_TO_FIT);
    const closes = candles.map(c => c.close);

    // ── Call Python GARCH service ────────────────────────────────────────────
    const res = await axios.post(
      `${PYTHON_URL}/forecast/garch`,
      { closes, steps },
      { timeout: 15_000, headers: { 'Content-Type': 'application/json' } }
    );

    const garch = res.data;

    // ── Inject timestamps ────────────────────────────────────────────────────
    const lastTime   = candles[candles.length - 1].time;  // unix seconds
    const lastPrice  = closes[closes.length - 1];

    // Helper: prepend anchor point (last known price, t=0) so bands visually
    // connect to the candlestick chart without a gap.
    const toTimeSeries = (values) => [
      { time: lastTime, value: +lastPrice.toFixed(2) },
      ...values.map((v, i) => ({
        time:  lastTime + (i + 1) * BAR_SECONDS,
        value: +v.toFixed(2),
      })),
    ];

    const result = {
      ...garch,
      upper_2sigma: toTimeSeries(garch.upper_2sigma),
      upper_1sigma: toTimeSeries(garch.upper_1sigma),
      lower_1sigma: toTimeSeries(garch.lower_1sigma),
      lower_2sigma: toTimeSeries(garch.lower_2sigma),
      // Convenience: first/last forecast timestamps for the UI
      forecastStart: lastTime,
      forecastEnd:   lastTime + steps * BAR_SECONDS,
    };

    forecastCache.set(symbol, { data: result, timestamp: now });
    return result;

  } catch (err) {
    console.warn(`[Forecast] Python service unavailable (${err.message})`);
    return null;
  }
}

/** Evict a symbol's cache entry (e.g. after stock selection changes). */
export function clearForecastCache(symbol) {
  if (symbol) forecastCache.delete(symbol);
  else        forecastCache.clear();
}

/** Ping the Python service — used for health checks. */
export async function isForecastServiceOnline() {
  try {
    await axios.get(`${PYTHON_URL}/health`, { timeout: 2_000 });
    return true;
  } catch {
    return false;
  }
}

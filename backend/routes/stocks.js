import { Router } from 'express';
import { getStockData, getLiveStocks, generateCandlesticks } from '../services/nseService.js';
import { getForecast } from '../services/forecastService.js';
import { fetchRealCandles } from '../services/yahooService.js';

export const stocksRouter = Router();

stocksRouter.get('/list', (req, res) => {
  const stocks = getLiveStocks();
  const list = Object.entries(stocks).map(([symbol, data]) => ({
    symbol,
    price: data.price,
    change: data.change,
    pChange: data.pChange,
    sector: data.sector,
    volume: data.volume,
  }));
  res.json({ success: true, data: list, timestamp: new Date().toISOString() });
});

stocksRouter.get('/search', (req, res) => {
  const q = (req.query.q || '').toUpperCase();
  if (!q) return res.json({ success: true, data: [] });
  const stocks = getLiveStocks();
  const results = Object.entries(stocks)
    .filter(([sym]) => sym.includes(q))
    .map(([symbol, data]) => ({ symbol, ...data }));
  res.json({ success: true, data: results, timestamp: new Date().toISOString() });
});

stocksRouter.get('/:symbol', (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  const data = getStockData(symbol);
  if (!data) return res.status(404).json({ success: false, error: 'Stock not found' });
  res.json({ success: true, data: { symbol, ...data }, timestamp: new Date().toISOString() });
});

// Try real Yahoo Finance 5-min candles first; fall back to GBM simulation
stocksRouter.get('/:symbol/candles', async (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  const bars   = parseInt(req.query.bars) || 120;

  const realCandles = await fetchRealCandles(symbol, bars);
  if (realCandles && realCandles.length >= 10) {
    return res.json({ success: true, data: realCandles, source: 'yahoo', timestamp: new Date().toISOString() });
  }

  const candles = generateCandlesticks(symbol, bars);
  res.json({ success: true, data: candles, source: 'simulated', timestamp: new Date().toISOString() });
});

// ── GARCH Volatility Forecast ────────────────────────────────────────────────
stocksRouter.get('/:symbol/forecast', async (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  const steps  = Math.min(parseInt(req.query.steps) || 20, 50);

  const data = await getForecast(symbol, steps);

  if (!data) {
    return res.json({
      success:   true,
      available: false,
      data:      null,
      message:   'Forecast service offline — run forecast/start.bat to enable GARCH',
      timestamp: new Date().toISOString(),
    });
  }

  res.json({
    success:   true,
    available: true,
    data,
    timestamp: new Date().toISOString(),
  });
});

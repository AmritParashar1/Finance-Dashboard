import { Router } from 'express';
import { getStockData, getLiveStocks, generateCandlesticks } from '../services/nseService.js';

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

stocksRouter.get('/:symbol/candles', (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  const bars = parseInt(req.query.bars) || 120;
  const candles = generateCandlesticks(symbol, bars);
  res.json({ success: true, data: candles, timestamp: new Date().toISOString() });
});

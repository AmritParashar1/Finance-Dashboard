import { Router } from 'express';
import { getLiveIndices, getLiveStocks, getTopGainers, getTopLosers, getMostActive, getMarketBreadth, getSectorPerformance } from '../services/nseService.js';

export const marketRouter = Router();

marketRouter.get('/indices', (req, res) => {
  res.json({ success: true, data: getLiveIndices(), timestamp: new Date().toISOString() });
});

marketRouter.get('/overview', (req, res) => {
  res.json({
    success: true,
    data: {
      indices: getLiveIndices(),
      gainers: getTopGainers(10),
      losers: getTopLosers(10),
      mostActive: getMostActive(10),
      breadth: getMarketBreadth(),
      sectors: getSectorPerformance(),
    },
    timestamp: new Date().toISOString()
  });
});

marketRouter.get('/breadth', (req, res) => {
  res.json({ success: true, data: getMarketBreadth(), timestamp: new Date().toISOString() });
});

marketRouter.get('/sectors', (req, res) => {
  res.json({ success: true, data: getSectorPerformance(), timestamp: new Date().toISOString() });
});

marketRouter.get('/gainers', (req, res) => {
  const n = parseInt(req.query.n) || 10;
  res.json({ success: true, data: getTopGainers(n), timestamp: new Date().toISOString() });
});

marketRouter.get('/losers', (req, res) => {
  const n = parseInt(req.query.n) || 10;
  res.json({ success: true, data: getTopLosers(n), timestamp: new Date().toISOString() });
});

marketRouter.get('/active', (req, res) => {
  const n = parseInt(req.query.n) || 10;
  res.json({ success: true, data: getMostActive(n), timestamp: new Date().toISOString() });
});

marketRouter.get('/status', (req, res) => {
  const now = new Date();
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const hours = ist.getHours();
  const minutes = ist.getMinutes();
  const day = ist.getDay();
  const isWeekend = day === 0 || day === 6;
  const isMarketHours = !isWeekend && (hours > 9 || (hours === 9 && minutes >= 15)) && hours < 15;
  const isPreOpen = !isWeekend && hours === 9 && minutes >= 0 && minutes < 15;

  res.json({
    success: true,
    data: {
      isOpen: isMarketHours,
      isPreOpen,
      status: isMarketHours ? 'OPEN' : isPreOpen ? 'PRE_OPEN' : 'CLOSED',
      message: isMarketHours ? 'NSE Market Open' : isPreOpen ? 'Pre-Open Session' : 'Market Closed',
      nextOpen: isMarketHours ? null : 'Mon-Fri 9:15 AM IST',
    },
    timestamp: new Date().toISOString()
  });
});

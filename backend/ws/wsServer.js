// WebSocket Server - Broadcasts real-time market data to all connected clients

import { applyTickFluctuation, getLiveStocks, getLiveIndices, getMarketBreadth, getSectorPerformance, getTopGainers, getTopLosers, getMostActive, refreshFromYahoo } from '../services/nseService.js';
import { generateGeminiInsights, getFallbackInsights } from '../services/aiInsights.js';

const BROADCAST_INTERVAL  = 1500;   // Price ticks every 1.5 s
const INSIGHT_INTERVAL    = 30000;   // AI insights every 30 s
const BREADTH_INTERVAL    = 5000;    // Market breadth every 5 s
const SENTIMENT_INTERVAL  = 8000;    // Sentiment every 8 s
const YAHOO_REFRESH_INTERVAL = 60000; // Sync real prices every 60 s

function broadcast(wss, data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1) { // OPEN
      client.send(msg);
    }
  });
}

function computeSentiment() {
  const stocks = getLiveStocks();
  const breadth = getMarketBreadth();
  const indices = getLiveIndices();
  const vix = indices['INDIA VIX']?.value || 15;

  // Score 0-100: 0=extreme fear, 100=extreme greed
  const breadthScore = (breadth.advancing / breadth.total) * 100;
  const vixScore = Math.max(0, Math.min(100, 100 - (vix - 10) * 4));
  const stocksUp = Object.values(stocks).filter(s => s.pChange > 0).length;
  const momentumScore = (stocksUp / Object.values(stocks).length) * 100;
  const niftyChange = indices['NIFTY 50']?.pChange || 0;
  const trendScore = Math.min(100, Math.max(0, 50 + niftyChange * 10));

  const overall = Math.round((breadthScore * 0.3 + vixScore * 0.3 + momentumScore * 0.2 + trendScore * 0.2));

  let label, color;
  if (overall < 25) { label = 'Extreme Fear'; color = '#FF2D55'; }
  else if (overall < 40) { label = 'Fear'; color = '#FF6B35'; }
  else if (overall < 60) { label = 'Neutral'; color = '#FFB800'; }
  else if (overall < 75) { label = 'Greed'; color = '#00D68F'; }
  else { label = 'Extreme Greed'; color = '#00FF88'; }

  return { score: overall, label, color, vix, breadthScore: Math.round(breadthScore) };
}

export function startWebSocketServer(wss) {
  console.log('[WS] WebSocket server started');

  wss.on('connection', (ws, req) => {
    console.log(`[WS] Client connected: ${req.socket.remoteAddress}`);

    // Send initial snapshot immediately
    const snapshot = {
      type: 'SNAPSHOT',
      data: {
        stocks: getLiveStocks(),
        indices: getLiveIndices(),
        breadth: getMarketBreadth(),
        sectors: getSectorPerformance(),
        gainers: getTopGainers(8),
        losers: getTopLosers(8),
        mostActive: getMostActive(8),
        sentiment: computeSentiment(),
      },
      timestamp: new Date().toISOString()
    };
    ws.send(JSON.stringify(snapshot));

    // Send initial insights
    getFallbackInsights().then ? null : null;
    const initialInsights = getFallbackInsights();
    ws.send(JSON.stringify({ type: 'INSIGHTS', data: initialInsights, timestamp: new Date().toISOString() }));

    ws.on('message', (msg) => {
      try {
        const data = JSON.parse(msg.toString());
        if (data.type === 'SUBSCRIBE_STOCK') {
          ws.subscribedStock = data.symbol;
        }
      } catch (e) {}
    });

    ws.on('close', () => console.log('[WS] Client disconnected'));
    ws.on('error', (err) => console.error('[WS] Error:', err.message));
  });

  // ── Price tick broadcast ──────────────────────────────────────────────
  setInterval(() => {
    applyTickFluctuation();
    const stocks = getLiveStocks();
    const indices = getLiveIndices();
    broadcast(wss, {
      type: 'TICK',
      data: { stocks, indices },
      timestamp: new Date().toISOString()
    });
  }, BROADCAST_INTERVAL);

  // ── Market breadth broadcast ──────────────────────────────────────────
  setInterval(() => {
    broadcast(wss, {
      type: 'BREADTH',
      data: {
        breadth: getMarketBreadth(),
        gainers: getTopGainers(8),
        losers: getTopLosers(8),
        mostActive: getMostActive(8),
        sectors: getSectorPerformance()
      },
      timestamp: new Date().toISOString()
    });
  }, BREADTH_INTERVAL);

  // ── Sentiment broadcast ───────────────────────────────────────────────
  setInterval(() => {
    broadcast(wss, {
      type: 'SENTIMENT',
      data: computeSentiment(),
      timestamp: new Date().toISOString()
    });
  }, SENTIMENT_INTERVAL);

  // ── AI insights broadcast ─────────────────────────────────────────────
  let insightRound = 0;
  setInterval(async () => {
    insightRound++;
    let insights;
    // Every 2nd round use Gemini, otherwise fallback (to stay within rate limits)
    if (insightRound % 2 === 0) {
      insights = await generateGeminiInsights();
    } else {
      insights = getFallbackInsights();
    }
    broadcast(wss, {
      type: 'INSIGHTS',
      data: insights,
      timestamp: new Date().toISOString()
    });
  }, INSIGHT_INTERVAL);

  // ── Yahoo Finance price sync ──────────────────────────────────────────────
  setInterval(async () => {
    await refreshFromYahoo();
  }, YAHOO_REFRESH_INTERVAL);
}

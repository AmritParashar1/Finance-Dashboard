// Gemini AI Insights Service
// Generates real-time intelligent market observations using Google Gemini

import { GoogleGenerativeAI } from '@google/generative-ai';
import { getLiveStocks, getLiveIndices, getSectorPerformance, getMarketBreadth } from './nseService.js';
import dotenv from 'dotenv';
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

const INSIGHT_TYPES = ['breakout', 'volume', 'sector', 'momentum', 'resistance', 'pattern', 'volatility', 'breadth'];
const SECTORS = ['IT', 'Banking', 'Pharma', 'Auto', 'FMCG', 'Energy', 'Metals', 'Financial Services'];

let insightCache = [];
let lastGeminiCall = 0;
const GEMINI_COOLDOWN = 25000; // 25 seconds between Gemini calls

// Build a concise market snapshot for Gemini
function buildMarketSnapshot() {
  const stocks = getLiveStocks();
  const indices = getLiveIndices();
  const sectors = getSectorPerformance();
  const breadth = getMarketBreadth();

  const topGainers = Object.entries(stocks)
    .sort(([, a], [, b]) => b.pChange - a.pChange)
    .slice(0, 5)
    .map(([s, d]) => `${s}: +${d.pChange}%`);

  const topLosers = Object.entries(stocks)
    .sort(([, a], [, b]) => a.pChange - b.pChange)
    .slice(0, 3)
    .map(([s, d]) => `${s}: ${d.pChange}%`);

  const highVolume = Object.entries(stocks)
    .sort(([, a], [, b]) => b.volume - a.volume)
    .slice(0, 3)
    .map(([s, d]) => `${s}: ${(d.volume / 1e6).toFixed(1)}M`);

  const nifty = indices['NIFTY 50'];
  const bankNifty = indices['NIFTY BANK'];
  const vix = indices['INDIA VIX'];

  return `
NSE Real-Time Market Snapshot (${new Date().toLocaleTimeString('en-IN')} IST):

INDICES:
- NIFTY 50: ${nifty?.value?.toFixed(2)} (${nifty?.pChange > 0 ? '+' : ''}${nifty?.pChange?.toFixed(2)}%)
- BANK NIFTY: ${bankNifty?.value?.toFixed(2)} (${bankNifty?.pChange > 0 ? '+' : ''}${bankNifty?.pChange?.toFixed(2)}%)
- INDIA VIX: ${vix?.value?.toFixed(2)} (${vix?.pChange?.toFixed(2)}%)

TOP GAINERS: ${topGainers.join(', ')}
TOP LOSERS: ${topLosers.join(', ')}
HIGH VOLUME: ${highVolume.join(', ')}

SECTOR PERFORMANCE:
${sectors.slice(0, 5).map(s => `- ${s.sector}: ${s.pChange > 0 ? '+' : ''}${s.pChange}%`).join('\n')}

MARKET BREADTH: ${breadth.advancing} Advancing / ${breadth.declining} Declining / ${breadth.unchanged} Unchanged
`.trim();
}

// Generate AI insights via Gemini
export async function generateGeminiInsights() {
  const now = Date.now();
  if (now - lastGeminiCall < GEMINI_COOLDOWN) {
    return getFallbackInsights();
  }

  try {
    lastGeminiCall = now;
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `You are an expert NSE (National Stock Exchange India) market analyst AI. 
Analyze the following real-time market data and generate exactly 3 sharp, professional market intelligence observations.

${buildMarketSnapshot()}

Rules:
1. Each insight must be ONE clear, specific sentence (max 15 words)
2. Reference specific stocks or sectors mentioned in the data
3. Use professional trading language
4. Be direct and actionable
5. Vary the types: volume anomaly, momentum shift, sector rotation, resistance/support, volatility, breadth signal

Respond in this EXACT JSON format (no markdown, no code blocks):
[
  {
    "text": "insight text here",
    "type": "BULLISH|BEARISH|NEUTRAL|ALERT",
    "confidence": 72,
    "affectedAssets": ["SYMBOL1", "SYMBOL2"],
    "category": "Volume|Momentum|Sector|Technical|Breadth|Volatility"
  }
]`;

    const result = await model.generateContent(prompt);
    const response = result.response.text().trim();

    // Parse JSON from response
    const jsonMatch = response.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      const insights = parsed.map((ins, i) => ({
        id: `gemini-${Date.now()}-${i}`,
        text: ins.text,
        type: ins.type || 'NEUTRAL',
        confidence: Math.min(95, Math.max(55, ins.confidence || 70)),
        affectedAssets: ins.affectedAssets || [],
        category: ins.category || 'Market',
        timestamp: new Date().toISOString(),
        source: 'gemini'
      }));
      insightCache = insights;
      return insights;
    }
  } catch (err) {
    console.error('[Gemini] Error:', err.message);
  }

  return getFallbackInsights();
}

// Fallback insights based on current market data (rule-based)
export function getFallbackInsights() {
  const stocks = getLiveStocks();
  const indices = getLiveIndices();
  const sectors = getSectorPerformance();
  const breadth = getMarketBreadth();

  const insights = [];
  const stockList = Object.entries(stocks);

  // Find biggest mover
  const biggestGainer = stockList.sort(([, a], [, b]) => b.pChange - a.pChange)[0];
  const biggestLoser = stockList.sort(([, a], [, b]) => a.pChange - b.pChange)[0];
  const highestVolume = stockList.sort(([, a], [, b]) => b.volume - a.volume)[0];

  const topSector = sectors[0];
  const bottomSector = sectors[sectors.length - 1];
  const vix = indices['INDIA VIX'];
  const nifty = indices['NIFTY 50'];

  const pool = [
    {
      text: `${biggestGainer[0]} surging ${biggestGainer[1].pChange.toFixed(1)}% with strong momentum above key resistance.`,
      type: 'BULLISH',
      confidence: Math.floor(65 + Math.random() * 20),
      affectedAssets: [biggestGainer[0]],
      category: 'Momentum'
    },
    {
      text: `${highestVolume[0]} showing unusual volume accumulation — ${(highestVolume[1].volume / 1e6).toFixed(1)}M shares traded.`,
      type: biggestGainer[1].pChange > 0 ? 'BULLISH' : 'BEARISH',
      confidence: Math.floor(70 + Math.random() * 15),
      affectedAssets: [highestVolume[0]],
      category: 'Volume'
    },
    {
      text: `${topSector.sector} sector leading today with ${topSector.pChange > 0 ? '+' : ''}${topSector.pChange}% outperformance vs NIFTY.`,
      type: topSector.pChange > 0 ? 'BULLISH' : 'BEARISH',
      confidence: Math.floor(68 + Math.random() * 17),
      affectedAssets: topSector.stocks.slice(0, 2),
      category: 'Sector'
    },
    {
      text: `Market breadth ${breadth.advancing > breadth.declining ? 'positive' : 'negative'}: ${breadth.advancing} advancing vs ${breadth.declining} declining stocks.`,
      type: breadth.advancing > breadth.declining ? 'BULLISH' : 'BEARISH',
      confidence: Math.floor(72 + Math.random() * 15),
      affectedAssets: ['NIFTY 50'],
      category: 'Breadth'
    },
    {
      text: `${biggestLoser[0]} under pressure at ${biggestLoser[1].pChange.toFixed(1)}% — watch for support at ₹${(biggestLoser[1].price * 0.985).toFixed(0)}.`,
      type: 'BEARISH',
      confidence: Math.floor(63 + Math.random() * 20),
      affectedAssets: [biggestLoser[0]],
      category: 'Technical'
    },
    {
      text: `India VIX at ${vix?.value?.toFixed(2)} — ${vix?.pChange < 0 ? 'volatility cooling, options sellers benefiting.' : 'volatility rising, hedge positions advised.'}`,
      type: vix?.pChange < 0 ? 'BULLISH' : 'ALERT',
      confidence: Math.floor(75 + Math.random() * 12),
      affectedAssets: ['INDIA VIX'],
      category: 'Volatility'
    },
    {
      text: `${bottomSector.sector} sector lagging with ${bottomSector.pChange}% — potential sector rotation underway.`,
      type: 'BEARISH',
      confidence: Math.floor(60 + Math.random() * 20),
      affectedAssets: bottomSector.stocks.slice(0, 2),
      category: 'Sector'
    },
    {
      text: `NIFTY 50 ${nifty?.pChange > 0 ? 'attempting breakout' : 'testing support'} at ${nifty?.value?.toFixed(0)} level — critical zone.`,
      type: nifty?.pChange > 0 ? 'BULLISH' : 'NEUTRAL',
      confidence: Math.floor(70 + Math.random() * 18),
      affectedAssets: ['NIFTY 50'],
      category: 'Technical'
    }
  ];

  // Return 3 random insights
  const shuffled = pool.sort(() => Math.random() - 0.5).slice(0, 3);
  return shuffled.map((ins, i) => ({
    id: `fallback-${Date.now()}-${i}`,
    ...ins,
    timestamp: new Date().toISOString(),
    source: 'analytics'
  }));
}

export function getCachedInsights() {
  return insightCache;
}

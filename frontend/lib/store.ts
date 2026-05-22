// Zustand global store for the NSE Intelligence Dashboard
import { create } from 'zustand';

export interface StockData {
  symbol: string;
  price: number;
  open: number;
  high: number;
  low: number;
  prev: number;
  change: number;
  pChange: number;
  volume: number;
  sector: string;
}

export interface IndexData {
  value: number;
  change: number;
  pChange: number;
}

export interface AIInsight {
  id: string;
  text: string;
  type: 'BULLISH' | 'BEARISH' | 'NEUTRAL' | 'ALERT';
  confidence: number;
  affectedAssets: string[];
  category: string;
  timestamp: string;
  source: string;
}

export interface MarketBreadth {
  advancing: number;
  declining: number;
  unchanged: number;
  total: number;
}

export interface SectorPerf {
  sector: string;
  pChange: number;
  stocks: string[];
  count: number;
}

export interface Sentiment {
  score: number;
  label: string;
  color: string;
  vix: number;
  breadthScore: number;
}

export interface PortfolioHolding {
  symbol: string;
  qty: number;
  avgPrice: number;
  sector: string;
}

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  time: string;
  sentiment: string;
  sentimentScore: number;
  impactedStocks: string[];
  marketImpact: string;
  aiSummary: string;
  category: string;
}

interface DashboardStore {
  // Connection
  wsConnected: boolean;
  setWsConnected: (v: boolean) => void;

  // Market data
  stocks: Record<string, StockData>;
  indices: Record<string, IndexData>;
  breadth: MarketBreadth;
  sectors: SectorPerf[];
  gainers: StockData[];
  losers: StockData[];
  mostActive: StockData[];
  sentiment: Sentiment;

  // Insights
  insights: AIInsight[];
  insightFilter: 'ALL' | 'BULLISH' | 'BEARISH' | 'ALERT';
  setInsightFilter: (f: 'ALL' | 'BULLISH' | 'BEARISH' | 'ALERT') => void;

  // Stock Explorer
  selectedStock: string;
  setSelectedStock: (s: string) => void;

  // Active section
  activeSection: string;
  setActiveSection: (s: string) => void;

  // Command palette
  cmdOpen: boolean;
  setCmdOpen: (v: boolean) => void;

  // Portfolio
  virtualCapital: number;
  holdings: PortfolioHolding[];
  addHolding: (h: PortfolioHolding) => void;
  removeHolding: (symbol: string, qty: number) => void;

  // News
  news: NewsItem[];
  setNews: (n: NewsItem[]) => void;

  // WebSocket update actions
  applySnapshot: (data: any) => void;
  applyTick: (data: any) => void;
  applyBreadth: (data: any) => void;
  applyInsights: (data: AIInsight[]) => void;
  applySentiment: (data: Sentiment) => void;
}

const DEFAULT_SENTIMENT: Sentiment = {
  score: 52,
  label: 'Neutral',
  color: '#FFB800',
  vix: 14.82,
  breadthScore: 58,
};

export const useDashboardStore = create<DashboardStore>((set, get) => ({
  wsConnected: false,
  setWsConnected: (v) => set({ wsConnected: v }),

  stocks: {},
  indices: {},
  breadth: { advancing: 0, declining: 0, unchanged: 0, total: 0 },
  sectors: [],
  gainers: [],
  losers: [],
  mostActive: [],
  sentiment: DEFAULT_SENTIMENT,

  insights: [],
  insightFilter: 'ALL',
  setInsightFilter: (f) => set({ insightFilter: f }),

  selectedStock: 'RELIANCE',
  setSelectedStock: (s) => set({ selectedStock: s }),

  activeSection: 'overview',
  setActiveSection: (s) => set({ activeSection: s }),

  cmdOpen: false,
  setCmdOpen: (v) => set({ cmdOpen: v }),

  virtualCapital: 1000000,
  holdings: [],
  addHolding: (h) => {
    const holdings = get().holdings;
    const existing = holdings.find((x) => x.symbol === h.symbol);
    if (existing) {
      const totalQty = existing.qty + h.qty;
      const avgPrice = (existing.avgPrice * existing.qty + h.avgPrice * h.qty) / totalQty;
      set({
        holdings: holdings.map((x) =>
          x.symbol === h.symbol ? { ...x, qty: totalQty, avgPrice } : x
        ),
        virtualCapital: get().virtualCapital - h.avgPrice * h.qty,
      });
    } else {
      set({
        holdings: [...holdings, h],
        virtualCapital: get().virtualCapital - h.avgPrice * h.qty,
      });
    }
  },
  removeHolding: (symbol, qty) => {
    const holdings = get().holdings;
    const stock = get().stocks[symbol];
    const currentPrice = stock?.price || 0;
    set({
      holdings: holdings
        .map((h) => h.symbol === symbol ? { ...h, qty: Math.max(0, h.qty - qty) } : h)
        .filter((h) => h.qty > 0),
      virtualCapital: get().virtualCapital + currentPrice * qty,
    });
  },

  news: [],
  setNews: (n) => set({ news: n }),

  applySnapshot: (data) => set({
    stocks: data.stocks || {},
    indices: data.indices || {},
    breadth: data.breadth || get().breadth,
    sectors: data.sectors || [],
    gainers: data.gainers || [],
    losers: data.losers || [],
    mostActive: data.mostActive || [],
    sentiment: data.sentiment || DEFAULT_SENTIMENT,
  }),

  applyTick: (data) => set({
    stocks: data.stocks || get().stocks,
    indices: data.indices || get().indices,
  }),

  applyBreadth: (data) => set({
    breadth: data.breadth || get().breadth,
    gainers: data.gainers || get().gainers,
    losers: data.losers || get().losers,
    mostActive: data.mostActive || get().mostActive,
    sectors: data.sectors || get().sectors,
  }),

  applyInsights: (data) => {
    const existing = get().insights;
    const merged = [...data, ...existing].slice(0, 40);
    set({ insights: merged });
  },

  applySentiment: (data) => set({ sentiment: data }),
}));

import { Router } from 'express';

export const newsRouter = Router();

const NEWS_ITEMS = [
  {
    id: 'n1',
    title: 'RBI holds repo rate steady at 6.5%, signals accommodative stance ahead',
    source: 'Economic Times',
    time: '2 hours ago',
    url: '#',
    sentiment: 'POSITIVE',
    sentimentScore: 72,
    impactedStocks: ['HDFCBANK', 'ICICIBANK', 'SBIN', 'KOTAKBANK'],
    marketImpact: 'HIGH',
    aiSummary: 'RBI\'s rate hold with accommodative tone signals easing cycle may begin, positive for banking NIM and credit growth.',
    category: 'Monetary Policy',
  },
  {
    id: 'n2',
    title: 'Reliance Industries Q3 results beat estimates; Jio revenue up 12% YoY',
    source: 'Moneycontrol',
    time: '3 hours ago',
    url: '#',
    sentiment: 'POSITIVE',
    sentimentScore: 85,
    impactedStocks: ['RELIANCE'],
    marketImpact: 'HIGH',
    aiSummary: 'Reliance\'s Q3 beat driven by Jio\'s subscriber growth and retail recovery. Strong FCF generation supports continued capex.',
    category: 'Earnings',
  },
  {
    id: 'n3',
    title: 'IT sector faces headwinds as US tech spending cuts worry Infosys, TCS',
    source: 'Business Standard',
    time: '4 hours ago',
    url: '#',
    sentiment: 'NEGATIVE',
    sentimentScore: 35,
    impactedStocks: ['INFY', 'TCS', 'WIPRO', 'HCLTECH'],
    marketImpact: 'MEDIUM',
    aiSummary: 'BFSI vertical softness and US discretionary spending caution may weigh on FY25 guidance. Watch for deal ramp-up commentary.',
    category: 'Sector Analysis',
  },
  {
    id: 'n4',
    title: 'Tata Motors EV segment surges 45% in Q3; Jaguar Land Rover profitability improves',
    source: 'LiveMint',
    time: '5 hours ago',
    url: '#',
    sentiment: 'POSITIVE',
    sentimentScore: 78,
    impactedStocks: ['TATAMOTORS'],
    marketImpact: 'MEDIUM',
    aiSummary: 'Strong EV demand and JLR margin recovery reduces balance sheet concerns. Nexon EV market leadership remains intact.',
    category: 'Earnings',
  },
  {
    id: 'n5',
    title: 'SEBI tightens F&O regulations; weekly expiry to be limited to single index per exchange',
    source: 'Moneycontrol',
    time: '6 hours ago',
    url: '#',
    sentiment: 'NEGATIVE',
    sentimentScore: 28,
    impactedStocks: ['NIFTY 50', 'BANKNIFTY'],
    marketImpact: 'HIGH',
    aiSummary: 'F&O curbs may reduce retail participation and exchange volumes short-term. NSE and BSE may see lower derivatives revenue.',
    category: 'Regulation',
  },
  {
    id: 'n6',
    title: 'India GDP growth forecast revised upward to 7.2% for FY25 by IMF',
    source: 'Economic Times',
    time: '7 hours ago',
    url: '#',
    sentiment: 'POSITIVE',
    sentimentScore: 80,
    impactedStocks: ['NIFTY 50', 'SBIN', 'ICICIBANK'],
    marketImpact: 'MEDIUM',
    aiSummary: 'IMF upgrade reflects strong domestic consumption and infrastructure push. Positive for broader market sentiment and FII inflows.',
    category: 'Macro',
  },
  {
    id: 'n7',
    title: 'Metal stocks rally as China stimulus hopes boost iron ore prices globally',
    source: 'Business Standard',
    time: '8 hours ago',
    url: '#',
    sentiment: 'POSITIVE',
    sentimentScore: 68,
    impactedStocks: ['TATASTEEL', 'JSWSTEEL', 'HINDALCO'],
    marketImpact: 'MEDIUM',
    aiSummary: 'China\'s potential infrastructure stimulus creating tailwinds for base metals. TATASTEEL and JSWSTEEL best positioned to benefit.',
    category: 'Commodities',
  },
  {
    id: 'n8',
    title: 'HDFC Bank asset quality improves; NPA ratio falls to 1.26% in Q3',
    source: 'LiveMint',
    time: '9 hours ago',
    url: '#',
    sentiment: 'POSITIVE',
    sentimentScore: 75,
    impactedStocks: ['HDFCBANK'],
    marketImpact: 'MEDIUM',
    aiSummary: 'HDFC Bank\'s improving NPA trajectory and CASA normalization suggest post-merger integration on track. Positive for valuation re-rating.',
    category: 'Earnings',
  },
];

newsRouter.get('/', (req, res) => {
  res.json({ success: true, data: NEWS_ITEMS, timestamp: new Date().toISOString() });
});

newsRouter.get('/:id', (req, res) => {
  const item = NEWS_ITEMS.find(n => n.id === req.params.id);
  if (!item) return res.status(404).json({ success: false, error: 'News not found' });
  res.json({ success: true, data: item, timestamp: new Date().toISOString() });
});

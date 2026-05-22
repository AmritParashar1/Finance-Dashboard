'use client';
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PlusCircle, MinusCircle, TrendingUp, TrendingDown, DollarSign, PieChart, AlertTriangle } from 'lucide-react';
import { useDashboardStore, PortfolioHolding } from '@/lib/store';

const STOCK_LIST = [
  'RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK', 'SBIN', 'BAJFINANCE',
  'WIPRO', 'HCLTECH', 'AXISBANK', 'MARUTI', 'TATAMOTORS', 'TATASTEEL', 'ONGC'
];

function fmt(n: number) {
  return n?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? '0.00';
}
function fmtShort(n: number) {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)}Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)}L`;
  return `₹${fmt(n)}`;
}

export default function PortfolioSimulator() {
  const { stocks, virtualCapital, holdings, addHolding, removeHolding } = useDashboardStore();
  const [buySymbol, setBuySymbol] = useState('RELIANCE');
  const [buyQty, setBuyQty] = useState(10);
  const [activeTab, setActiveTab] = useState<'holdings' | 'analytics'>('holdings');

  const portfolioStats = useMemo(() => {
    let invested = 0, currentValue = 0;
    const sectorMap: Record<string, number> = {};

    for (const h of holdings) {
      invested += h.avgPrice * h.qty;
      const livePrice = stocks[h.symbol]?.price || h.avgPrice;
      currentValue += livePrice * h.qty;
      sectorMap[h.sector] = (sectorMap[h.sector] || 0) + livePrice * h.qty;
    }

    const totalPortfolio = currentValue + virtualCapital;
    const pnl = currentValue - invested;
    const pnlPct = invested > 0 ? (pnl / invested) * 100 : 0;

    // Diversification score: more unique sectors = higher score
    const sectors = Object.keys(sectorMap).length;
    const divScore = Math.min(100, sectors * 20);

    return { invested, currentValue, pnl, pnlPct, totalPortfolio, sectorMap, divScore };
  }, [holdings, stocks, virtualCapital]);

  const handleBuy = () => {
    const stockData = stocks[buySymbol];
    if (!stockData || buyQty <= 0) return;
    const cost = stockData.price * buyQty;
    if (cost > virtualCapital) return alert('Insufficient virtual capital!');
    addHolding({ symbol: buySymbol, qty: buyQty, avgPrice: stockData.price, sector: stockData.sector });
  };

  const handleSell = (symbol: string) => {
    removeHolding(symbol, holdings.find(h => h.symbol === symbol)?.qty || 0);
  };

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#E8EAED]">Portfolio Simulator</h2>
          <p className="text-[10px] text-[#4A5568]">Virtual Capital: {fmtShort(virtualCapital + portfolioStats.currentValue)}</p>
        </div>
        <div className="flex gap-2">
          {(['holdings', 'analytics'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wider transition-all ${activeTab === tab ? 'bg-[rgba(74,158,255,0.15)] text-[#4A9EFF] border border-[rgba(74,158,255,0.3)]' : 'text-[#4A5568] hover:text-[#8B95A3]'}`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* PnL Banner */}
      <div className={`rounded-lg p-3 flex items-center justify-between ${portfolioStats.pnl >= 0 ? 'bg-[rgba(0,214,143,0.08)] border border-[rgba(0,214,143,0.2)]' : 'bg-[rgba(255,59,92,0.08)] border border-[rgba(255,59,92,0.2)]'}`}>
        <div className="flex items-center gap-2">
          {portfolioStats.pnl >= 0 ? <TrendingUp size={16} className="text-[#00D68F]" /> : <TrendingDown size={16} className="text-[#FF3B5C]" />}
          <span className="text-xs text-[#8B95A3]">Unrealized P&L</span>
        </div>
        <div className="text-right">
          <div className={`text-lg font-mono font-bold ${portfolioStats.pnl >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
            {portfolioStats.pnl >= 0 ? '+' : ''}{fmtShort(portfolioStats.pnl)}
          </div>
          <div className={`text-[10px] font-mono ${portfolioStats.pnl >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
            {portfolioStats.pnlPct >= 0 ? '+' : ''}{portfolioStats.pnlPct.toFixed(2)}%
          </div>
        </div>
      </div>

      {/* Buy Panel */}
      <div className="p-3 bg-[rgba(255,255,255,0.03)] rounded-lg border border-[rgba(255,255,255,0.06)]">
        <div className="text-[10px] text-[#4A5568] uppercase tracking-wider mb-2">Quick Buy</div>
        <div className="flex gap-2 flex-wrap">
          <select
            value={buySymbol}
            onChange={(e) => setBuySymbol(e.target.value)}
            className="bg-[#1A2234] text-[#E8EAED] text-xs border border-[rgba(255,255,255,0.08)] rounded-lg px-2 py-1.5 outline-none font-mono"
          >
            {STOCK_LIST.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <input
            type="number"
            min={1}
            value={buyQty}
            onChange={(e) => setBuyQty(parseInt(e.target.value) || 1)}
            className="bg-[#1A2234] text-[#E8EAED] text-xs border border-[rgba(255,255,255,0.08)] rounded-lg px-2 py-1.5 outline-none w-20 font-mono"
            placeholder="Qty"
          />
          <div className="text-xs text-[#8B95A3] flex items-center gap-1">
            <span>~</span>
            <span className="font-mono text-[#E8EAED]">
              {fmtShort((stocks[buySymbol]?.price || 0) * buyQty)}
            </span>
          </div>
          <button
            onClick={handleBuy}
            className="flex items-center gap-1 px-3 py-1.5 bg-[rgba(0,214,143,0.15)] text-[#00D68F] border border-[rgba(0,214,143,0.3)] rounded-lg text-xs font-semibold hover:bg-[rgba(0,214,143,0.25)] transition-colors"
          >
            <PlusCircle size={12} />
            Buy
          </button>
        </div>
      </div>

      {activeTab === 'holdings' ? (
        <div className="space-y-2">
          {holdings.length === 0 ? (
            <div className="text-center py-8 text-[#4A5568] text-sm">
              <DollarSign size={32} className="mx-auto mb-2 opacity-30" />
              <p>No holdings yet. Buy some stocks!</p>
            </div>
          ) : (
            <AnimatePresence>
              {holdings.map((h) => {
                const live = stocks[h.symbol];
                const livePrice = live?.price || h.avgPrice;
                const pnl = (livePrice - h.avgPrice) * h.qty;
                const pnlPct = ((livePrice - h.avgPrice) / h.avgPrice) * 100;
                return (
                  <motion.div
                    key={h.symbol}
                    layout
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 16 }}
                    className="flex items-center justify-between p-3 bg-[rgba(255,255,255,0.03)] rounded-lg border border-[rgba(255,255,255,0.05)]"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#E8EAED] font-mono">{h.symbol}</div>
                      <div className="text-[10px] text-[#4A5568]">{h.qty} shares @ ₹{h.avgPrice.toFixed(2)}</div>
                    </div>
                    <div className="text-center">
                      <div className="text-xs font-mono text-[#E8EAED]">₹{livePrice.toFixed(2)}</div>
                      <div className={`text-[10px] font-mono ${pnl >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
                        {pnl >= 0 ? '+' : ''}{fmtShort(pnl)} ({pnlPct.toFixed(1)}%)
                      </div>
                    </div>
                    <button
                      onClick={() => handleSell(h.symbol)}
                      className="p-1.5 text-[#FF3B5C] hover:bg-[rgba(255,59,92,0.1)] rounded-lg transition-colors"
                    >
                      <MinusCircle size={14} />
                    </button>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Diversification Score */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#8B95A3]">Diversification Score</span>
            <div className="flex items-center gap-2">
              <div className="w-24 h-1.5 bg-[rgba(255,255,255,0.06)] rounded-full overflow-hidden">
                <div className="h-full bg-[#4A9EFF] rounded-full" style={{ width: `${portfolioStats.divScore}%` }} />
              </div>
              <span className="text-xs font-mono text-[#4A9EFF]">{portfolioStats.divScore}/100</span>
            </div>
          </div>

          {/* Sector Allocation */}
          <div className="text-[10px] text-[#4A5568] uppercase tracking-wider">Sector Allocation</div>
          {Object.entries(portfolioStats.sectorMap).map(([sector, value]) => {
            const pct = portfolioStats.currentValue > 0 ? (value / portfolioStats.currentValue) * 100 : 0;
            return (
              <div key={sector} className="flex items-center gap-2">
                <span className="text-[10px] text-[#8B95A3] w-24 truncate">{sector}</span>
                <div className="flex-1 h-1 bg-[rgba(255,255,255,0.04)] rounded-full overflow-hidden">
                  <div className="h-full bg-[#A855F7] rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-[10px] font-mono text-[#8B95A3] w-10 text-right">{pct.toFixed(0)}%</span>
              </div>
            );
          })}

          {portfolioStats.divScore < 40 && (
            <div className="flex items-start gap-2 p-2 bg-[rgba(255,184,0,0.08)] border border-[rgba(255,184,0,0.2)] rounded-lg">
              <AlertTriangle size={12} className="text-[#FFB800] shrink-0 mt-0.5" />
              <span className="text-[10px] text-[#FFB800]">Portfolio concentrated in few sectors. Consider diversifying.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

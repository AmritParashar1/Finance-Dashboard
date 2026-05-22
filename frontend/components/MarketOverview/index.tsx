'use client';
import { useMemo, useRef, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useDashboardStore } from '@/lib/store';

function fmt(n: number, decimals = 2) {
  return n?.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) ?? '—';
}

function PriceCell({ value, pChange }: { value: number; pChange: number }) {
  const prevRef = useRef(value);
  const [flash, setFlash] = useState('');

  useEffect(() => {
    if (value !== prevRef.current) {
      setFlash(value > prevRef.current ? 'flash-up' : 'flash-down');
      const t = setTimeout(() => setFlash(''), 800);
      prevRef.current = value;
      return () => clearTimeout(t);
    }
  }, [value]);

  return (
    <span className={`font-mono tabular-nums text-sm ${flash} rounded px-1 ${pChange >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
      ₹{fmt(value)}
    </span>
  );
}

const INDEX_CONFIG: Record<string, { label: string; abbr: string; color: string }> = {
  'NIFTY 50': { label: 'NIFTY 50', abbr: 'N50', color: '#4A9EFF' },
  'NIFTY BANK': { label: 'BANK NIFTY', abbr: 'BNK', color: '#A855F7' },
  'NIFTY FIN SERVICE': { label: 'FIN NIFTY', abbr: 'FIN', color: '#00B8D9' },
  'SENSEX': { label: 'SENSEX', abbr: 'SNX', color: '#FFB800' },
  'INDIA VIX': { label: 'INDIA VIX', abbr: 'VIX', color: '#FF6B35' },
};

export default function MarketOverview() {
  const { indices, gainers, losers, mostActive, breadth } = useDashboardStore();

  const tickerItems = useMemo(() => {
    const items = Object.entries(indices)
      .filter(([k]) => INDEX_CONFIG[k])
      .map(([key, d]) => ({
        label: INDEX_CONFIG[key]?.abbr || key,
        value: d.value,
        pChange: d.pChange,
        change: d.change,
      }));
    return [...items, ...items]; // doubled for seamless loop
  }, [indices]);

  const advPercent = breadth.total > 0 ? (breadth.advancing / breadth.total) * 100 : 50;

  return (
    <div className="space-y-4">
      {/* Live Ticker Tape */}
      <div className="glass-card overflow-hidden py-3 relative">
        <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-[#111520] to-transparent z-10" />
        <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-[#111520] to-transparent z-10" />
        <div className="ticker-track px-4">
          {tickerItems.map((item, i) => (
            <span key={i} className="flex items-center gap-2 mr-8 shrink-0">
              <span className="text-xs text-[#8B95A3] font-mono">{item.label}</span>
              <span className={`text-sm font-mono font-semibold tabular-nums ${item.pChange >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
                {fmt(item.value, item.label === 'VIX' ? 2 : 2)}
              </span>
              <span className={`text-xs font-mono ${item.pChange >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
                {item.pChange >= 0 ? '+' : ''}{item.pChange?.toFixed(2)}%
              </span>
              <span className="text-[#1E2530] mx-2">│</span>
            </span>
          ))}
        </div>
      </div>

      {/* Index Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {Object.entries(INDEX_CONFIG).map(([key, cfg]) => {
          const d = indices[key];
          if (!d) return null;
          const up = d.pChange >= 0;
          return (
            <motion.div
              key={key}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card glass-card-hover p-4 cursor-pointer"
              style={{ borderColor: `${cfg.color}20` }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: cfg.color }}>
                  {cfg.label}
                </span>
                {up ? (
                  <TrendingUp size={12} className="text-[#00D68F]" />
                ) : (
                  <TrendingDown size={12} className="text-[#FF3B5C]" />
                )}
              </div>
              <div className={`text-lg font-bold font-mono tabular-nums ${up ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
                {fmt(d.value, key === 'INDIA VIX' ? 2 : 2)}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-xs font-mono ${up ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
                  {up ? '+' : ''}{d.change?.toFixed(2)}
                </span>
                <span className={`text-xs font-mono font-semibold px-1.5 py-0.5 rounded ${up ? 'bg-[rgba(0,214,143,0.1)]' : 'bg-[rgba(255,59,92,0.1)]'}`}>
                  {up ? '+' : ''}{d.pChange?.toFixed(2)}%
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Market Breadth */}
      <div className="glass-card p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-[#8B95A3] uppercase tracking-wider">Market Breadth</span>
          <span className="text-xs text-[#4A5568]">{breadth.total} stocks</span>
        </div>
        <div className="flex gap-1 h-2 rounded-full overflow-hidden mb-2">
          <div
            className="h-full rounded-l-full transition-all duration-700"
            style={{ width: `${advPercent}%`, background: 'var(--accent-green)' }}
          />
          <div
            className="h-full transition-all duration-700"
            style={{ width: `${(breadth.unchanged / breadth.total) * 100}%`, background: '#FFB800' }}
          />
          <div
            className="h-full rounded-r-full transition-all duration-700"
            style={{ width: `${(breadth.declining / breadth.total) * 100}%`, background: 'var(--accent-red)' }}
          />
        </div>
        <div className="flex gap-6 text-xs">
          <span className="text-[#00D68F]">▲ {breadth.advancing} Advancing</span>
          <span className="text-[#FFB800]">● {breadth.unchanged} Unchanged</span>
          <span className="text-[#FF3B5C]">▼ {breadth.declining} Declining</span>
        </div>
      </div>

      {/* Gainers / Losers / Most Active */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {[
          { title: 'Top Gainers', data: gainers.slice(0, 6), color: '#00D68F', icon: TrendingUp },
          { title: 'Top Losers', data: losers.slice(0, 6), color: '#FF3B5C', icon: TrendingDown },
          { title: 'Most Active', data: mostActive.slice(0, 6), color: '#4A9EFF', icon: Minus },
        ].map(({ title, data, color, icon: Icon }) => (
          <div key={title} className="glass-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Icon size={13} style={{ color }} />
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color }}>
                {title}
              </span>
            </div>
            <div className="space-y-2">
              {data.map((stock: any) => (
                <div key={stock.symbol} className="flex items-center justify-between py-1 border-b border-[rgba(255,255,255,0.03)] last:border-0">
                  <div>
                    <span className="text-xs font-semibold text-[#E8EAED]">{stock.symbol}</span>
                    <div className="text-[10px] text-[#4A5568]">{stock.sector}</div>
                  </div>
                  <div className="text-right">
                    <PriceCell value={stock.price} pChange={stock.pChange} />
                    <div className={`text-[10px] font-mono ${stock.pChange >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
                      {stock.pChange >= 0 ? '+' : ''}{stock.pChange?.toFixed(2)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

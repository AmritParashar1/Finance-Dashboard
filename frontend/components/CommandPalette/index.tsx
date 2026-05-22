'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, TrendingUp, TrendingDown, BarChart2, Activity, Zap, ChevronRight, Command, X } from 'lucide-react';
import { useDashboardStore } from '@/lib/store';

const QUICK_ACTIONS = [
  { id: 'overview', label: 'Market Overview', desc: 'NIFTY, SENSEX, indices snapshot', section: 'overview', icon: Activity, color: '#4A9EFF' },
  { id: 'ai', label: 'AI Intelligence Feed', desc: 'Gemini-powered market insights', section: 'ai', icon: Zap, color: '#A855F7' },
  { id: 'explorer', label: 'Stock Explorer', desc: 'Candlestick charts & technicals', section: 'explorer', icon: BarChart2, color: '#00D68F' },
  { id: 'heatmap', label: 'Sector Heatmap', desc: 'Real-time sector performance', section: 'heatmap', icon: Activity, color: '#FFB800' },
  { id: 'portfolio', label: 'Portfolio Simulator', desc: 'Virtual trading & PnL tracking', section: 'portfolio', icon: TrendingUp, color: '#00B8D9' },
  { id: 'sentiment', label: 'Market Sentiment', desc: 'Fear/Greed gauge & pulse', section: 'sentiment', icon: Activity, color: '#FF6B35' },
  { id: 'news', label: 'Market News', desc: 'AI-summarized financial news', section: 'news', icon: Search, color: '#FFB800' },
];

const STOCK_LIST = [
  'RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK', 'SBIN', 'BAJFINANCE',
  'WIPRO', 'HCLTECH', 'AXISBANK', 'LTIM', 'MARUTI', 'TATAMOTORS', 'SUNPHARMA',
  'ASIANPAINT', 'TATASTEEL', 'HINDUNILVR', 'KOTAKBANK', 'ADANIENT', 'ONGC'
];

export default function CommandPalette() {
  const { cmdOpen, setCmdOpen, setActiveSection, setSelectedStock, stocks } = useDashboardStore();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setCmdOpen(true);
      }
      if (e.key === 'Escape') setCmdOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setCmdOpen]);

  useEffect(() => {
    if (cmdOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
      setSelected(0);
    }
  }, [cmdOpen]);

  const results = useCallback(() => {
    const q = query.toLowerCase().trim();
    if (!q) return { actions: QUICK_ACTIONS.slice(0, 5), stocks: [] };

    const actions = QUICK_ACTIONS.filter(a =>
      a.label.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q)
    );
    const matchedStocks = STOCK_LIST.filter(s => s.toLowerCase().includes(q.toUpperCase() === q ? q : q.toUpperCase()) || s.toLowerCase().includes(q))
      .slice(0, 5);

    return { actions, stocks: matchedStocks };
  }, [query]);

  const { actions, stocks: stockResults } = results();
  const allItems = [...actions, ...stockResults.map(s => ({ id: s, isStock: true, label: s, desc: stocks[s]?.sector || '' }))];

  const handleSelect = (item: any) => {
    if (item.isStock) {
      setSelectedStock(item.id);
      setActiveSection('explorer');
    } else {
      setActiveSection(item.section);
    }
    setCmdOpen(false);
    setQuery('');
  };

  // Keyboard nav
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!cmdOpen) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); setSelected(s => Math.min(s + 1, allItems.length - 1)); }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSelected(s => Math.max(s - 1, 0)); }
      if (e.key === 'Enter' && allItems[selected]) handleSelect(allItems[selected]);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [cmdOpen, selected, allItems]);

  return (
    <AnimatePresence>
      {cmdOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="cmd-overlay"
          onClick={() => setCmdOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="cmd-box"
            onClick={e => e.stopPropagation()}
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[rgba(255,255,255,0.06)]">
              <Search size={16} className="text-[#4A5568] shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={e => { setQuery(e.target.value); setSelected(0); }}
                placeholder="Search stocks, sections, insights..."
                className="flex-1 bg-transparent text-sm text-[#E8EAED] placeholder-[#4A5568] outline-none"
              />
              <div className="flex items-center gap-1">
                {query && (
                  <button onClick={() => setQuery('')} className="p-1 text-[#4A5568] hover:text-[#8B95A3]">
                    <X size={12} />
                  </button>
                )}
                <kbd className="text-[10px] px-1.5 py-0.5 bg-[rgba(255,255,255,0.06)] rounded text-[#4A5568] font-mono">ESC</kbd>
              </div>
            </div>

            {/* Results */}
            <div className="p-2 max-h-80 overflow-y-auto">
              {/* Actions */}
              {actions.length > 0 && (
                <div className="mb-1">
                  {!query && (
                    <div className="px-3 py-1 text-[10px] text-[#4A5568] uppercase tracking-wider">Quick Navigation</div>
                  )}
                  {actions.map((action, i) => {
                    const Icon = action.icon;
                    const isSelected = selected === i;
                    return (
                      <div
                        key={action.id}
                        onClick={() => handleSelect(action)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${isSelected ? 'bg-[rgba(74,158,255,0.1)]' : 'hover:bg-[rgba(255,255,255,0.04)]'}`}
                      >
                        <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0" style={{ background: `${action.color}20` }}>
                          <Icon size={13} style={{ color: action.color }} />
                        </div>
                        <div className="flex-1">
                          <div className="text-xs font-medium text-[#E8EAED]">{action.label}</div>
                          <div className="text-[10px] text-[#4A5568]">{action.desc}</div>
                        </div>
                        {isSelected && <ChevronRight size={12} className="text-[#4A9EFF]" />}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Stocks */}
              {stockResults.length > 0 && (
                <div>
                  <div className="px-3 py-1 text-[10px] text-[#4A5568] uppercase tracking-wider">Stocks</div>
                  {stockResults.map((sym, j) => {
                    const idx = actions.length + j;
                    const isSelected = selected === idx;
                    const data = stocks[sym];
                    return (
                      <div
                        key={sym}
                        onClick={() => handleSelect({ id: sym, isStock: true, label: sym, desc: data?.sector })}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${isSelected ? 'bg-[rgba(74,158,255,0.1)]' : 'hover:bg-[rgba(255,255,255,0.04)]'}`}
                      >
                        <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 bg-[rgba(0,214,143,0.1)]">
                          <TrendingUp size={13} className="text-[#00D68F]" />
                        </div>
                        <div className="flex-1">
                          <div className="text-xs font-mono font-semibold text-[#E8EAED]">{sym}</div>
                          <div className="text-[10px] text-[#4A5568]">{data?.sector}</div>
                        </div>
                        {data && (
                          <div className="text-right">
                            <div className="text-xs font-mono text-[#E8EAED]">₹{data.price?.toFixed(2)}</div>
                            <div className={`text-[10px] font-mono ${data.pChange >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
                              {data.pChange >= 0 ? '+' : ''}{data.pChange?.toFixed(2)}%
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {allItems.length === 0 && query && (
                <div className="text-center py-8 text-[#4A5568] text-sm">No results for "{query}"</div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2.5 border-t border-[rgba(255,255,255,0.06)] flex items-center gap-4 text-[10px] text-[#4A5568]">
              <span className="flex items-center gap-1"><kbd className="font-mono bg-[rgba(255,255,255,0.06)] px-1 rounded">↑↓</kbd> navigate</span>
              <span className="flex items-center gap-1"><kbd className="font-mono bg-[rgba(255,255,255,0.06)] px-1 rounded">↵</kbd> open</span>
              <span className="flex items-center gap-1"><kbd className="font-mono bg-[rgba(255,255,255,0.06)] px-1 rounded">esc</kbd> close</span>
              <span className="ml-auto flex items-center gap-1">
                <Command size={10} />
                <span>K to open</span>
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

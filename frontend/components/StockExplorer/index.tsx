'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { createChart, CandlestickSeries, HistogramSeries, LineSeries, ColorType, CrosshairMode } from 'lightweight-charts';
import { motion } from 'framer-motion';
import { Search, TrendingUp, TrendingDown, BarChart2, Activity, ChevronDown } from 'lucide-react';
import { useDashboardStore } from '@/lib/store';
import axios from 'axios';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const STOCK_LIST = [
  'RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK', 'SBIN', 'BAJFINANCE',
  'WIPRO', 'HCLTECH', 'AXISBANK', 'LTIM', 'MARUTI', 'TATAMOTORS', 'SUNPHARMA',
  'ASIANPAINT', 'TATASTEEL', 'HINDUNILVR', 'KOTAKBANK', 'ADANIENT', 'ONGC'
];

function calculateRSI(candles: any[], period = 14) {
  const closes = candles.map(c => c.close);
  const rsi: { time: number; value: number }[] = [];
  for (let i = period; i < closes.length; i++) {
    let gains = 0, losses = 0;
    for (let j = i - period; j < i; j++) {
      const diff = closes[j + 1] - closes[j];
      if (diff > 0) gains += diff;
      else losses += Math.abs(diff);
    }
    const avgGain = gains / period;
    const avgLoss = losses / period;
    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    rsi.push({ time: candles[i].time, value: +(100 - 100 / (1 + rs)).toFixed(2) });
  }
  return rsi;
}

function calculateMA(candles: any[], period: number) {
  return candles.slice(period - 1).map((c, i) => ({
    time: c.time,
    value: +(candles.slice(i, i + period).reduce((s, x) => s + x.close, 0) / period).toFixed(2)
  }));
}

function calculateVWAP(candles: any[]) {
  let cumVol = 0, cumTP = 0;
  return candles.map(c => {
    const tp = (c.high + c.low + c.close) / 3;
    cumVol += c.volume;
    cumTP += tp * c.volume;
    return { time: c.time, value: +(cumTP / cumVol).toFixed(2) };
  });
}

export default function StockExplorer() {
  const { stocks, selectedStock, setSelectedStock } = useDashboardStore();
  const [search, setSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [candles, setCandles] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const candleSeriesRef = useRef<any>(null);

  const stockData = stocks[selectedStock];

  const fetchCandles = useCallback(async (symbol: string) => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/api/stocks/${symbol}/candles?bars=120`);
      setCandles(res.data.data || []);
    } catch {
      // Generate local fallback
      const seed = stocks[symbol]?.price || 1000;
      let p = seed * 0.985;
      const now = Date.now();
      const data = Array.from({ length: 120 }, (_, i) => {
        const t = Math.floor((now - (120 - i) * 5 * 60 * 1000) / 1000);
        const o = p;
        const c = +(p * (1 + (Math.random() - 0.48) * 0.006)).toFixed(2);
        const h = +(Math.max(o, c) * (1 + Math.random() * 0.003)).toFixed(2);
        const l = +(Math.min(o, c) * (1 - Math.random() * 0.003)).toFixed(2);
        p = c;
        return { time: t, open: +o.toFixed(2), high: h, low: l, close: c, volume: Math.floor(50000 + Math.random() * 200000) };
      });
      setCandles(data);
    }
    setLoading(false);
  }, [stocks]);

  useEffect(() => {
    fetchCandles(selectedStock);
  }, [selectedStock, fetchCandles]);

  useEffect(() => {
    if (!chartContainerRef.current || candles.length === 0) return;

    // Destroy old chart
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#8B95A3',
        fontSize: 11,
        fontFamily: 'var(--font-mono)',
      },
      grid: {
        vertLines: { color: 'rgba(255,255,255,0.03)' },
        horzLines: { color: 'rgba(255,255,255,0.03)' },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: 'rgba(255,255,255,0.06)' },
      timeScale: {
        borderColor: 'rgba(255,255,255,0.06)',
        timeVisible: true,
        secondsVisible: false,
      },
      width: chartContainerRef.current.clientWidth,
      height: 300,
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#00D68F',
      downColor: '#FF3B5C',
      borderUpColor: '#00D68F',
      borderDownColor: '#FF3B5C',
      wickUpColor: '#00D68F',
      wickDownColor: '#FF3B5C',
    });
    candleSeries.setData(candles);

    // MA lines
    const ma20 = calculateMA(candles, 20);
    const ma50 = calculateMA(candles, 50);
    const vwap = calculateVWAP(candles);

    const ma20Series = chart.addSeries(LineSeries, { color: '#4A9EFF', lineWidth: 1, title: 'MA20' });
    ma20Series.setData(ma20);

    const ma50Series = chart.addSeries(LineSeries, { color: '#FFB800', lineWidth: 1, title: 'MA50' });
    ma50Series.setData(ma50);

    const vwapSeries = chart.addSeries(LineSeries, { color: '#A855F7', lineWidth: 1, lineStyle: 2, title: 'VWAP' });
    vwapSeries.setData(vwap);

    chart.timeScale().fitContent();
    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;

    const ro = new ResizeObserver(entries => {
      if (entries[0] && chartRef.current) {
        chartRef.current.applyOptions({ width: entries[0].contentRect.width });
      }
    });
    ro.observe(chartContainerRef.current);

    return () => { ro.disconnect(); };
  }, [candles]);

  // Update last candle with live price
  useEffect(() => {
    if (candleSeriesRef.current && stockData && candles.length > 0) {
      const last = candles[candles.length - 1];
      candleSeriesRef.current.update({
        ...last,
        close: stockData.price,
        high: Math.max(last.high, stockData.price),
        low: Math.min(last.low, stockData.price),
      });
    }
  }, [stockData?.price]);

  const rsi = candles.length > 20 ? calculateRSI(candles) : [];
  const currentRSI = rsi[rsi.length - 1]?.value;

  const filtered = STOCK_LIST.filter(s => s.includes(search.toUpperCase()));

  return (
    <div className="glass-card p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-sm font-bold text-[#E8EAED]">Stock Explorer</h2>
          <p className="text-[10px] text-[#4A5568]">TradingView Charts · Live OHLC · Technical Indicators</p>
        </div>

        {/* Stock Search */}
        <div className="relative">
          <div
            className="flex items-center gap-2 px-3 py-2 bg-[#1A2234] border border-[rgba(255,255,255,0.08)] rounded-lg cursor-pointer hover:border-[rgba(74,158,255,0.4)] transition-colors"
            onClick={() => setShowDropdown(!showDropdown)}
          >
            <Search size={12} className="text-[#4A5568]" />
            <input
              className="bg-transparent text-sm text-[#E8EAED] outline-none w-32 font-mono"
              placeholder="Search stock..."
              value={search || selectedStock}
              onChange={(e) => { setSearch(e.target.value); setShowDropdown(true); }}
              onFocus={() => setShowDropdown(true)}
            />
            <ChevronDown size={12} className="text-[#4A5568]" />
          </div>
          {showDropdown && (
            <div className="absolute right-0 top-full mt-1 w-52 bg-[#1A2234] border border-[rgba(255,255,255,0.08)] rounded-xl shadow-xl z-50 overflow-hidden">
              <div className="max-h-48 overflow-y-auto">
                {filtered.map(sym => (
                  <div
                    key={sym}
                    className={`px-3 py-2 text-xs cursor-pointer transition-colors font-mono flex items-center justify-between ${sym === selectedStock ? 'bg-[rgba(74,158,255,0.1)] text-[#4A9EFF]' : 'text-[#8B95A3] hover:bg-[rgba(255,255,255,0.04)]'}`}
                    onClick={() => { setSelectedStock(sym); setSearch(''); setShowDropdown(false); }}
                  >
                    <span>{sym}</span>
                    {stocks[sym] && (
                      <span className={stocks[sym].pChange >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}>
                        {stocks[sym].pChange >= 0 ? '+' : ''}{stocks[sym].pChange?.toFixed(1)}%
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Stock Header */}
      {stockData && (
        <motion.div
          key={selectedStock}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-end gap-4 flex-wrap"
        >
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-[#E8EAED] font-mono tabular-nums">
                ₹{stockData.price?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
              <span className={`px-2 py-0.5 rounded text-sm font-semibold font-mono ${stockData.pChange >= 0 ? 'text-[#00D68F] bg-[rgba(0,214,143,0.1)]' : 'text-[#FF3B5C] bg-[rgba(255,59,92,0.1)]'}`}>
                {stockData.pChange >= 0 ? '+' : ''}{stockData.pChange?.toFixed(2)}%
              </span>
            </div>
            <div className="flex gap-4 mt-1 text-xs text-[#4A5568] font-mono">
              <span>O: ₹{stockData.open?.toFixed(2)}</span>
              <span>H: <span className="text-[#00D68F]">₹{stockData.high?.toFixed(2)}</span></span>
              <span>L: <span className="text-[#FF3B5C]">₹{stockData.low?.toFixed(2)}</span></span>
              <span>Prev: ₹{stockData.prev?.toFixed(2)}</span>
            </div>
          </div>

          {/* Indicators */}
          <div className="flex gap-3 ml-auto flex-wrap">
            <div className="text-center">
              <div className="text-[10px] text-[#4A5568] mb-0.5">RSI (14)</div>
              <div className={`text-sm font-mono font-bold ${currentRSI > 70 ? 'text-[#FF3B5C]' : currentRSI < 30 ? 'text-[#00D68F]' : 'text-[#FFB800]'}`}>
                {currentRSI?.toFixed(1) ?? '—'}
              </div>
            </div>
            <div className="text-center">
              <div className="text-[10px] text-[#4A5568] mb-0.5">Volume</div>
              <div className="text-sm font-mono font-bold text-[#8B95A3]">
                {stockData.volume > 1e6 ? `${(stockData.volume / 1e6).toFixed(1)}M` : `${(stockData.volume / 1e3).toFixed(0)}K`}
              </div>
            </div>
            <div className="text-center">
              <div className="text-[10px] text-[#4A5568] mb-0.5">Sector</div>
              <div className="text-xs font-semibold text-[#4A9EFF]">{stockData.sector}</div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Legend */}
      <div className="flex gap-4 text-[10px] flex-wrap">
        {[
          { color: '#4A9EFF', label: 'MA 20' },
          { color: '#FFB800', label: 'MA 50' },
          { color: '#A855F7', label: 'VWAP', dashed: true },
        ].map(({ color, label, dashed }) => (
          <div key={label} className="flex items-center gap-1">
            <div className="w-6 h-px" style={{ background: color, borderTop: dashed ? `1px dashed ${color}` : undefined }} />
            <span className="text-[#4A5568]">{label}</span>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="relative rounded-lg overflow-hidden bg-[rgba(0,0,0,0.2)]">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <div className="text-xs text-[#4A5568]">Loading chart...</div>
          </div>
        )}
        <div ref={chartContainerRef} style={{ height: 300 }} />
      </div>

      {/* RSI indicator label */}
      <div className="flex items-center justify-between text-[10px] text-[#4A5568]">
        <span>5-min candlestick · Auto-updating</span>
        {currentRSI && (
          <span className={`font-mono ${currentRSI > 70 ? 'text-[#FF3B5C]' : currentRSI < 30 ? 'text-[#00D68F]' : 'text-[#8B95A3]'}`}>
            RSI: {currentRSI > 70 ? 'Overbought' : currentRSI < 30 ? 'Oversold' : 'Neutral'} ({currentRSI?.toFixed(1)})
          </span>
        )}
      </div>
    </div>
  );
}

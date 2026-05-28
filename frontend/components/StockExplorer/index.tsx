'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { createChart, CandlestickSeries, LineSeries, ColorType, CrosshairMode } from 'lightweight-charts';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, BarChart2, Activity, ChevronDown,
  Eye, EyeOff, Zap, AlertTriangle, TrendingUp, TrendingDown,
} from 'lucide-react';
import { useDashboardStore } from '@/lib/store';
import axios from 'axios';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const STOCK_LIST = [
  'RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK', 'SBIN', 'BAJFINANCE',
  'WIPRO', 'HCLTECH', 'AXISBANK', 'LTIM', 'MARUTI', 'TATAMOTORS', 'SUNPHARMA',
  'ASIANPAINT', 'TATASTEEL', 'HINDUNILVR', 'KOTAKBANK', 'ADANIENT', 'ONGC',
];

// ── Technical indicator helpers ───────────────────────────────────────────────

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
    value: +(candles.slice(i, i + period).reduce((s, x) => s + x.close, 0) / period).toFixed(2),
  }));
}

function calculateVWAP(candles: any[]) {
  let cumVol = 0, cumTP = 0;
  return candles.map(c => {
    const tp = (c.high + c.low + c.close) / 3;
    cumVol += c.volume;
    cumTP  += tp * c.volume;
    return { time: c.time, value: +(cumTP / cumVol).toFixed(2) };
  });
}

// ── Vol regime styling ────────────────────────────────────────────────────────

const REGIME_STYLE: Record<string, { color: string; bg: string; pulse: string; icon: typeof Zap }> = {
  LOW:    { color: '#00D68F', bg: 'rgba(0,214,143,0.1)',   pulse: 'rgba(0,214,143,0.4)',   icon: TrendingUp },
  MEDIUM: { color: '#FFB800', bg: 'rgba(255,184,0,0.1)',   pulse: 'rgba(255,184,0,0.4)',   icon: Activity },
  HIGH:   { color: '#FF3B5C', bg: 'rgba(255,59,92,0.1)',   pulse: 'rgba(255,59,92,0.4)',   icon: AlertTriangle },
};

// ── Component ─────────────────────────────────────────────────────────────────

export default function StockExplorer() {
  const { stocks, selectedStock, setSelectedStock } = useDashboardStore();
  const [search, setSearch]               = useState('');
  const [showDropdown, setShowDropdown]   = useState(false);
  const [candles, setCandles]             = useState<any[]>([]);
  const [loading, setLoading]             = useState(false);

  // GARCH forecast state
  const [forecast, setForecast]               = useState<any>(null);
  const [showForecast, setShowForecast]       = useState(true);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [forecastAvailable, setForecastAvailable] = useState<boolean | null>(null);

  // Chart refs
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef          = useRef<any>(null);
  const candleSeriesRef   = useRef<any>(null);
  const forecastRefs      = useRef<{ u2: any; u1: any; l1: any; l2: any } | null>(null);

  const stockData = stocks[selectedStock];

  // ── Candle fetch ──────────────────────────────────────────────────────────

  const fetchCandles = useCallback(async (symbol: string) => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/api/stocks/${symbol}/candles?bars=120`);
      setCandles(res.data.data || []);
    } catch {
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

  // ── GARCH forecast fetch ──────────────────────────────────────────────────

  const fetchForecast = useCallback(async (symbol: string) => {
    setForecastLoading(true);
    setForecast(null);
    try {
      const res = await axios.get(`${API}/api/stocks/${symbol}/forecast?steps=20`);
      if (res.data.available) {
        setForecast(res.data.data);
        setForecastAvailable(true);
      } else {
        setForecastAvailable(false);
      }
    } catch {
      setForecastAvailable(false);
    }
    setForecastLoading(false);
  }, []);

  // ── Trigger both fetches on stock change ──────────────────────────────────

  useEffect(() => {
    fetchCandles(selectedStock);
    fetchForecast(selectedStock);
  }, [selectedStock, fetchCandles, fetchForecast]);

  // ── Main chart creation (rebuilds when candles change) ────────────────────

  useEffect(() => {
    if (!chartContainerRef.current || candles.length === 0) return;

    // Destroy previous chart — also destroys all series, so stale refs are safe
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current   = null;
      forecastRefs.current = null;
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
      crosshair:      { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: 'rgba(255,255,255,0.06)' },
      timeScale: {
        borderColor:    'rgba(255,255,255,0.06)',
        timeVisible:    true,
        secondsVisible: false,
      },
      width:  chartContainerRef.current.clientWidth,
      height: 300,
    });

    // Candlestick series
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor:        '#00D68F',
      downColor:      '#FF3B5C',
      borderUpColor:  '#00D68F',
      borderDownColor:'#FF3B5C',
      wickUpColor:    '#00D68F',
      wickDownColor:  '#FF3B5C',
    });
    candleSeries.setData(candles);

    // Moving averages + VWAP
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
    chartRef.current        = chart;
    candleSeriesRef.current = candleSeries;

    const ro = new ResizeObserver(entries => {
      if (entries[0] && chartRef.current) {
        chartRef.current.applyOptions({ width: entries[0].contentRect.width });
      }
    });
    ro.observe(chartContainerRef.current);

    return () => { ro.disconnect(); };
  }, [candles]);

  // ── Forecast overlay (runs after chart is ready) ──────────────────────────
  // Depends on `candles` so it re-runs after chart recreation.

  useEffect(() => {
    if (!chartRef.current) return;
    const chart = chartRef.current;

    // Remove previous forecast series (they belong to the same chart instance
    // or are stale — either way catch any error silently)
    if (forecastRefs.current) {
      try { chart.removeSeries(forecastRefs.current.u2); } catch {}
      try { chart.removeSeries(forecastRefs.current.u1); } catch {}
      try { chart.removeSeries(forecastRefs.current.l1); } catch {}
      try { chart.removeSeries(forecastRefs.current.l2); } catch {}
      forecastRefs.current = null;
    }

    if (!forecast || !showForecast) return;

    // Band colour: cyan (#00B8D9) — distinct from MA blue and VWAP purple
    const bandSeries = (opacity: number) =>
      chart.addSeries(LineSeries, {
        color:                `rgba(0, 184, 217, ${opacity})`,
        lineWidth:            1,
        lineStyle:            2,   // dashed
        lastValueVisible:     false,
        priceLineVisible:     false,
        crosshairMarkerVisible: false,
      });

    const u2 = bandSeries(0.20);
    const u1 = bandSeries(0.55);
    const l1 = bandSeries(0.55);
    const l2 = bandSeries(0.20);

    u2.setData(forecast.upper_2sigma);
    u1.setData(forecast.upper_1sigma);
    l1.setData(forecast.lower_1sigma);
    l2.setData(forecast.lower_2sigma);

    forecastRefs.current = { u2, u1, l1, l2 };
    chart.timeScale().fitContent();
  }, [forecast, showForecast, candles]);

  // ── Live price update ─────────────────────────────────────────────────────

  useEffect(() => {
    if (candleSeriesRef.current && stockData && candles.length > 0) {
      const last = candles[candles.length - 1];
      candleSeriesRef.current.update({
        ...last,
        close: stockData.price,
        high:  Math.max(last.high, stockData.price),
        low:   Math.min(last.low,  stockData.price),
      });
    }
  }, [stockData?.price]);

  // ── Derived values ────────────────────────────────────────────────────────

  const rsi        = candles.length > 20 ? calculateRSI(candles) : [];
  const currentRSI = rsi[rsi.length - 1]?.value;
  const filtered   = STOCK_LIST.filter(s => s.includes(search.toUpperCase()));

  const regime      = forecast?.vol_regime as string | undefined;
  const regimeStyle = regime ? REGIME_STYLE[regime] : null;
  const RegimeIcon  = regimeStyle?.icon ?? Activity;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="glass-card p-5 space-y-4">

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-sm font-bold text-[#E8EAED]">Stock Explorer</h2>
          <p className="text-[10px] text-[#4A5568]">
            TradingView Charts · Live OHLC · GARCH Volatility Forecast
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* GARCH toggle */}
          <button
            id="garch-forecast-toggle"
            onClick={() => setShowForecast(v => !v)}
            title={showForecast ? 'Hide GARCH forecast' : 'Show GARCH forecast'}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold transition-all border ${
              showForecast
                ? 'bg-[rgba(0,184,217,0.12)] border-[rgba(0,184,217,0.35)] text-[#00B8D9]'
                : 'bg-[rgba(255,255,255,0.03)] border-[rgba(255,255,255,0.06)] text-[#4A5568]'
            }`}
          >
            {showForecast ? <Eye size={11} /> : <EyeOff size={11} />}
            GARCH
          </button>

          {/* Stock search */}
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
                onChange={e => { setSearch(e.target.value); setShowDropdown(true); }}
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
                      className={`px-3 py-2 text-xs cursor-pointer transition-colors font-mono flex items-center justify-between ${
                        sym === selectedStock
                          ? 'bg-[rgba(74,158,255,0.1)] text-[#4A9EFF]'
                          : 'text-[#8B95A3] hover:bg-[rgba(255,255,255,0.04)]'
                      }`}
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
      </div>

      {/* ── Stock header ─────────────────────────────────────────────────── */}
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
              <span className={`px-2 py-0.5 rounded text-sm font-semibold font-mono ${
                stockData.pChange >= 0
                  ? 'text-[#00D68F] bg-[rgba(0,214,143,0.1)]'
                  : 'text-[#FF3B5C] bg-[rgba(255,59,92,0.1)]'
              }`}>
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

          <div className="flex gap-3 ml-auto flex-wrap">
            <div className="text-center">
              <div className="text-[10px] text-[#4A5568] mb-0.5">RSI (14)</div>
              <div className={`text-sm font-mono font-bold ${
                currentRSI > 70 ? 'text-[#FF3B5C]' : currentRSI < 30 ? 'text-[#00D68F]' : 'text-[#FFB800]'
              }`}>
                {currentRSI?.toFixed(1) ?? '—'}
              </div>
            </div>
            <div className="text-center">
              <div className="text-[10px] text-[#4A5568] mb-0.5">Volume</div>
              <div className="text-sm font-mono font-bold text-[#8B95A3]">
                {stockData.volume > 1e6
                  ? `${(stockData.volume / 1e6).toFixed(1)}M`
                  : `${(stockData.volume / 1e3).toFixed(0)}K`}
              </div>
            </div>
            <div className="text-center">
              <div className="text-[10px] text-[#4A5568] mb-0.5">Sector</div>
              <div className="text-xs font-semibold text-[#4A9EFF]">{stockData.sector}</div>
            </div>
          </div>
        </motion.div>
      )}

      {/* ── Legend ───────────────────────────────────────────────────────── */}
      <div className="flex gap-4 text-[10px] flex-wrap">
        {[
          { color: '#4A9EFF', label: 'MA 20' },
          { color: '#FFB800', label: 'MA 50' },
          { color: '#A855F7', label: 'VWAP',  dashed: true },
        ].map(({ color, label, dashed }) => (
          <div key={label} className="flex items-center gap-1">
            <div className="w-6 h-px" style={{ background: color, borderTop: dashed ? `1px dashed ${color}` : undefined }} />
            <span className="text-[#4A5568]">{label}</span>
          </div>
        ))}
        {showForecast && forecast && (
          <>
            <div className="flex items-center gap-1">
              <div className="w-6 h-px border-t border-dashed border-[rgba(0,184,217,0.55)]" />
              <span className="text-[#4A5568]">1σ Band</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-6 h-px border-t border-dashed border-[rgba(0,184,217,0.22)]" />
              <span className="text-[#4A5568]">2σ Band</span>
            </div>
          </>
        )}
      </div>

      {/* ── Chart ────────────────────────────────────────────────────────── */}
      <div className="relative rounded-lg overflow-hidden bg-[rgba(0,0,0,0.2)]">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <div className="text-xs text-[#4A5568]">Loading chart...</div>
          </div>
        )}
        <div ref={chartContainerRef} style={{ height: 300 }} />
      </div>

      {/* ── RSI label ────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between text-[10px] text-[#4A5568]">
        <span>5-min candlestick · Auto-updating</span>
        {currentRSI && (
          <span className={`font-mono ${
            currentRSI > 70 ? 'text-[#FF3B5C]' : currentRSI < 30 ? 'text-[#00D68F]' : 'text-[#8B95A3]'
          }`}>
            RSI: {currentRSI > 70 ? 'Overbought' : currentRSI < 30 ? 'Oversold' : 'Neutral'} ({currentRSI?.toFixed(1)})
          </span>
        )}
      </div>

      {/* ── GARCH Forecast Metrics Panel ─────────────────────────────────── */}
      <AnimatePresence>
        {showForecast && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className={`rounded-xl border p-4 transition-all ${
              regimeStyle
                ? `border-[${regimeStyle.color}33] bg-[${regimeStyle.bg}]`
                : 'border-[rgba(255,255,255,0.06)] bg-[rgba(0,0,0,0.15)]'
            }`}
              style={{
                borderColor: regimeStyle ? `${regimeStyle.color}33` : 'rgba(255,255,255,0.06)',
                background:  regimeStyle ? regimeStyle.bg : 'rgba(0,0,0,0.15)',
              }}
            >
              {/* Panel header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      background: regimeStyle?.color ?? '#4A9EFF',
                      boxShadow:  `0 0 6px ${regimeStyle?.color ?? '#4A9EFF'}`,
                      animation: 'pulse-dot 1.5s ease-in-out infinite',
                    }}
                  />
                  <span className="text-[11px] font-semibold text-[#E8EAED]">GARCH(1,1) Forecast</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-[rgba(0,184,217,0.15)] text-[#00B8D9] border border-[rgba(0,184,217,0.25)] font-mono">
                    20-BAR
                  </span>
                </div>
                {forecastLoading && (
                  <span className="text-[10px] text-[#4A5568] font-mono animate-pulse">
                    ⟳ Computing...
                  </span>
                )}
              </div>

              {/* States */}
              {forecastLoading && !forecast ? (
                <div className="flex items-center justify-center py-4 gap-2">
                  <div className="w-1 h-1 rounded-full bg-[#00B8D9] animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-1 h-1 rounded-full bg-[#00B8D9] animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-1 h-1 rounded-full bg-[#00B8D9] animate-bounce" style={{ animationDelay: '300ms' }} />
                  <span className="text-[10px] text-[#4A5568] ml-1">Fitting GARCH model...</span>
                </div>
              ) : forecastAvailable === false ? (
                <div className="flex items-center gap-2 py-3 px-2">
                  <AlertTriangle size={13} className="text-[#FFB800]" />
                  <div>
                    <div className="text-[11px] text-[#8B95A3]">Forecast service offline</div>
                    <div className="text-[9px] text-[#4A5568] mt-0.5">
                      Run <code className="text-[#00B8D9]">forecast\start.bat</code> to enable GARCH
                    </div>
                  </div>
                </div>
              ) : forecast ? (
                // ── Metrics grid ────────────────────────────────────────────
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">

                  {/* Vol Regime */}
                  <div className="rounded-lg bg-[rgba(0,0,0,0.2)] p-3 border border-[rgba(255,255,255,0.04)]">
                    <div className="text-[9px] text-[#4A5568] uppercase tracking-wide mb-1.5">Vol Regime</div>
                    <div className="flex items-center gap-1.5">
                      <RegimeIcon size={12} style={{ color: regimeStyle?.color }} />
                      <span
                        className="text-sm font-bold font-mono"
                        style={{ color: regimeStyle?.color ?? '#8B95A3' }}
                      >
                        {regime ?? '—'}
                      </span>
                    </div>
                  </div>

                  {/* Annualised σ */}
                  <div className="rounded-lg bg-[rgba(0,0,0,0.2)] p-3 border border-[rgba(255,255,255,0.04)]">
                    <div className="text-[9px] text-[#4A5568] uppercase tracking-wide mb-1.5">Ann. Volatility</div>
                    <div className="text-sm font-bold font-mono text-[#00B8D9]">
                      {forecast.annualized_vol?.toFixed(1)}%
                    </div>
                  </div>

                  {/* VaR 95% */}
                  <div className="rounded-lg bg-[rgba(0,0,0,0.2)] p-3 border border-[rgba(255,255,255,0.04)]">
                    <div className="text-[9px] text-[#4A5568] uppercase tracking-wide mb-1.5">VaR 95% (5-min)</div>
                    <div className="text-sm font-bold font-mono text-[#FF3B5C]">
                      ₹{forecast.var_95?.toFixed(2)}
                    </div>
                  </div>

                  {/* Persistence (α+β) */}
                  <div className="rounded-lg bg-[rgba(0,0,0,0.2)] p-3 border border-[rgba(255,255,255,0.04)]">
                    <div className="text-[9px] text-[#4A5568] uppercase tracking-wide mb-1.5">Persistence α+β</div>
                    <div className="text-sm font-bold font-mono text-[#E8EAED]">
                      {forecast.persistence?.toFixed(3)}
                    </div>
                  </div>

                </div>
              ) : null}

              {/* Bottom footnote */}
              {forecast && (
                <div className="flex items-center justify-between mt-3 text-[9px] text-[#4A5568] font-mono">
                  <span>
                    ω={forecast.omega?.toFixed(5)} · α={forecast.alpha?.toFixed(3)} · β={forecast.beta?.toFixed(3)}
                  </span>
                  <span>
                    Half-life {forecast.half_life < 1000 ? `${forecast.half_life?.toFixed(1)} bars` : '∞'}
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

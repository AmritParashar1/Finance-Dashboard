'use client';
import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Activity, Zap, BarChart2, TrendingUp, TrendingDown } from 'lucide-react';
import { useDashboardStore } from '@/lib/store';

function FearGreedGauge({ score, label, color }: { score: number; label: string; color: string }) {
  const rotation = -135 + (score / 100) * 270;

  const zones = [
    { label: 'Extreme Fear', color: '#FF2D55', from: -135, to: -81 },
    { label: 'Fear', color: '#FF6B35', from: -81, to: -27 },
    { label: 'Neutral', color: '#FFB800', from: -27, to: 27 },
    { label: 'Greed', color: '#00D68F', from: 27, to: 81 },
    { label: 'Extreme Greed', color: '#00FF88', from: 81, to: 135 },
  ];

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-52 h-28 overflow-hidden">
        <svg viewBox="0 0 200 110" className="w-full h-full">
          {/* Background arc zones */}
          {zones.map((z, i) => {
            const startAngle = z.from + 90;
            const endAngle = z.to + 90;
            const r = 80;
            const cx = 100, cy = 100;
            const toRad = (d: number) => (d * Math.PI) / 180;
            const x1 = cx + r * Math.cos(toRad(startAngle));
            const y1 = cy + r * Math.sin(toRad(startAngle));
            const x2 = cx + r * Math.cos(toRad(endAngle));
            const y2 = cy + r * Math.sin(toRad(endAngle));
            return (
              <path
                key={i}
                d={`M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`}
                fill={z.color}
                opacity={0.25}
              />
            );
          })}
          {/* Gauge arc */}
          <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="12" strokeLinecap="round" />

          {/* Needle */}
          <motion.line
            x1="100" y1="100"
            x2="100" y2="28"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            style={{ transformOrigin: '100px 100px' }}
            animate={{ rotate: rotation }}
            transition={{ type: 'spring', stiffness: 60, damping: 15 }}
          />
          <circle cx="100" cy="100" r="5" fill={color} />
          <circle cx="100" cy="100" r="2.5" fill="#080A0E" />

          {/* Labels */}
          <text x="10" y="108" fontSize="7" fill="#FF2D55" textAnchor="middle">Fear</text>
          <text x="190" y="108" fontSize="7" fill="#00D68F" textAnchor="middle">Greed</text>
        </svg>
      </div>

      <div className="text-center mt-1">
        <div className="text-3xl font-bold font-mono tabular-nums" style={{ color }}>
          {score}
        </div>
        <div className="text-sm font-semibold mt-0.5" style={{ color }}>{label}</div>
      </div>
    </div>
  );
}

export default function SentimentEngine() {
  const { sentiment, sectors, breadth, indices } = useDashboardStore();

  const pulseItems = useMemo(() => {
    const nifty = indices['NIFTY 50'];
    const vix = indices['INDIA VIX'];
    return [
      {
        label: 'NIFTY Trend',
        value: nifty?.pChange >= 0 ? 'Uptrend' : 'Downtrend',
        color: nifty?.pChange >= 0 ? '#00D68F' : '#FF3B5C',
        icon: nifty?.pChange >= 0 ? TrendingUp : TrendingDown,
      },
      {
        label: 'VIX Level',
        value: sentiment.vix < 15 ? 'Low Volatility' : sentiment.vix < 20 ? 'Moderate' : 'High Risk',
        color: sentiment.vix < 15 ? '#00D68F' : sentiment.vix < 20 ? '#FFB800' : '#FF3B5C',
        icon: Zap,
      },
      {
        label: 'Breadth',
        value: breadth.advancing > breadth.declining ? 'Positive' : 'Negative',
        color: breadth.advancing > breadth.declining ? '#00D68F' : '#FF3B5C',
        icon: BarChart2,
      },
    ];
  }, [sentiment, breadth, indices]);

  return (
    <div className="glass-card p-5 space-y-5">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-[rgba(74,158,255,0.15)] flex items-center justify-center">
          <Activity size={14} className="text-[#4A9EFF]" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-[#E8EAED]">Market Sentiment</h2>
          <p className="text-[10px] text-[#4A5568]">Fear / Greed Index · Realtime Pulse</p>
        </div>
      </div>

      {/* Gauge */}
      <div className="flex justify-center">
        <FearGreedGauge
          score={sentiment.score}
          label={sentiment.label}
          color={sentiment.color}
        />
      </div>

      {/* Pulse indicators */}
      <div className="grid grid-cols-3 gap-2">
        {pulseItems.map(({ label, value, color, icon: Icon }) => (
          <div key={label} className="p-3 bg-[rgba(255,255,255,0.03)] rounded-lg border border-[rgba(255,255,255,0.05)] text-center">
            <Icon size={14} className="mx-auto mb-1" style={{ color }} />
            <div className="text-[10px] text-[#4A5568] mb-0.5">{label}</div>
            <div className="text-xs font-semibold" style={{ color }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Sector Momentum Bars */}
      <div>
        <div className="text-[10px] text-[#4A5568] uppercase tracking-wider mb-2">Sector Momentum</div>
        <div className="space-y-2">
          {sectors.slice(0, 6).map((s) => (
            <div key={s.sector} className="flex items-center gap-2">
              <span className="text-[10px] text-[#8B95A3] w-20 truncate">{s.sector}</span>
              <div className="flex-1 flex items-center gap-1">
                <div className="flex-1 h-1.5 bg-[rgba(255,255,255,0.04)] rounded-full overflow-hidden">
                  <motion.div
                    animate={{ width: `${Math.min(100, Math.abs(s.pChange) * 20)}%` }}
                    transition={{ duration: 0.5 }}
                    className="h-full rounded-full"
                    style={{ background: s.pChange >= 0 ? '#00D68F' : '#FF3B5C' }}
                  />
                </div>
              </div>
              <span className={`text-[10px] font-mono w-12 text-right ${s.pChange >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
                {s.pChange >= 0 ? '+' : ''}{s.pChange.toFixed(2)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Bullish/Bearish Ratio */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] text-[#4A5568] uppercase tracking-wider">Bull / Bear Ratio</span>
          <span className="text-[10px] font-mono text-[#8B95A3]">
            {breadth.advancing}:{breadth.declining}
          </span>
        </div>
        <div className="flex gap-0.5 h-2 rounded-full overflow-hidden">
          <motion.div
            animate={{ width: `${(breadth.advancing / Math.max(1, breadth.total)) * 100}%` }}
            transition={{ duration: 0.7 }}
            className="h-full rounded-l-full bg-[#00D68F]"
          />
          <motion.div
            animate={{ width: `${(breadth.declining / Math.max(1, breadth.total)) * 100}%` }}
            transition={{ duration: 0.7 }}
            className="h-full rounded-r-full bg-[#FF3B5C]"
          />
        </div>
        <div className="flex justify-between text-[9px] mt-1">
          <span className="text-[#00D68F]">● Bullish {((breadth.advancing / Math.max(1, breadth.total)) * 100).toFixed(0)}%</span>
          <span className="text-[#FF3B5C]">Bearish {((breadth.declining / Math.max(1, breadth.total)) * 100).toFixed(0)}% ●</span>
        </div>
      </div>
    </div>
  );
}

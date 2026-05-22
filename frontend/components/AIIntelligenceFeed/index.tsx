'use client';
import { useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, TrendingUp, TrendingDown, Zap, BarChart2, Activity, Clock, ChevronRight } from 'lucide-react';
import { useDashboardStore, AIInsight } from '@/lib/store';

const TYPE_CONFIG = {
  BULLISH: { label: 'Bullish', color: '#00D68F', bg: 'rgba(0,214,143,0.1)', border: 'rgba(0,214,143,0.2)', icon: TrendingUp, className: 'bullish' },
  BEARISH: { label: 'Bearish', color: '#FF3B5C', bg: 'rgba(255,59,92,0.1)', border: 'rgba(255,59,92,0.2)', icon: TrendingDown, className: 'bearish' },
  NEUTRAL: { label: 'Neutral', color: '#FFB800', bg: 'rgba(255,184,0,0.1)', border: 'rgba(255,184,0,0.2)', icon: Activity, className: 'neutral' },
  ALERT: { label: 'Alert', color: '#4A9EFF', bg: 'rgba(74,158,255,0.1)', border: 'rgba(74,158,255,0.2)', icon: Zap, className: 'alert' },
};

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  Volume: BarChart2,
  Momentum: TrendingUp,
  Sector: Activity,
  Technical: BarChart2,
  Breadth: Activity,
  Volatility: Zap,
  Market: Brain,
};

function timeAgo(ts: string) {
  const diff = Date.now() - new Date(ts).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

function ConfidenceBar({ value }: { value: number }) {
  const color = value >= 80 ? '#00D68F' : value >= 65 ? '#FFB800' : '#FF6B35';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1 bg-[rgba(255,255,255,0.06)] rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="h-full rounded-full"
          style={{ background: color }}
        />
      </div>
      <span className="text-[10px] font-mono text-[#8B95A3]">{value}%</span>
    </div>
  );
}

function InsightCard({ insight }: { insight: AIInsight }) {
  const cfg = TYPE_CONFIG[insight.type] || TYPE_CONFIG.NEUTRAL;
  const Icon = cfg.icon;
  const CatIcon = CATEGORY_ICONS[insight.category] || Brain;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 30, scale: 0.97 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className={`insight-card ${cfg.className} mb-3`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-start gap-2 flex-1">
          <div className="w-6 h-6 rounded-md flex items-center justify-center mt-0.5 shrink-0" style={{ background: cfg.bg }}>
            <Icon size={12} style={{ color: cfg.color }} />
          </div>
          <p className="text-sm text-[#E8EAED] leading-snug font-medium">{insight.text}</p>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span
            className="badge"
            style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}` }}
          >
            {cfg.label}
          </span>
        </div>
      </div>

      {/* Confidence */}
      <div className="mb-2">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] text-[#4A5568] uppercase tracking-wider">Confidence</span>
        </div>
        <ConfidenceBar value={insight.confidence} />
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1">
            <CatIcon size={10} className="text-[#4A5568]" />
            <span className="text-[10px] text-[#4A5568]">{insight.category}</span>
          </div>
          {insight.affectedAssets.slice(0, 3).map((a) => (
            <span key={a} className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-[rgba(255,255,255,0.05)] text-[#8B95A3]">
              {a}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-1 text-[10px] text-[#4A5568]">
          <Clock size={9} />
          <span>{timeAgo(insight.timestamp)}</span>
          {insight.source === 'gemini' && (
            <span className="ml-1 px-1 py-0.5 rounded bg-[rgba(168,85,247,0.15)] text-[#A855F7] text-[9px] font-semibold">AI</span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

const FILTERS = ['ALL', 'BULLISH', 'BEARISH', 'ALERT'] as const;

export default function AIIntelligenceFeed() {
  const { insights, insightFilter, setInsightFilter, wsConnected } = useDashboardStore();
  const endRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    if (insightFilter === 'ALL') return insights;
    return insights.filter((i) => i.type === insightFilter);
  }, [insights, insightFilter]);

  return (
    <div className="glass-card flex flex-col h-full" style={{ minHeight: 600 }}>
      {/* Terminal Header */}
      <div className="p-4 border-b border-[rgba(255,255,255,0.06)]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[rgba(168,85,247,0.15)] flex items-center justify-center">
              <Brain size={16} className="text-[#A855F7]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#E8EAED]">AI Intelligence Feed</h2>
              <div className="flex items-center gap-1.5">
                <div className={`w-1.5 h-1.5 rounded-full ${wsConnected ? 'pulse-dot bg-[#00D68F]' : 'bg-[#4A5568]'}`} />
                <span className="text-[10px] text-[#4A5568]">
                  {wsConnected ? 'LIVE · Gemini Powered' : 'Connecting...'}
                </span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-[#4A5568]">{filtered.length} insights</div>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setInsightFilter(f)}
              className={`px-3 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wider transition-all ${
                insightFilter === f
                  ? 'bg-[rgba(74,158,255,0.15)] text-[#4A9EFF] border border-[rgba(74,158,255,0.3)]'
                  : 'text-[#4A5568] hover:text-[#8B95A3]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Feed */}
      <div className="flex-1 p-4 scroll-panel" style={{ maxHeight: 520 }}>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Brain size={32} className="text-[#1E2530]" />
            <p className="text-sm text-[#4A5568]">Analyzing market patterns...</p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {filtered.map((insight) => (
              <InsightCard key={insight.id} insight={insight} />
            ))}
          </AnimatePresence>
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}

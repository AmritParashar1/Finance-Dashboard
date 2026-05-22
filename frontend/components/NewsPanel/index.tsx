'use client';
import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Newspaper, TrendingUp, TrendingDown, Minus, ExternalLink, Clock } from 'lucide-react';
import { useDashboardStore } from '@/lib/store';
import axios from 'axios';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const SENTIMENT_CONFIG = {
  POSITIVE: { color: '#00D68F', bg: 'rgba(0,214,143,0.1)', border: 'rgba(0,214,143,0.2)', icon: TrendingUp, label: 'Positive' },
  NEGATIVE: { color: '#FF3B5C', bg: 'rgba(255,59,92,0.1)', border: 'rgba(255,59,92,0.2)', icon: TrendingDown, label: 'Negative' },
  NEUTRAL: { color: '#FFB800', bg: 'rgba(255,184,0,0.1)', border: 'rgba(255,184,0,0.2)', icon: Minus, label: 'Neutral' },
};

const IMPACT_COLOR: Record<string, string> = {
  HIGH: '#FF3B5C',
  MEDIUM: '#FFB800',
  LOW: '#00D68F',
};

export default function NewsPanel() {
  const { news, setNews } = useDashboardStore();

  useEffect(() => {
    axios.get(`${API}/api/news`)
      .then(res => setNews(res.data.data || []))
      .catch(() => {});
  }, []);

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-[rgba(255,184,0,0.15)] flex items-center justify-center">
          <Newspaper size={14} className="text-[#FFB800]" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-[#E8EAED]">Market News · AI Summaries</h2>
          <p className="text-[10px] text-[#4A5568]">Moneycontrol · ET · LiveMint · Business Standard</p>
        </div>
      </div>

      <div className="space-y-3 scroll-panel" style={{ maxHeight: 580 }}>
        {news.map((item, i) => {
          const sentiment = SENTIMENT_CONFIG[item.sentiment as keyof typeof SENTIMENT_CONFIG] || SENTIMENT_CONFIG.NEUTRAL;
          const SIcon = sentiment.icon;
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="p-4 bg-[rgba(255,255,255,0.03)] rounded-xl border border-[rgba(255,255,255,0.05)] hover:border-[rgba(255,255,255,0.09)] transition-colors"
            >
              {/* Header */}
              <div className="flex items-start gap-2 justify-between mb-2">
                <h3 className="text-xs font-semibold text-[#E8EAED] leading-snug flex-1">{item.title}</h3>
                <ExternalLink size={10} className="text-[#4A5568] shrink-0 mt-0.5 cursor-pointer hover:text-[#8B95A3]" />
              </div>

              {/* Metadata */}
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span className="text-[9px] text-[#4A5568] font-semibold uppercase">{item.source}</span>
                <span className="text-[#1E2530]">·</span>
                <div className="flex items-center gap-1">
                  <Clock size={8} className="text-[#4A5568]" />
                  <span className="text-[9px] text-[#4A5568]">{item.time}</span>
                </div>
                <span className="text-[#1E2530]">·</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold" style={{ background: sentiment.bg, color: sentiment.color }}>
                  {sentiment.label}
                </span>
                <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold" style={{ color: IMPACT_COLOR[item.marketImpact], background: `${IMPACT_COLOR[item.marketImpact]}15` }}>
                  {item.marketImpact} Impact
                </span>
              </div>

              {/* AI Summary */}
              <div className="flex items-start gap-2 mb-2 p-2 bg-[rgba(168,85,247,0.06)] rounded-lg border border-[rgba(168,85,247,0.1)]">
                <span className="text-[9px] font-bold text-[#A855F7] shrink-0">AI</span>
                <p className="text-[10px] text-[#8B95A3] leading-relaxed">{item.aiSummary}</p>
              </div>

              {/* Impacted Stocks */}
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[9px] text-[#4A5568]">Affects:</span>
                {item.impactedStocks.map(sym => (
                  <span key={sym} className="text-[9px] px-1.5 py-0.5 rounded font-mono bg-[rgba(255,255,255,0.05)] text-[#8B95A3]">
                    {sym}
                  </span>
                ))}
              </div>

              {/* Sentiment bar */}
              <div className="mt-2 flex items-center gap-2">
                <span className="text-[9px] text-[#4A5568]">Sentiment</span>
                <div className="flex-1 h-1 bg-[rgba(255,255,255,0.04)] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${item.sentimentScore}%`, background: sentiment.color }}
                  />
                </div>
                <span className="text-[9px] font-mono" style={{ color: sentiment.color }}>{item.sentimentScore}%</span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

'use client';
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useDashboardStore } from '@/lib/store';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';
import CommandPalette from '@/components/CommandPalette';
import MarketOverview from '@/components/MarketOverview';
import AIIntelligenceFeed from '@/components/AIIntelligenceFeed';
import StockExplorer from '@/components/StockExplorer';
import SectorHeatmap from '@/components/SectorHeatmap';
import PortfolioSimulator from '@/components/PortfolioSimulator';
import SentimentEngine from '@/components/SentimentEngine';
import NewsPanel from '@/components/NewsPanel';

const SECTION_META: Record<string, { title: string; subtitle: string }> = {
  overview:  { title: 'Market Overview',       subtitle: 'Real-time NSE indices, breadth, and top movers' },
  ai:        { title: 'AI Intelligence Feed',  subtitle: 'Gemini-powered market observations' },
  explorer:  { title: 'Stock Explorer',        subtitle: 'Candlestick charts with technical indicators' },
  heatmap:   { title: 'Sector Heatmap',        subtitle: 'Real-time sector performance visualization' },
  portfolio: { title: 'Portfolio Simulator',   subtitle: 'Virtual trading with ₹10L starting capital' },
  sentiment: { title: 'Market Sentiment',      subtitle: 'Fear/Greed index and market pulse' },
  news:      { title: 'News & AI Summaries',   subtitle: 'AI-curated financial news with sentiment scores' },
};

function SectionContent({ section }: { section: string }) {
  switch (section) {
    case 'overview':  return <MarketOverview />;
    case 'ai':        return (
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <AIIntelligenceFeed />
        <SentimentEngine />
      </div>
    );
    case 'explorer':  return <StockExplorer />;
    case 'heatmap':   return <SectorHeatmap />;
    case 'portfolio': return <PortfolioSimulator />;
    case 'sentiment': return <SentimentEngine />;
    case 'news':      return <NewsPanel />;
    default:          return <MarketOverview />;
  }
}

export default function Dashboard() {
  useWebSocket();
  const { activeSection } = useDashboardStore();
  const meta = SECTION_META[activeSection] || SECTION_META.overview;

  return (
    <div className="min-h-screen bg-[#080A0E]">
      {/* Fixed sidebar */}
      <Sidebar />

      {/* Fixed topbar */}
      <Topbar />

      {/* Command palette */}
      <CommandPalette />

      {/* Main content */}
      <main className="pl-[220px] pt-12 min-h-screen">
        <div className="p-6 max-w-[1600px]">
          {/* Section header */}
          <div className="mb-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <h1 className="text-xl font-bold text-[#E8EAED]">{meta.title}</h1>
                <p className="text-[12px] text-[#4A5568] mt-0.5">{meta.subtitle}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Section content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <SectionContent section={activeSection} />
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Background gradient orbs */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden -z-10">
        <div
          className="absolute top-[-20%] left-[10%] w-[600px] h-[600px] rounded-full opacity-[0.03]"
          style={{ background: 'radial-gradient(circle, #4A9EFF 0%, transparent 70%)' }}
        />
        <div
          className="absolute bottom-[-10%] right-[5%] w-[500px] h-[500px] rounded-full opacity-[0.025]"
          style={{ background: 'radial-gradient(circle, #A855F7 0%, transparent 70%)' }}
        />
      </div>
    </div>
  );
}

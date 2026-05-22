'use client';
import { motion } from 'framer-motion';
import {
  Activity, BarChart2, Zap, TrendingUp, Newspaper, DollarSign,
  Map, Command, Wifi, WifiOff
} from 'lucide-react';
import { useDashboardStore } from '@/lib/store';

const NAV_ITEMS = [
  { id: 'overview',   label: 'Market Overview',   icon: Activity,   color: '#4A9EFF' },
  { id: 'ai',         label: 'AI Intelligence',    icon: Zap,        color: '#A855F7' },
  { id: 'explorer',   label: 'Stock Explorer',     icon: BarChart2,  color: '#00D68F' },
  { id: 'heatmap',    label: 'Sector Heatmap',     icon: Map,        color: '#FFB800' },
  { id: 'portfolio',  label: 'Portfolio',          icon: DollarSign, color: '#00B8D9' },
  { id: 'sentiment',  label: 'Sentiment',          icon: TrendingUp, color: '#FF6B35' },
  { id: 'news',       label: 'News & AI',          icon: Newspaper,  color: '#FFB800' },
];

export default function Sidebar() {
  const { activeSection, setActiveSection, wsConnected, setCmdOpen, indices } = useDashboardStore();
  const nifty = indices['NIFTY 50'];

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[220px] bg-[#0D1017] border-r border-[rgba(255,255,255,0.05)] flex flex-col z-40">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-[rgba(255,255,255,0.05)]">
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#4A9EFF] to-[#A855F7] flex items-center justify-center">
            <Activity size={14} className="text-white" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#E8EAED] leading-none">NSE Intelligence</div>
            <div className="text-[9px] text-[#4A5568] mt-0.5">AI-Powered Analytics</div>
          </div>
        </div>
        {/* Live NIFTY mini ticker */}
        {nifty && (
          <div className="mt-3 px-2 py-1.5 bg-[rgba(255,255,255,0.03)] rounded-lg border border-[rgba(255,255,255,0.05)]">
            <div className="text-[9px] text-[#4A5568] uppercase tracking-wider">NIFTY 50</div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-[#E8EAED]">
                {nifty.value?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
              <span className={`text-[9px] font-mono font-semibold ${nifty.pChange >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
                {nifty.pChange >= 0 ? '+' : ''}{nifty.pChange?.toFixed(2)}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <div className="text-[9px] text-[#4A5568] uppercase tracking-wider px-2 mb-2">Dashboard</div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className={`sidebar-item w-full ${isActive ? 'active' : ''}`}
              style={isActive ? { borderColor: `${item.color}30`, background: `${item.color}15`, color: item.color } : {}}
            >
              <Icon size={14} style={{ color: isActive ? item.color : undefined }} />
              <span>{item.label}</span>
              {isActive && (
                <motion.div
                  layoutId="sidebar-indicator"
                  className="ml-auto w-1.5 h-1.5 rounded-full"
                  style={{ background: item.color }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="px-3 py-4 border-t border-[rgba(255,255,255,0.05)] space-y-2">
        {/* Command Palette hint */}
        <button
          onClick={() => setCmdOpen(true)}
          className="w-full flex items-center gap-2 px-3 py-2 bg-[rgba(255,255,255,0.03)] hover:bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.05)] rounded-lg transition-colors"
        >
          <Command size={12} className="text-[#4A5568]" />
          <span className="text-[10px] text-[#4A5568] flex-1 text-left">Command Palette</span>
          <kbd className="text-[9px] font-mono text-[#4A5568] bg-[rgba(255,255,255,0.06)] px-1 rounded">⌘K</kbd>
        </button>

        {/* Connection status */}
        <div className="flex items-center gap-2 px-2">
          {wsConnected ? (
            <>
              <div className="relative">
                <div className="w-2 h-2 rounded-full bg-[#00D68F] pulse-dot" />
                <div className="absolute inset-0 w-2 h-2 rounded-full bg-[#00D68F] pulse-ring" />
              </div>
              <span className="text-[9px] text-[#00D68F]">Live · NSE Connected</span>
            </>
          ) : (
            <>
              <WifiOff size={10} className="text-[#4A5568]" />
              <span className="text-[9px] text-[#4A5568]">Connecting...</span>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}

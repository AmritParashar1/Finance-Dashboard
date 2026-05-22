'use client';
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useDashboardStore, SectorPerf } from '@/lib/store';

const SECTOR_CONFIG: Record<string, { color: string; size: number }> = {
  'IT': { color: '#4A9EFF', size: 2 },
  'Banking': { color: '#A855F7', size: 2 },
  'Financial Services': { color: '#00B8D9', size: 1.5 },
  'Energy': { color: '#FFB800', size: 1.5 },
  'FMCG': { color: '#FF6B35', size: 1 },
  'Pharma': { color: '#00D68F', size: 1 },
  'Auto': { color: '#F59E0B', size: 1 },
  'Metals': { color: '#8B5CF6', size: 1 },
  'Conglomerate': { color: '#EC4899', size: 1 },
};

function getHeatColor(pChange: number): string {
  const clamped = Math.max(-3, Math.min(3, pChange));
  if (clamped > 0) {
    const intensity = clamped / 3;
    const r = Math.round(0 + (0) * intensity);
    const g = Math.round(50 + (164) * intensity);
    const b = Math.round(50 + (93) * intensity);
    return `rgba(${r},${g},${b},${0.4 + intensity * 0.5})`;
  } else {
    const intensity = Math.abs(clamped) / 3;
    const r = Math.round(100 + (155) * intensity);
    const g = Math.round(30 + 0 * intensity);
    const b = Math.round(50 + 0 * intensity);
    return `rgba(${r},${g},${b},${0.4 + intensity * 0.5})`;
  }
}

function SectorCell({ sector, onHover }: { sector: SectorPerf; onHover: (s: SectorPerf | null) => void }) {
  const cfg = SECTOR_CONFIG[sector.sector] || { color: '#8B95A3', size: 1 };
  const bgColor = getHeatColor(sector.pChange);
  const isPositive = sector.pChange >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="heatmap-cell relative"
      style={{
        background: bgColor,
        border: `1px solid ${isPositive ? 'rgba(0,214,143,0.2)' : 'rgba(255,59,92,0.2)'}`,
        gridRow: `span ${cfg.size}`,
        gridColumn: `span ${cfg.size}`,
        minHeight: 80 * cfg.size,
      }}
      onMouseEnter={() => onHover(sector)}
      onMouseLeave={() => onHover(null)}
    >
      <div className="flex flex-col items-center justify-center h-full gap-1 p-2">
        <span className="text-xs font-bold text-white text-center leading-tight">{sector.sector}</span>
        <span className={`text-lg font-mono font-bold ${isPositive ? 'text-[#00FF88]' : 'text-[#FF6B7A]'}`}>
          {isPositive ? '+' : ''}{sector.pChange.toFixed(2)}%
        </span>
        <span className="text-[9px] text-white/50">{sector.count} stocks</span>
      </div>
    </motion.div>
  );
}

export default function SectorHeatmap() {
  const { sectors } = useDashboardStore();
  const [hoveredSector, setHoveredSector] = useState<SectorPerf | null>(null);

  const sorted = useMemo(() => [...sectors].sort((a, b) => b.pChange - a.pChange), [sectors]);

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-[#E8EAED]">Sector Heatmap</h2>
          <p className="text-[10px] text-[#4A5568]">Real-time sector performance · Color = intensity</p>
        </div>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm bg-[rgba(0,214,143,0.7)]" />
            <span className="text-[#4A5568]">Bullish</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm bg-[rgba(255,59,92,0.7)]" />
            <span className="text-[#4A5568]">Bearish</span>
          </span>
        </div>
      </div>

      {/* Hover tooltip */}
      {hoveredSector && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3 bg-[#1A2234] border border-[rgba(255,255,255,0.1)] rounded-lg"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-[#E8EAED]">{hoveredSector.sector}</span>
            <span className={`text-sm font-mono font-bold ${hoveredSector.pChange >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
              {hoveredSector.pChange >= 0 ? '+' : ''}{hoveredSector.pChange.toFixed(2)}%
            </span>
          </div>
          <div className="flex gap-1 flex-wrap">
            {hoveredSector.stocks.map(s => (
              <span key={s} className="text-[10px] px-2 py-0.5 rounded bg-[rgba(255,255,255,0.06)] text-[#8B95A3] font-mono">{s}</span>
            ))}
          </div>
        </motion.div>
      )}

      {/* Heatmap Grid */}
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: 'repeat(6, 1fr)', gridTemplateRows: 'repeat(4, 80px)' }}
      >
        {sorted.map((sector) => (
          <SectorCell key={sector.sector} sector={sector} onHover={setHoveredSector} />
        ))}
      </div>

      {/* Sector Ranking */}
      <div className="space-y-1.5">
        <div className="text-[10px] text-[#4A5568] uppercase tracking-wider mb-2">Sector Ranking</div>
        {sorted.map((sector, i) => (
          <div key={sector.sector} className="flex items-center gap-3">
            <span className="text-[10px] text-[#4A5568] w-4 text-right font-mono">{i + 1}</span>
            <span className="text-xs text-[#8B95A3] flex-1">{sector.sector}</span>
            <div className="flex-1 h-1 bg-[rgba(255,255,255,0.04)] rounded-full overflow-hidden">
              <motion.div
                animate={{ width: `${Math.min(100, Math.abs(sector.pChange) * 20)}%` }}
                transition={{ duration: 0.5 }}
                className="h-full rounded-full"
                style={{ background: sector.pChange >= 0 ? '#00D68F' : '#FF3B5C' }}
              />
            </div>
            <span className={`text-xs font-mono w-14 text-right ${sector.pChange >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
              {sector.pChange >= 0 ? '+' : ''}{sector.pChange.toFixed(2)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

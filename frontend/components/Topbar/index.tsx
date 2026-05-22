'use client';
import { useDashboardStore } from '@/lib/store';
import { Clock, Command } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function Topbar() {
  const { wsConnected, setCmdOpen, indices } = useDashboardStore();
  const [time, setTime] = useState('');

  useEffect(() => {
    const update = () => {
      setTime(new Date().toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
      }));
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, []);

  // Market status
  const now = new Date();
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const h = ist.getHours(), m = ist.getMinutes(), d = ist.getDay();
  const isWeekend = d === 0 || d === 6;
  const isOpen = !isWeekend && (h > 9 || (h === 9 && m >= 15)) && h < 15;
  const isPreOpen = !isWeekend && h === 9 && m >= 0 && m < 15;

  const indexBar = ['NIFTY 50', 'NIFTY BANK', 'SENSEX', 'INDIA VIX'].map(k => ({
    key: k, short: k === 'NIFTY 50' ? 'NIFTY' : k === 'NIFTY BANK' ? 'BANKNIFTY' : k === 'NIFTY FIN SERVICE' ? 'FINNIFTY' : k,
    data: indices[k]
  })).filter(x => x.data);

  return (
    <header className="fixed top-0 left-[220px] right-0 h-12 bg-[#0D1017] border-b border-[rgba(255,255,255,0.05)] flex items-center px-5 gap-4 z-30">
      {/* Index mini-bar */}
      <div className="flex items-center gap-5 flex-1 overflow-hidden">
        {indexBar.map(({ key, short, data }) => (
          <div key={key} className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] text-[#4A5568] font-semibold">{short}</span>
            <span className={`text-xs font-mono font-bold tabular-nums ${data.pChange >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
              {data.value?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
            <span className={`text-[9px] font-mono ${data.pChange >= 0 ? 'text-[#00D68F]' : 'text-[#FF3B5C]'}`}>
              ({data.pChange >= 0 ? '+' : ''}{data.pChange?.toFixed(2)}%)
            </span>
          </div>
        ))}
      </div>

      {/* Right section */}
      <div className="flex items-center gap-4 shrink-0">
        {/* Market status */}
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider
          ${isOpen ? 'bg-[rgba(0,214,143,0.1)] text-[#00D68F] border border-[rgba(0,214,143,0.2)]' :
            isPreOpen ? 'bg-[rgba(255,184,0,0.1)] text-[#FFB800] border border-[rgba(255,184,0,0.2)]' :
            'bg-[rgba(255,255,255,0.04)] text-[#4A5568] border border-[rgba(255,255,255,0.06)]'}`}
        >
          <div className={`w-1.5 h-1.5 rounded-full ${isOpen ? 'bg-[#00D68F] pulse-dot' : isPreOpen ? 'bg-[#FFB800]' : 'bg-[#4A5568]'}`} />
          {isOpen ? 'NSE Open' : isPreOpen ? 'Pre-Open' : 'Market Closed'}
        </div>

        {/* Time */}
        <div className="flex items-center gap-1.5 text-[10px] text-[#4A5568] font-mono">
          <Clock size={10} />
          <span>{time} IST</span>
        </div>

        {/* Command Palette */}
        <button
          onClick={() => setCmdOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[rgba(255,255,255,0.04)] hover:bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.06)] rounded-lg transition-colors"
        >
          <Command size={10} className="text-[#4A5568]" />
          <span className="text-[10px] text-[#4A5568]">Search</span>
          <kbd className="text-[9px] font-mono text-[#4A5568] bg-[rgba(255,255,255,0.06)] px-1 rounded ml-1">⌘K</kbd>
        </button>
      </div>
    </header>
  );
}

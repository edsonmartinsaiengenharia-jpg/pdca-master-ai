
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PDCACycle } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface SidebarProps {
  onCreateNew: () => void;
  cycles: PDCACycle[];
  activeId: string | null;
  onClose?: () => void; // Prop opcional para fechar o menu no mobile
}

const Sidebar: React.FC<SidebarProps> = ({ onCreateNew, cycles, activeId, onClose }) => {
  const location = useLocation();
  const { t } = useLanguage();

  const currentDay = new Date().getDate();

  const scheduledDates = new Set();
  cycles.forEach(c => {
    c.do.forEach(a => scheduledDates.add(a.prazo));
    if (c.act.dataRevisao) scheduledDates.add(c.act.dataRevisao);
  });

  const handleNavClick = () => {
    if (onClose) onClose();
  };

  return (
    <aside className="w-full bg-slate-900 text-slate-300 flex flex-col h-full border-r border-slate-800 shrink-0">
      <div className="p-6 border-b border-slate-800 flex justify-between items-center lg:block">
        <div className="flex items-center gap-3 lg:mb-6">
          <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center text-white font-bold">P</div>
          <span className="text-white font-bold tracking-tight">PDCA MASTER</span>
        </div>
        <button 
          onClick={onClose}
          className="lg:hidden p-2 text-slate-500 hover:text-white"
        >
          <i className="fas fa-times text-xl"></i>
        </button>
      </div>

      <div className="px-6 py-4 border-b border-slate-800">
        <button 
          onClick={onCreateNew}
          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg text-sm font-bold"
        >
          <i className="fas fa-plus"></i>
          <span>{t.app.newCycle}</span>
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar">
        <Link 
          to="/"
          onClick={handleNavClick}
          className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm ${location.pathname === '/' ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
        >
          <i className="fas fa-chart-pie w-5"></i>
          <span>{t.app.dashboard}</span>
        </Link>
        
        <div className="pt-4 pb-2 px-3 text-[10px] font-semibold text-slate-500 uppercase tracking-widest">{t.app.activeCycles}</div>
        
        {cycles.length === 0 ? (
          <div className="px-3 py-2 text-xs text-slate-500 italic">{t.app.noCycles}</div>
        ) : (
          cycles.slice(0, 6).map(cycle => (
            <Link
              key={cycle.id}
              to={`/flow/${cycle.id}`}
              onClick={handleNavClick}
              className={`flex flex-col gap-1 px-3 py-2 rounded-lg transition-colors ${location.pathname.includes(cycle.id) ? 'bg-indigo-900/30 text-indigo-100' : 'hover:bg-slate-800'}`}
            >
              <span className="truncate text-xs font-medium">{cycle.titulo}</span>
              <div className="w-full bg-slate-700 h-1 rounded-full overflow-hidden">
                <div className="bg-indigo-500 h-full" style={{ width: `${cycle.progress}%` }}></div>
              </div>
            </Link>
          ))
        )}

        <div className="pt-8 pb-4 px-3 text-[10px] font-semibold text-slate-500 uppercase tracking-widest">{t.app.planning}</div>
        <div className="px-3">
          <div className="bg-slate-800/50 p-4 rounded-2xl border border-white/5">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Calendar</span>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {['D','S','T','Q','Q','S','S'].map(d => <span key={d} className="text-[8px] font-bold text-slate-600">{d}</span>)}
              {Array.from({length: 31}).map((_, i) => {
                const day = i + 1;
                const dateIso = `2025-03-${day.toString().padStart(2, '0')}`;
                const hasTask = scheduledDates.has(dateIso);
                const isToday = day === currentDay;

                return (
                  <div 
                    key={i} 
                    className={`aspect-square flex items-center justify-center text-[10px] rounded-md relative ${isToday ? 'bg-indigo-600 text-white font-bold' : hasTask ? 'text-indigo-400 font-bold' : 'text-slate-500 hover:text-white cursor-pointer'}`}
                  >
                    {day}
                    {hasTask && !isToday && <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 bg-indigo-500 rounded-full"></div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </nav>

      <div className="p-4 bg-slate-800/50 mt-auto border-t border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-bold text-white">EM</div>
          <div className="text-xs">
            <div className="font-semibold text-white">Engenharia Master</div>
            <div className="text-slate-500 text-[10px]">Premium</div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;

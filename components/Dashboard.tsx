
import React from 'react';
import { Link } from 'react-router-dom';
import { PDCACycle } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useLanguage } from '../contexts/LanguageContext';

interface DashboardProps {
  cycles: PDCACycle[];
  onDelete: (id: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ cycles, onDelete }) => {
  const { t } = useLanguage();

  const stats = [
    { label: t.dashboard.total, value: cycles.length, icon: 'fa-list-check', color: 'bg-blue-500' },
    { label: t.phases.PLAN, value: cycles.filter(c => c.faseAtual === 'PLAN').length, icon: 'fa-pencil', color: 'bg-amber-500' },
    { label: t.phases.DO, value: cycles.filter(c => c.faseAtual === 'DO').length, icon: 'fa-bolt', color: 'bg-emerald-500' },
    { label: `${t.phases.CHECK}/${t.phases.ACT}`, value: cycles.filter(c => ['CHECK', 'ACT'].includes(c.faseAtual)).length, icon: 'fa-check-double', color: 'bg-indigo-500' },
  ];

  const chartData = [
    { name: t.phases.PLAN, value: cycles.filter(c => c.faseAtual === 'PLAN').length },
    { name: t.phases.DO, value: cycles.filter(c => c.faseAtual === 'DO').length },
    { name: t.phases.CHECK, value: cycles.filter(c => c.faseAtual === 'CHECK').length },
    { name: t.phases.ACT, value: cycles.filter(c => c.faseAtual === 'ACT').length },
  ];

  const COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#6366f1'];

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-700">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6">
        {stats.map((s, i) => (
          <div key={i} className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
            <div className={`w-8 h-8 sm:w-12 sm:h-12 ${s.color} rounded-xl flex items-center justify-center text-white text-sm sm:text-xl`}>
              <i className={`fas ${s.icon}`}></i>
            </div>
            <div>
              <p className="text-slate-500 text-[10px] sm:text-sm font-medium">{s.label}</p>
              <p className="text-base sm:text-2xl font-bold text-slate-800">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-sm sm:text-lg font-bold text-slate-800 mb-4 sm:mb-6">{t.dashboard.distribution}</h3>
          <div className="h-48 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{ borderRadius: '12px', border: 'none', fontSize: '12px' }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-sm sm:text-lg font-bold text-slate-800 mb-4 sm:mb-6">{t.dashboard.lastCycles}</h3>
          <div className="space-y-3">
            {cycles.length === 0 ? (
              <p className="text-center py-10 text-slate-400 text-sm italic">{t.dashboard.empty}</p>
            ) : (
              cycles.slice(0, 5).map(cycle => (
                <div key={cycle.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-xs shrink-0">
                      {cycle.titulo.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-slate-800 text-xs truncate">{cycle.titulo}</h4>
                      <p className="text-[10px] text-slate-500">{cycle.progress}% • {cycle.faseAtual}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Link to={`/flow/${cycle.id}`} className="p-2 text-indigo-600">
                      <i className="fas fa-chevron-right"></i>
                    </Link>
                    <button onClick={() => onDelete(cycle.id)} className="p-2 text-rose-500">
                      <i className="fas fa-trash"></i>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

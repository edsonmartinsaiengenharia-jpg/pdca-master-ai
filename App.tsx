
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, useNavigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import PDCAFlow from './components/PDCAFlow';
import ChatBot from './components/ChatBot';
import LiveAssistant from './components/LiveAssistant';
import { PDCACycle, PDCAFase } from './types';
import { useLanguage, Language } from './contexts/LanguageContext';

const AppContent: React.FC = () => {
  const [cycles, setCycles] = useState<PDCACycle[]>([]);
  const [activeCycleId, setActiveCycleId] = useState<string | null>(null);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const { t, language, setLanguage } = useLanguage();

  useEffect(() => {
    const saved = localStorage.getItem('pdca_cycles');
    if (saved) setCycles(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('pdca_cycles', JSON.stringify(cycles));
  }, [cycles]);

  const createNewCycle = () => {
    const newCycle: PDCACycle = {
      id: Math.random().toString(36).substr(2, 9),
      titulo: t.app.newCycle,
      dataCriacao: Date.now(),
      faseAtual: PDCAFase.PLAN,
      plan: { problema: '', contexto: '', objetivo: '', kpis: '', hipoteses: '', meta: '' },
      do: [],
      check: { resultados: '', comparacao: '', desvios: '' },
      act: { decisao: '', licoes: '', proximasAcoes: '' },
      progress: 0
    };
    setCycles([...cycles, newCycle]);
    navigate(`/flow/${newCycle.id}`);
    setIsSidebarOpen(false);
  };

  const updateCycle = (updated: PDCACycle) => {
    setCycles(prev => prev.map(c => c.id === updated.id ? updated : c));
  };

  const addCycle = (newCycle: PDCACycle) => {
    setCycles(prev => [...prev, newCycle]);
  };

  const deleteCycle = (id: string) => {
    setCycles(prev => prev.filter(c => c.id !== id));
  };

  const languages: { code: Language, flag: string, label: string }[] = [
    { code: 'pt', flag: '🇧🇷', label: 'Português' },
    { code: 'en', flag: '🇺🇸', label: 'English' },
    { code: 'es', flag: '🇪🇸', label: 'Español' }
  ];

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden relative">
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}
      <div className={`fixed inset-y-0 left-0 z-50 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:relative lg:translate-x-0 transition-transform duration-300 ease-in-out w-64`}>
        <Sidebar onCreateNew={createNewCycle} cycles={cycles} activeId={activeCycleId} onClose={() => setIsSidebarOpen(false)} />
      </div>
      <main className="flex-1 overflow-y-auto relative flex flex-col">
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-slate-200 px-4 lg:px-8 py-4 flex justify-between items-center flex-wrap gap-2">
          <div className="flex items-center gap-3">
             <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-slate-600 lg:hidden"><i className="fas fa-bars text-xl"></i></button>
             <h1 className="text-lg lg:text-xl font-bold text-slate-800">{t.app.title}</h1>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex bg-slate-100 rounded-lg p-1">
              {languages.map(lang => (
                <button 
                  key={lang.code}
                  onClick={() => setLanguage(lang.code)}
                  className={`px-2 py-1 rounded-md text-xl transition-all ${language === lang.code ? 'bg-white shadow-sm scale-110' : 'opacity-50 hover:opacity-100'}`}
                  title={lang.label}
                >
                  {lang.flag}
                </button>
              ))}
            </div>
            <button onClick={() => setIsAssistantOpen(true)} className="p-2 sm:px-6 sm:py-2 bg-indigo-600 text-white rounded-full flex items-center gap-2 transition-all shadow-lg font-bold text-sm">
              <i className="fas fa-microphone"></i>
              <span className="hidden sm:inline">{t.app.consultant}</span>
            </button>
          </div>
        </header>
        <div className="p-4 lg:p-8 max-w-6xl mx-auto w-full">
          <Routes>
            <Route path="/" element={<Dashboard cycles={cycles} onDelete={deleteCycle} />} />
            <Route path="/flow/:id" element={<PDCAFlow cycles={cycles} onUpdate={updateCycle} onAddCycle={addCycle} />} />
          </Routes>
        </div>
        <ChatBot />
      </main>
      {isAssistantOpen && <LiveAssistant onClose={() => setIsAssistantOpen(false)} />}
    </div>
  );
};

const App: React.FC = () => (
  <HashRouter>
    <AppContent />
  </HashRouter>
);

export default App;

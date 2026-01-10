
import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PDCACycle, PDCAFase, AIReviewResponse, DoAction } from '../types';
import { analyzePhase } from '../services/gemini';
import AIReviewer from './AIReviewer';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import ProblemCameraAssistant from './ProblemCameraAssistant';
import { useLanguage } from '../contexts/LanguageContext';

interface PDCAFlowProps {
  cycles: PDCACycle[];
  onUpdate: (cycle: PDCACycle) => void;
  onAddCycle: (cycle: PDCACycle) => void;
}

const PDCAFlow: React.FC<PDCAFlowProps> = ({ cycles, onUpdate, onAddCycle }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const cycle = useMemo(() => cycles.find(c => c.id === id), [cycles, id]);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [review, setReview] = useState<AIReviewResponse | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showCamera, setShowCamera] = useState(false);

  if (!cycle) return <div className="p-12 text-center text-slate-500">{t.flow.notFound}</div>;

  const handleFieldChange = (phase: keyof PDCACycle, field: string, value: any) => {
    const updated = { ...cycle };
    if (phase === 'plan' || phase === 'check' || phase === 'act') {
      (updated[phase] as any)[field] = value;
    }
    onUpdate(updated);
  };

  const handlePhaseNav = (fase: PDCAFase) => {
    const phases = [PDCAFase.PLAN, PDCAFase.DO, PDCAFase.CHECK, PDCAFase.ACT];
    const index = phases.indexOf(fase);
    onUpdate({ ...cycle, faseAtual: fase, progress: index * 25 });
    setReview(null);
  };

  const nextFase = () => {
    const phases = [PDCAFase.PLAN, PDCAFase.DO, PDCAFase.CHECK, PDCAFase.ACT];
    const currentIndex = phases.indexOf(cycle.faseAtual);
    if (cycle.faseAtual === PDCAFase.ACT) {
      onUpdate({ ...cycle, isCompleted: true, progress: 100 });
      setShowSuccess(true);
      return;
    }
    if (currentIndex < phases.length - 1) {
      handlePhaseNav(phases[currentIndex + 1]);
    }
  };

  const prevFase = () => {
    const phases = [PDCAFase.PLAN, PDCAFase.DO, PDCAFase.CHECK, PDCAFase.ACT];
    const currentIndex = phases.indexOf(cycle.faseAtual);
    if (currentIndex > 0) {
      handlePhaseNav(phases[currentIndex - 1]);
    }
  };

  const addAction = () => {
    const newAction: DoAction = {
      id: Math.random().toString(36).substr(2, 9),
      acao: '', entregavel: '', resultadoEsperado: '',
      motivo: '', objetivoAcao: '', beneficios: '',
      local: '', areaImpactada: '',
      dataInicio: '', prazo: '',
      responsavel: '', equipe: '', partesInteressadas: '',
      metodo: '', etapas: '', recursos: '', riscos: '',
      custoEstimado: 0, orcamentoAprovado: false, fonteRecurso: '',
      status: 'pending'
    };
    onUpdate({ ...cycle, do: [...cycle.do, newAction] });
  };

  const updateAction = (id: string, field: keyof DoAction, value: any) => {
    const updatedDo = cycle.do.map(a => a.id === id ? { ...a, [field]: value } : a);
    onUpdate({ ...cycle, do: updatedDo });
  };

  const removeAction = (id: string) => {
    onUpdate({ ...cycle, do: cycle.do.filter(a => a.id !== id) });
  };

  // --- Funções de Exportação ---
  const exportToExcel = () => {
    const wb = XLSX.utils.book_new();

    const summaryData = [
      ["Fase", "Campo", "Valor"],
      ["PLAN", "Problema", cycle.plan.problema],
      ["PLAN", "Contexto", cycle.plan.contexto],
      ["PLAN", "Objetivo", cycle.plan.objetivo],
      ["PLAN", "Meta", cycle.plan.meta],
      ["PLAN", "KPIs", cycle.plan.kpis],
      ["PLAN", "Causas/Riscos", cycle.plan.hipoteses],
      ["CHECK", "Resultados", cycle.check.resultados],
      ["CHECK", "Comparação (GAP)", cycle.check.comparacao],
      ["CHECK", "Desvios", cycle.check.desvios],
      ["ACT", "Decisão", cycle.act.decisao],
      ["ACT", "Lições", cycle.act.licoes],
      ["ACT", "Próximas Ações", cycle.act.proximasAcoes]
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "Resumo PDCA");

    const actionsData = cycle.do.map(a => ({
      "What (Ação)": a.acao,
      "Why (Motivo)": a.motivo,
      "Where (Local)": a.local,
      "When (Prazo)": a.prazo,
      "Who (Responsável)": a.responsavel,
      "How (Método)": a.metodo,
      "How Much (Custo)": a.custoEstimado,
      "Status": a.status
    }));
    const wsActions = XLSX.utils.json_to_sheet(actionsData);
    XLSX.utils.book_append_sheet(wb, wsActions, "5W2H - DO");

    XLSX.writeFile(wb, `PDCA_${cycle.titulo.replace(/\s+/g, '_')}.xlsx`);
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const margin = 10;
    let y = 15;
    const lineHeight = 7;

    const addTitle = (text: string) => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text(text, margin, y);
      y += 10;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
    };

    const addText = (label: string, text: string) => {
      const fullText = `${label}: ${text || '-'}`;
      const splitText = doc.splitTextToSize(fullText, pageWidth - (margin * 2));
      
      if (y + (splitText.length * lineHeight) > 280) {
        doc.addPage();
        y = 15;
      }
      
      doc.text(splitText, margin, y);
      y += (splitText.length * lineHeight);
    };

    doc.setFontSize(18);
    doc.text(`Relatório PDCA: ${cycle.titulo}`, margin, y);
    y += 15;

    addTitle("1. PLAN");
    addText("Problema", cycle.plan.problema);
    addText("Objetivo", cycle.plan.objetivo);
    addText("Meta", cycle.plan.meta);
    y += 5;

    addTitle("2. DO");
    cycle.do.forEach((a, i) => {
      if (y > 270) { doc.addPage(); y = 15; }
      doc.setFont("helvetica", "bold");
      doc.text(`Ação #${i+1}: ${a.acao}`, margin, y);
      y += 5;
      doc.setFont("helvetica", "normal");
      doc.text(`   Resp: ${a.responsavel} | Prazo: ${a.prazo} | Custo: R$ ${a.custoEstimado}`, margin, y);
      y += 8;
    });
    y += 5;

    addTitle("3. CHECK");
    addText("Resultados", cycle.check.resultados);
    addText("GAP", cycle.check.comparacao);
    y += 5;

    addTitle("4. ACT");
    addText("Decisão", cycle.act.decisao);
    addText("Lições", cycle.act.licoes);

    doc.save(`PDCA_${cycle.titulo.replace(/\s+/g, '_')}.pdf`);
  };

  const QuestionGuide = ({ title, questions }: { title: string, questions: string[] }) => (
    <div className="bg-slate-900 text-slate-100 p-6 rounded-3xl mb-8 shadow-xl border border-white/10">
      <h5 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-4 flex items-center gap-2">
        <i className="fas fa-clipboard-check"></i> {title}
      </h5>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
        {questions.map((q, i) => (
          <div key={i} className="flex gap-3 items-start group">
            <span className="text-indigo-500 font-bold text-xs mt-0.5">{i + 1}.</span>
            <p className="text-[11px] leading-relaxed text-slate-300 group-hover:text-white transition-colors">{q}</p>
          </div>
        ))}
      </div>
    </div>
  );

  // Perguntas dinâmicas (simplificadas para o exemplo, idealmente também viriam do contexto se necessário mudar com idioma)
  const getQuestions = (phase: PDCAFase) => {
    if (language === 'pt') {
      if (phase === PDCAFase.PLAN) return ["Qual é o problema real?", "Onde ocorre?", "Qual o impacto?", "Qual objetivo mensurável?", "Quais indicadores (KPIs)?", "Qual a meta e prazo?", "Quais as causas raiz?", "Quais os riscos?"];
      if (phase === PDCAFase.DO) return ["Ações em execução?", "Responsáveis definidos?", "Prazos cumpridos?", "Recursos suficientes?", "Mudanças no plano?", "Dificuldades encontradas?", "Ajustes necessários?"];
      if (phase === PDCAFase.CHECK) return ["Resultados medidos?", "KPIs usados?", "Meta atingida?", "Qual o gap?", "Causa eliminada?", "Efeitos colaterais?", "Evidências claras?"];
      if (phase === PDCAFase.ACT) return ["Padronizar o que funcionou?", "O que falhou?", "Ajustes definitivos?", "Problema eliminado?", "Novo ciclo?", "Lições aprendidas?", "Ações preventivas?"];
    } else if (language === 'en') {
      if (phase === PDCAFase.PLAN) return ["What is the real problem?", "Where does it happen?", "What is the impact?", "Measurable objective?", "Which KPIs?", "Target and deadline?", "Root causes?", "Risks?"];
      if (phase === PDCAFase.DO) return ["Actions executed?", "Defined responsibilities?", "Deadlines met?", "Sufficient resources?", "Changes to plan?", "Difficulties?", "Adjustments needed?"];
      if (phase === PDCAFase.CHECK) return ["Results measured?", "KPIs used?", "Target reached?", "What is the gap?", "Cause eliminated?", "Side effects?", "Clear evidence?"];
      if (phase === PDCAFase.ACT) return ["Standardize what worked?", "What failed?", "Definitive adjustments?", "Problem eliminated?", "New cycle?", "Lessons learned?", "Preventive actions?"];
    } else {
       if (phase === PDCAFase.PLAN) return ["¿Cuál es el problema real?", "¿Dónde ocurre?", "¿Cuál es el impacto?", "¿Objetivo mensurable?", "¿Qué KPIs?", "¿Meta y plazo?", "¿Causas raíz?", "¿Riesgos?"];
      if (phase === PDCAFase.DO) return ["¿Acciones en ejecución?", "¿Responsables definidos?", "¿Plazos cumplidos?", "¿Recursos suficientes?", "¿Cambios en el plan?", "¿Dificultades?", "¿Ajustes necesarios?"];
      if (phase === PDCAFase.CHECK) return ["¿Resultados medidos?", "¿KPIs usados?", "¿Meta alcanzada?", "¿Cuál es el gap?", "¿Causa eliminada?", "¿Efectos secundarios?", "¿Evidencias claras?"];
      if (phase === PDCAFase.ACT) return ["¿Estandarizar lo que funcionó?", "¿Qué falló?", "¿Ajustes definitivos?", "¿Problema eliminado?", "¿Nuevo ciclo?", "¿Lecciones aprendidas?", "¿Acciones preventivas?"];
    }
    return [];
  };

  if (showSuccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-10 animate-in fade-in zoom-in py-10">
        <div className="w-24 h-24 bg-indigo-600 text-white rounded-full flex items-center justify-center text-4xl shadow-2xl">
          <i className="fas fa-check-double"></i>
        </div>
        <div className="space-y-2">
          <h2 className="text-3xl font-extrabold text-slate-800">{t.flow.successTitle}</h2>
          <p className="text-slate-500">{t.flow.successMsg}</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 w-full max-w-lg">
          <button onClick={exportToExcel} className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl font-bold shadow-xl hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2">
            <i className="fas fa-file-excel"></i> {t.flow.exportExcel}
          </button>
          <button onClick={exportToPDF} className="flex-1 py-4 bg-rose-600 text-white rounded-2xl font-bold shadow-xl hover:bg-rose-700 transition-colors flex items-center justify-center gap-2">
            <i className="fas fa-file-pdf"></i> {t.flow.exportPDF}
          </button>
        </div>
        
        <button onClick={() => navigate('/')} className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl hover:bg-indigo-700 transition-colors">
          {t.flow.backDashboard}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 lg:space-y-8 pb-20 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <input 
          type="text" 
          value={cycle.titulo} 
          onChange={(e) => onUpdate({ ...cycle, titulo: e.target.value })}
          className="text-2xl lg:text-3xl font-bold bg-transparent border-b-2 border-transparent hover:border-slate-300 focus:border-indigo-600 outline-none py-1 w-full"
        />
        <div className="flex gap-2 shrink-0">
           <button onClick={exportToExcel} className="p-2 bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition-colors" title={t.flow.exportExcel}>
             <i className="fas fa-file-excel text-lg"></i>
           </button>
           <button onClick={exportToPDF} className="p-2 bg-rose-100 text-rose-700 rounded-lg hover:bg-rose-200 transition-colors" title={t.flow.exportPDF}>
             <i className="fas fa-file-pdf text-lg"></i>
           </button>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-4 no-scrollbar">
        {[PDCAFase.PLAN, PDCAFase.DO, PDCAFase.CHECK, PDCAFase.ACT].map((f, i) => (
          <React.Fragment key={f}>
            <button 
              onClick={() => handlePhaseNav(f)}
              className={`px-6 py-2 rounded-full font-bold text-xs transition-all flex items-center gap-2 shrink-0 ${cycle.faseAtual === f ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'}`}
            >
              <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">{i+1}</span>
              {t.phases[f]}
            </button>
            {i < 3 && <div className="w-6 h-0.5 bg-slate-200 shrink-0"></div>}
          </React.Fragment>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-4 sm:p-8 space-y-6">
            
            {cycle.faseAtual === PDCAFase.PLAN && (
              <>
                <QuestionGuide title={t.flow.plan.title} questions={getQuestions(PDCAFase.PLAN)} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="sm:col-span-2 space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t.flow.plan.problem}</label>
                      <button 
                        onClick={() => setShowCamera(true)}
                        className="px-3 py-1 bg-indigo-100 text-indigo-700 text-[10px] font-bold rounded-full hover:bg-indigo-200 transition-colors flex items-center gap-1.5"
                      >
                        <i className="fas fa-camera"></i>
                        <span>{t.flow.cameraBtn}</span>
                      </button>
                    </div>
                    <textarea value={cycle.plan.problema} onChange={(e) => handleFieldChange('plan', 'problema', e.target.value)} className="w-full h-28 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                  </div>
                  <div className="sm:col-span-2 space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t.flow.plan.context}</label>
                    <textarea value={cycle.plan.contexto} onChange={(e) => handleFieldChange('plan', 'contexto', e.target.value)} className="w-full h-24 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm outline-none" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t.flow.plan.objective}</label>
                    <input type="text" value={cycle.plan.objetivo} onChange={(e) => handleFieldChange('plan', 'objetivo', e.target.value)} className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t.flow.plan.meta}</label>
                    <input type="text" value={cycle.plan.meta} onChange={(e) => handleFieldChange('plan', 'meta', e.target.value)} className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t.flow.plan.kpis}</label>
                    <input type="text" value={cycle.plan.kpis} onChange={(e) => handleFieldChange('plan', 'kpis', e.target.value)} className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t.flow.plan.causes}</label>
                    <input type="text" value={cycle.plan.hipoteses} onChange={(e) => handleFieldChange('plan', 'hipoteses', e.target.value)} className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm" />
                  </div>
                </div>
              </>
            )}

            {cycle.faseAtual === PDCAFase.DO && (
              <div className="space-y-6">
                <QuestionGuide title={t.flow.do.title} questions={getQuestions(PDCAFase.DO)} />
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-slate-800">{t.flow.do.subtitle}</h3>
                  <button onClick={addAction} className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-indigo-700 transition-all">
                    <i className="fas fa-plus mr-2"></i> {t.flow.do.addAction}
                  </button>
                </div>
                
                <div className="space-y-6">
                  {cycle.do.map((action, index) => (
                    <div key={action.id} className="p-6 sm:p-8 bg-slate-50 rounded-[2.5rem] border border-slate-200 space-y-6 relative group animate-in slide-in-from-right-4">
                      <button onClick={() => removeAction(action.id)} className="absolute top-6 right-6 text-slate-300 hover:text-rose-500 transition-colors">
                        <i className="fas fa-trash"></i>
                      </button>
                      
                      <div className="flex items-center gap-2 mb-4">
                        <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-[10px]">#{index + 1}</span>
                        <h4 className="font-bold text-slate-700 text-xs uppercase tracking-wider">Mapeamento 5W2H</h4>
                      </div>

                      <div className="grid grid-cols-1 gap-6">
                        {/* 1. WHAT */}
                        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                          <label className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest block border-b border-slate-100 pb-2 mb-2">{t.flow.do.what}</label>
                          <div className="space-y-3">
                            <input type="text" value={action.acao} onChange={(e) => updateAction(action.id, 'acao', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 font-bold text-sm" />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <input type="text" value={action.entregavel} onChange={(e) => updateAction(action.id, 'entregavel', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                              <input type="text" value={action.resultadoEsperado} onChange={(e) => updateAction(action.id, 'resultadoEsperado', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* 2. WHY */}
                          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                            <label className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest block border-b border-slate-100 pb-2 mb-2">{t.flow.do.why}</label>
                            <input type="text" value={action.motivo} onChange={(e) => updateAction(action.id, 'motivo', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                            <input type="text" value={action.objetivoAcao} onChange={(e) => updateAction(action.id, 'objetivoAcao', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                            <input type="text" value={action.beneficios} onChange={(e) => updateAction(action.id, 'beneficios', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                          </div>

                          {/* 3. WHERE */}
                          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                            <label className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest block border-b border-slate-100 pb-2 mb-2">{t.flow.do.where}</label>
                            <input type="text" value={action.local} onChange={(e) => updateAction(action.id, 'local', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                            <input type="text" value={action.areaImpactada} onChange={(e) => updateAction(action.id, 'areaImpactada', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* 4. WHO */}
                          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                            <label className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest block border-b border-slate-100 pb-2 mb-2">{t.flow.do.who}</label>
                            <input type="text" value={action.responsavel} onChange={(e) => updateAction(action.id, 'responsavel', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                            <input type="text" value={action.equipe} onChange={(e) => updateAction(action.id, 'equipe', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                            <input type="text" value={action.partesInteressadas} onChange={(e) => updateAction(action.id, 'partesInteressadas', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                          </div>

                          {/* 5. WHEN */}
                          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                            <label className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest block border-b border-slate-100 pb-2 mb-2">{t.flow.do.when}</label>
                            <div className="flex gap-2 items-center">
                              <span className="text-[10px] text-slate-400 w-12">Início:</span>
                              <input type="date" value={action.dataInicio} onChange={(e) => updateAction(action.id, 'dataInicio', e.target.value)} className="flex-1 p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                            </div>
                            <div className="flex gap-2 items-center">
                              <span className="text-[10px] text-slate-400 w-12">Fim:</span>
                              <input type="date" value={action.prazo} onChange={(e) => updateAction(action.id, 'prazo', e.target.value)} className="flex-1 p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* 6. HOW */}
                          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                            <label className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest block border-b border-slate-100 pb-2 mb-2">{t.flow.do.how}</label>
                            <textarea value={action.metodo} onChange={(e) => updateAction(action.id, 'metodo', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" rows={2} />
                            <input type="text" value={action.recursos} onChange={(e) => updateAction(action.id, 'recursos', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                            <input type="text" value={action.riscos} onChange={(e) => updateAction(action.id, 'riscos', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                          </div>

                          {/* 7. HOW MUCH */}
                          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                            <label className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest block border-b border-slate-100 pb-2 mb-2">{t.flow.do.howMuch}</label>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-500 font-bold">R$</span>
                              <input type="number" value={action.custoEstimado} onChange={(e) => updateAction(action.id, 'custoEstimado', parseFloat(e.target.value))} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" placeholder="0.00" />
                            </div>
                            <input type="text" value={action.fonteRecurso} onChange={(e) => updateAction(action.id, 'fonteRecurso', e.target.value)} className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" />
                            <div className="flex items-center gap-2">
                              <input type="checkbox" checked={action.orcamentoAprovado} onChange={(e) => updateAction(action.id, 'orcamentoAprovado', e.target.checked)} className="rounded text-indigo-600 focus:ring-indigo-500" />
                              <span className="text-xs text-slate-500">Orçamento Aprovado?</span>
                            </div>
                          </div>
                        </div>

                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {cycle.faseAtual === PDCAFase.CHECK && (
              <div className="space-y-6">
                <QuestionGuide title={t.flow.check.title} questions={getQuestions(PDCAFase.CHECK)} />
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">{t.flow.check.results}</label>
                    <textarea value={cycle.check.resultados} onChange={(e) => handleFieldChange('check', 'resultados', e.target.value)} className="w-full h-32 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-indigo-600" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">{t.flow.check.gap}</label>
                    <input type="text" value={cycle.check.comparacao} onChange={(e) => handleFieldChange('check', 'comparacao', e.target.value)} className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">{t.flow.check.deviations}</label>
                    <textarea value={cycle.check.desvios} onChange={(e) => handleFieldChange('check', 'desvios', e.target.value)} className="w-full h-24 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm outline-none" />
                  </div>
                </div>
              </div>
            )}

            {cycle.faseAtual === PDCAFase.ACT && (
              <div className="space-y-6">
                <QuestionGuide title={t.flow.act.title} questions={getQuestions(PDCAFase.ACT)} />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { id: 'padronizar', label: t.flow.act.standardize, icon: 'fa-certificate' },
                    { id: 'corrigir', label: t.flow.act.correct, icon: 'fa-tools' },
                    { id: 'reiniciar', label: t.flow.act.restart, icon: 'fa-redo' }
                  ].map(opt => (
                    <button 
                      key={opt.id} 
                      onClick={() => handleFieldChange('act', 'decisao', opt.id)} 
                      className={`p-6 rounded-3xl border-2 text-center transition-all flex flex-col items-center gap-2 ${cycle.act.decisao === opt.id ? 'bg-indigo-600 border-indigo-600 text-white shadow-xl' : 'bg-white border-slate-100 hover:border-indigo-100'}`}
                    >
                      <i className={`fas ${opt.icon} text-xl`}></i>
                      <h4 className="font-extrabold uppercase text-[10px]">{opt.label}</h4>
                    </button>
                  ))}
                </div>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">{t.flow.act.lessons}</label>
                    <textarea value={cycle.act.licoes} onChange={(e) => handleFieldChange('act', 'licoes', e.target.value)} className="w-full h-32 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-indigo-600" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">{t.flow.act.nextSteps}</label>
                    <textarea value={cycle.act.proximasAcoes} onChange={(e) => handleFieldChange('act', 'proximasAcoes', e.target.value)} className="w-full h-24 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm outline-none" />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="p-6 sm:p-8 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row gap-4 justify-between">
            <button onClick={prevFase} disabled={cycle.faseAtual === PDCAFase.PLAN} className="px-8 py-3 bg-white border border-slate-200 rounded-2xl font-bold disabled:opacity-30 text-xs hover:bg-slate-50 transition-colors">{t.flow.prev}</button>
            <div className="flex flex-col sm:flex-row gap-3">
              <button onClick={() => { setIsAnalyzing(true); analyzePhase(cycle.faseAtual, cycle, language).then(r => { setReview(r); setIsAnalyzing(false); }); }} className="px-6 py-3 bg-indigo-50 text-indigo-700 font-bold rounded-2xl text-xs hover:bg-indigo-100 transition-colors">
                {isAnalyzing ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-robot mr-2"></i>} {t.flow.review}
              </button>
              <button onClick={nextFase} className="px-10 py-3 bg-indigo-600 text-white font-bold rounded-2xl shadow-lg text-xs hover:bg-indigo-700 transition-all">
                {cycle.faseAtual === PDCAFase.ACT ? t.flow.finish : t.flow.next}
              </button>
            </div>
          </div>
        </div>

        <div className="w-full">
          <AIReviewer review={review} loading={isAnalyzing} fase={cycle.faseAtual} />
        </div>
      </div>
      
      {showCamera && (
        <ProblemCameraAssistant 
          onClose={() => setShowCamera(false)} 
          onConfirm={(text) => {
            handleFieldChange('plan', 'problema', (cycle.plan.problema ? cycle.plan.problema + "\n\n" : "") + text);
            setShowCamera(false);
          }} 
        />
      )}
    </div>
  );
};

export default PDCAFlow;

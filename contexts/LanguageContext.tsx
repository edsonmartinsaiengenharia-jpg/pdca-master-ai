
import React, { createContext, useState, useContext, ReactNode } from 'react';

export type Language = 'pt' | 'en' | 'es';

interface Translations {
  [key: string]: any;
}

const translations: Record<Language, Translations> = {
  pt: {
    app: {
      title: "Melhoria Contínua",
      newCycle: "Novo Ciclo",
      dashboard: "Dashboard",
      activeCycles: "Ciclos Ativos",
      noCycles: "Nenhum ciclo",
      planning: "Planejamento",
      consultant: "Consultoria",
      consultant_long: "Consultor PDCA AI",
    },
    dashboard: {
      total: "Total",
      distribution: "Distribuição",
      lastCycles: "Últimos Ciclos",
      empty: "Nenhum ciclo.",
    },
    phases: {
      PLAN: "PLAN",
      DO: "DO",
      CHECK: "CHECK",
      ACT: "ACT",
    },
    flow: {
      notFound: "Ciclo não encontrado.",
      successTitle: "Ciclo Consolidado!",
      successMsg: "Metodologia 5W2H aplicada com sucesso.",
      backDashboard: "Voltar ao Dashboard",
      prev: "Anterior",
      next: "Próxima Fase",
      finish: "Finalizar Ciclo",
      review: "Análise de Consistência de AI",
      exportExcel: "Baixar Excel",
      exportPDF: "Baixar PDF",
      cameraBtn: "IA Vision",
      plan: {
        title: "PLAN – Planejar",
        problem: "Identificação do Problema e Impacto",
        context: "Contexto e Onde Ocorre",
        objective: "Objetivo Mensurável",
        meta: "Meta e Prazo (Target)",
        kpis: "KPIs de Verificação",
        causes: "Causas Raiz e Riscos",
      },
      do: {
        title: "DO – Executar",
        subtitle: "Plano de Ação 5W2H",
        addAction: "Adicionar Ação",
        what: "1. What (O que será feito)",
        why: "2. Why (Por que)",
        where: "3. Where (Onde)",
        who: "4. Who (Quem)",
        when: "5. When (Quando)",
        how: "6. How (Como)",
        howMuch: "7. How Much (Quanto)",
      },
      check: {
        title: "CHECK – Verificar",
        results: "Resultados Obtidos",
        gap: "Comparação Meta vs Real (GAP)",
        deviations: "Efeitos Colaterais e Validação de Causa",
      },
      act: {
        title: "ACT – Agir / Padronizar",
        standardize: "Padronizar",
        correct: "Corrigir",
        restart: "Reiniciar",
        lessons: "Lições Aprendidas e Conclusão",
        nextSteps: "Ações Preventivas e Próximos Passos",
      }
    },
    ai: {
      analyzing: "Gemini AI está analisando sua estratégia...",
      ready: "Pronto para Revisão",
      readyMsg: "Clique em 'Análise de Consistência de AI' para validar seu plano com inteligência artificial.",
      feedbackTitle: "Feedback da IA",
      suggestions: "Sugestões Práticas",
      risks: "Riscos Identificados",
    },
    camera: {
      title: "IA Vision - Análise Visual",
      desc: "Aponte a câmera para o problema e descreva-o. A IA irá gerar o texto para o relatório.",
      waiting: "Aguardando análise da IA...",
      cancel: "Cancelar",
      confirm: "Inserir Descrição",
      error: "Conexão perdida.",
      init: "Iniciando câmera...",
    },
    live: {
      active: "Sessão Ativa",
      connecting: "Conectando...",
      desc: "Fale sobre seu problema e a IA ajudará a montar o PDCA.",
      waiting: "Aguardando sua fala...",
      init: "Iniciando...",
      close: "Encerrar Mentoria",
    },
    chat: {
      placeholder: "Digite sua dúvida...",
      welcome: "Olá! Sou seu especialista em PDCA. Como posso ajudar hoje?",
      error: "Erro ao conectar com o Gemini.",
    }
  },
  en: {
    app: {
      title: "Continuous Improvement",
      newCycle: "New Cycle",
      dashboard: "Dashboard",
      activeCycles: "Active Cycles",
      noCycles: "No cycles",
      planning: "Planning",
      consultant: "Consultant",
      consultant_long: "PDCA AI Consultant",
    },
    dashboard: {
      total: "Total",
      distribution: "Distribution",
      lastCycles: "Latest Cycles",
      empty: "No cycles found.",
    },
    phases: {
      PLAN: "PLAN",
      DO: "DO",
      CHECK: "CHECK",
      ACT: "ACT",
    },
    flow: {
      notFound: "Cycle not found.",
      successTitle: "Cycle Consolidated!",
      successMsg: "5W2H methodology successfully applied.",
      backDashboard: "Back to Dashboard",
      prev: "Previous",
      next: "Next Phase",
      finish: "Finish Cycle",
      review: "AI Consistency Analysis",
      exportExcel: "Download Excel",
      exportPDF: "Download PDF",
      cameraBtn: "AI Vision",
      plan: {
        title: "PLAN – Plan",
        problem: "Problem Identification & Impact",
        context: "Context & Location",
        objective: "Measurable Objective",
        meta: "Target & Deadline",
        kpis: "Verification KPIs",
        causes: "Root Causes & Risks",
      },
      do: {
        title: "DO – Do",
        subtitle: "5W2H Action Plan",
        addAction: "Add Action",
        what: "1. What (What will be done)",
        why: "2. Why (Reason)",
        where: "3. Where (Location)",
        who: "4. Who (Responsible)",
        when: "5. When (Timeline)",
        how: "6. How (Method)",
        howMuch: "7. How Much (Cost)",
      },
      check: {
        title: "CHECK – Check",
        results: "Results Obtained",
        gap: "Target vs Actual (GAP)",
        deviations: "Side Effects & Cause Validation",
      },
      act: {
        title: "ACT – Act / Standardize",
        standardize: "Standardize",
        correct: "Correct",
        restart: "Restart",
        lessons: "Lessons Learned & Conclusion",
        nextSteps: "Preventive Actions & Next Steps",
      }
    },
    ai: {
      analyzing: "Gemini AI is analyzing your strategy...",
      ready: "Ready for Review",
      readyMsg: "Click 'AI Consistency Analysis' to validate your plan with AI.",
      feedbackTitle: "AI Feedback",
      suggestions: "Practical Suggestions",
      risks: "Identified Risks",
    },
    camera: {
      title: "AI Vision - Visual Analysis",
      desc: "Point the camera at the problem and describe it. AI will generate text for the report.",
      waiting: "Waiting for AI analysis...",
      cancel: "Cancel",
      confirm: "Insert Description",
      error: "Connection lost.",
      init: "Starting camera...",
    },
    live: {
      active: "Active Session",
      connecting: "Connecting...",
      desc: "Talk about your problem and AI will help structure the PDCA.",
      waiting: "Waiting for speech...",
      init: "Starting...",
      close: "End Session",
    },
    chat: {
      placeholder: "Type your question...",
      welcome: "Hello! I'm your PDCA specialist. How can I help today?",
      error: "Error connecting to Gemini.",
    }
  },
  es: {
    app: {
      title: "Mejora Continua",
      newCycle: "Nuevo Ciclo",
      dashboard: "Panel",
      activeCycles: "Ciclos Activos",
      noCycles: "Ningún ciclo",
      planning: "Planificación",
      consultant: "Consultoría",
      consultant_long: "Consultor PDCA IA",
    },
    dashboard: {
      total: "Total",
      distribution: "Distribución",
      lastCycles: "Últimos Ciclos",
      empty: "Ningún ciclo.",
    },
    phases: {
      PLAN: "PLAN",
      DO: "HACER",
      CHECK: "VERIFICAR",
      ACT: "ACTUAR",
    },
    flow: {
      notFound: "Ciclo no encontrado.",
      successTitle: "¡Ciclo Consolidado!",
      successMsg: "Metodología 5W2H aplicada con éxito.",
      backDashboard: "Volver al Panel",
      prev: "Anterior",
      next: "Siguiente Fase",
      finish: "Finalizar Ciclo",
      review: "Análisis de Consistencia de IA",
      exportExcel: "Descargar Excel",
      exportPDF: "Descargar PDF",
      cameraBtn: "IA Visión",
      plan: {
        title: "PLAN – Planificar",
        problem: "Identificación del Problema e Impacto",
        context: "Contexto y Ubicación",
        objective: "Objetivo Mensurable",
        meta: "Meta y Plazo (Target)",
        kpis: "KPIs de Verificación",
        causes: "Causas Raíz y Riesgos",
      },
      do: {
        title: "DO – Hacer",
        subtitle: "Plan de Acción 5W2H",
        addAction: "Agregar Acción",
        what: "1. What (Qué se hará)",
        why: "2. Why (Por qué)",
        where: "3. Where (Dónde)",
        who: "4. Who (Quién)",
        when: "5. When (Cuándo)",
        how: "6. How (Cómo)",
        howMuch: "7. How Much (Cuánto)",
      },
      check: {
        title: "CHECK – Verificar",
        results: "Resultados Obtenidos",
        gap: "Comparación Meta vs Real (GAP)",
        deviations: "Efectos Secundarios y Validación de Causa",
      },
      act: {
        title: "ACT – Actuar / Estandarizar",
        standardize: "Estandarizar",
        correct: "Corregir",
        restart: "Reiniciar",
        lessons: "Lecciones Aprendidas y Conclusión",
        nextSteps: "Acciones Preventivas y Próximos Pasos",
      }
    },
    ai: {
      analyzing: "Gemini AI está analizando su estrategia...",
      ready: "Listo para Revisión",
      readyMsg: "Haga clic en 'Análisis de Consistencia de IA' para validar su plan con IA.",
      feedbackTitle: "Feedback de IA",
      suggestions: "Sugerencias Prácticas",
      risks: "Riesgos Identificados",
    },
    camera: {
      title: "IA Visión - Análisis Visual",
      desc: "Apunte la cámara al problema y descríbalo. La IA generará el texto para el informe.",
      waiting: "Esperando análisis de IA...",
      cancel: "Cancelar",
      confirm: "Insertar Descripción",
      error: "Conexión perdida.",
      init: "Iniciando cámara...",
    },
    live: {
      active: "Sesión Activa",
      connecting: "Conectando...",
      desc: "Hable sobre su problema y la IA ayudará a estructurar el PDCA.",
      waiting: "Esperando su voz...",
      init: "Iniciando...",
      close: "Finalizar Sesión",
    },
    chat: {
      placeholder: "Escriba su duda...",
      welcome: "¡Hola! Soy su especialista en PDCA. ¿Cómo puedo ayudar hoy?",
      error: "Error al conectar con Gemini.",
    }
  }
};

interface LanguageContextProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState<Language>('pt');

  const t = translations[language];

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};


export enum PDCAFase {
  PLAN = 'PLAN',
  DO = 'DO',
  CHECK = 'CHECK',
  ACT = 'ACT'
}

export interface PlanData {
  problema: string;
  contexto: string; // Novo: Onde ocorre e processo
  objetivo: string;
  kpis: string;
  hipoteses: string; // Causas e Riscos
  meta: string;
}

export interface DoAction {
  id: string;
  // What
  acao: string;
  entregavel: string;
  resultadoEsperado: string;
  // Why
  motivo: string;
  objetivoAcao: string;
  beneficios: string;
  // Where
  local: string;
  areaImpactada: string;
  // When
  dataInicio: string;
  prazo: string;
  // Who
  responsavel: string;
  equipe: string;
  partesInteressadas: string;
  // How
  metodo: string;
  etapas: string;
  recursos: string;
  riscos: string;
  // How Much
  custoEstimado: number;
  orcamentoAprovado: boolean;
  fonteRecurso: string;
  
  status: 'pending' | 'completed';
}

export interface CheckData {
  resultados: string;
  comparacao: string;
  desvios: string; // Efeitos colaterais e confirmação de causa
}

export interface ActData {
  decisao: 'padronizar' | 'corrigir' | 'reiniciar' | '';
  licoes: string;
  proximasAcoes: string; // Ações preventivas
  dataRevisao?: string;
}

export interface PDCACycle {
  id: string;
  titulo: string;
  dataCriacao: number;
  faseAtual: PDCAFase;
  plan: PlanData;
  do: DoAction[];
  check: CheckData;
  act: ActData;
  progress: number;
  isCompleted?: boolean;
}

export interface AIReviewResponse {
  score: number;
  feedback: string;
  sugestoes: string[];
  riscos?: string[];
  sugestaoRevisao?: string;
}

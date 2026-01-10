
import React from 'react';
import { AIReviewResponse, PDCAFase } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface AIReviewerProps {
  review: AIReviewResponse | null;
  loading: boolean;
  fase: PDCAFase;
}

const AIReviewer: React.FC<AIReviewerProps> = ({ review, loading, fase }) => {
  const { t } = useLanguage();

  if (loading) {
    return (
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="text-slate-500 font-medium">{t.ai.analyzing}</p>
      </div>
    );
  }

  if (!review) {
    return (
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 text-center space-y-4">
        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-300">
          <i className="fas fa-robot text-2xl"></i>
        </div>
        <h4 className="font-bold text-slate-800">{t.ai.ready}</h4>
        <p className="text-sm text-slate-500">{t.ai.readyMsg}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-300">
      <div className="p-6 bg-indigo-50 border-b border-indigo-100 flex items-center justify-between">
        <h4 className="font-bold text-indigo-900 flex items-center gap-2">
          <i className="fas fa-brain"></i>
          {t.ai.feedbackTitle}
        </h4>
        <div className="px-3 py-1 bg-white rounded-full text-indigo-700 font-bold text-xs shadow-sm">
          Score: {review.score}/10
        </div>
      </div>
      <div className="p-6 space-y-6">
        <div className="space-y-2">
          <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Avaliação</h5>
          <p className="text-sm text-slate-700 leading-relaxed">{review.feedback}</p>
        </div>

        {review.sugestoes.length > 0 && (
          <div className="space-y-3">
            <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.ai.suggestions}</h5>
            <ul className="space-y-2">
              {review.sugestoes.map((s, i) => (
                <li key={i} className="flex gap-2 text-sm text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <i className="fas fa-circle-check text-emerald-500 mt-0.5 shrink-0"></i>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {review.riscos && review.riscos.length > 0 && (
          <div className="space-y-3">
            <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.ai.risks}</h5>
            <div className="flex flex-wrap gap-2">
              {review.riscos.map((r, i) => (
                <span key={i} className="px-3 py-1.5 bg-rose-50 text-rose-700 rounded-lg text-xs font-medium border border-rose-100 flex items-center gap-1.5">
                  <i className="fas fa-triangle-exclamation"></i>
                  {r}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AIReviewer;

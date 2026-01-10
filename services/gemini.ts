
import { GoogleGenAI, Type, GenerateContentResponse, Modality } from "@google/genai";
import { PDCAFase, PlanData, DoAction, CheckData, ActData, AIReviewResponse } from "../types";
import { Language } from "../contexts/LanguageContext";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const analyzePhase = async (fase: PDCAFase, data: any, lang: Language = 'pt'): Promise<AIReviewResponse> => {
  const ai = getAI();
  let prompt = "";
  
  const langInstruction = lang === 'pt' ? "Responda em Português." : lang === 'en' ? "Respond in English." : "Responda en Español.";

  if (fase === PDCAFase.PLAN) {
    prompt = `Analise a fase PLAN de um ciclo PDCA com os seguintes dados:
    Problema: ${data.problema}
    Contexto/Local: ${data.contexto}
    Objetivo: ${data.objetivo}
    KPIs: ${data.kpis}
    Hipóteses (Causas e Riscos): ${data.hipoteses}
    Meta: ${data.meta}

    Avalie a clareza do problema, se a causa raiz foi bem explorada, sugira melhorias no objetivo, questione metas vagas e sugira indicadores relevantes. ${langInstruction}`;
  } else if (fase === PDCAFase.DO) {
    prompt = `Analise a fase DO de um ciclo PDCA e seus planos de ação 5W2H. 
    Ações planejadas:
    ${JSON.stringify(data)}

    Para cada ação, verifique se o 5W2H está completo e coerente (Quem, Quando, Onde, Por que, Como, Quanto).
    Avalie se as ações atacam as causas raízes. Identifique riscos de execução ou falta de recursos. ${langInstruction}`;
  } else if (fase === PDCAFase.CHECK) {
    prompt = `Analise a fase CHECK.
    Resultados Obtidos: ${data.resultados}
    Meta vs Resultado (GAP): ${data.comparacao}
    Efeitos Colaterais / Desvios: ${data.desvios}
    
    Avalie se os dados sustentam a conclusão. O problema foi resolvido ou apenas mitigado? Existem inconsistências numéricas? ${langInstruction}`;
  } else if (fase === PDCAFase.ACT) {
    prompt = `Analise a fase ACT.
    Decisão: ${data.decisao}
    Lições Aprendidas: ${data.licoes}
    Ações Preventivas / Próximos Passos: ${data.proximasAcoes}
    
    Recomende se a decisão (Padronizar, Corrigir, Reiniciar) é adequada com base na lógica PDCA. O ciclo gerou aprendizado organizacional? ${langInstruction}`;
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: prompt,
    config: {
      thinkingConfig: { thinkingBudget: 32768 },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          feedback: { type: Type.STRING },
          sugestoes: { type: Type.ARRAY, items: { type: Type.STRING } },
          riscos: { type: Type.ARRAY, items: { type: Type.STRING } },
          sugestaoRevisao: { type: Type.STRING }
        },
        required: ["score", "feedback", "sugestoes"]
      }
    }
  });

  return JSON.parse(response.text || '{}');
};

export const generatePDCAAudio = async (text: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' }
        }
      }
    }
  });
  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
};

// Nova função que cria uma sessão de chat persistente
export const createChatSession = (lang: Language = 'pt') => {
  const ai = getAI();
  const instruction = lang === 'pt' 
    ? "Você é um consultor especialista em metodologia PDCA e 5W2H. Ajude o usuário a estruturar seus planos, tirar dúvidas sobre a metodologia e refinar suas análises."
    : lang === 'en'
    ? "You are an expert consultant in PDCA methodology and 5W2H. Help the user structure their plans, answer questions about the methodology, and refine their analyses."
    : "Eres un consultor experto en metodología PDCA y 5W2H. Ayuda al usuario a estructurar sus planes, resolver dudas sobre la metodología y refinar sus análisis.";

  return ai.chats.create({
    model: 'gemini-3-pro-preview',
    config: { systemInstruction: instruction }
  });
};

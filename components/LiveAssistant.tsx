
import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import { useLanguage } from '../contexts/LanguageContext';

interface LiveAssistantProps {
  onClose: () => void;
}

const LiveAssistant: React.FC<LiveAssistantProps> = ({ onClose }) => {
  const [isActive, setIsActive] = useState(false);
  const [transcription, setTranscription] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { t, language } = useLanguage();

  const audioContextRef = useRef<AudioContext | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sessionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  // CRÍTICO: Usar ref para rastrear estado ativo dentro do loop de áudio (onaudioprocess)
  const isActiveRef = useRef(false);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  const startSession = async () => {
    try {
      if (!process.env.API_KEY) throw new Error("Chave de API ausente.");
      
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const sysInst = language === 'pt' 
        ? "Você é o Mentor PDCA Engenharia. Seja direto, técnico e ajude a estruturar metas e planos."
        : language === 'en'
        ? "You are the PDCA Engineering Mentor. Be direct, technical, and help structure goals and plans."
        : "Eres el Mentor de Ingeniería PDCA. Sé directo, técnico y ayuda a estructurar metas y planes.";

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setIsActive(true);
            const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            inputAudioContextRef.current = inputCtx;
            
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
              
              const pcmBlob: Blob = {
                data: btoa(String.fromCharCode(...new Uint8Array(int16.buffer))),
                mimeType: 'audio/pcm;rate=16000'
              };
              
              // Garante que a sessão está pronta e o estado é realmente ativo via REF
              sessionPromise.then(s => {
                if(s && isActiveRef.current) {
                  try { s.sendRealtimeInput({ media: pcmBlob }); } catch(err) {}
                }
              });
            };
            
            source.connect(processor);
            processor.connect(inputCtx.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            const audioData = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData && audioContextRef.current) {
              const binary = atob(audioData);
              const bytes = new Uint8Array(binary.length);
              for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
              
              const ctx = audioContextRef.current;
              const dataInt16 = new Int16Array(bytes.buffer);
              const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
              const channelData = buffer.getChannelData(0);
              for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;

              const source = ctx.createBufferSource();
              source.buffer = buffer;
              source.connect(ctx.destination);
              
              const startTime = Math.max(nextStartTimeRef.current, ctx.currentTime);
              source.start(startTime);
              nextStartTimeRef.current = startTime + buffer.duration;
            }

            if (msg.serverContent?.outputTranscription) {
              setTranscription(prev => [...prev.slice(-3), msg.serverContent!.outputTranscription!.text]);
            }
          },
          onerror: (e) => {
            console.error(e);
            setError(t.camera.error);
            setIsActive(false);
          },
          onclose: () => setIsActive(false)
        },
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: sysInst,
          outputAudioTranscription: {}
        }
      });
      sessionRef.current = await sessionPromise;
    } catch (err: any) {
      setError(err.message || "Erro ao conectar.");
    }
  };

  useEffect(() => {
    startSession();
    return () => {
      isActiveRef.current = false;
      if (sessionRef.current) sessionRef.current.close();
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
      if (inputAudioContextRef.current) inputAudioContextRef.current.close();
      if (audioContextRef.current) audioContextRef.current.close();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-slate-950/90 backdrop-blur-xl">
      <div className="bg-slate-900 w-full max-w-lg rounded-[3rem] border border-white/10 shadow-2xl p-10 flex flex-col items-center text-center space-y-8">
        <div className="w-40 h-40 bg-indigo-600/20 rounded-full flex items-center justify-center relative">
          <i className="fas fa-microphone text-5xl text-indigo-400 animate-pulse"></i>
          {isActive && <div className="absolute inset-0 border-4 border-indigo-500 rounded-full animate-ping opacity-20"></div>}
        </div>
        <div className="space-y-2">
          <h3 className="text-2xl font-bold text-white">{isActive ? t.live.active : t.live.connecting}</h3>
          <p className="text-slate-400 text-sm">{t.live.desc}</p>
        </div>
        <div className="w-full bg-black/20 p-4 rounded-2xl min-h-[100px] text-indigo-200 italic text-sm flex items-center justify-center">
          {transcription.length > 0 ? `"${transcription[transcription.length-1]}"` : (isActive ? t.live.waiting : t.live.init)}
        </div>
        {error && <p className="text-rose-500 text-xs">{error}</p>}
        <button onClick={onClose} className="px-10 py-4 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-2xl shadow-lg transition-all">{t.live.close}</button>
      </div>
    </div>
  );
};

export default LiveAssistant;

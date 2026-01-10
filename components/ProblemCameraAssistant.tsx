
import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { useLanguage } from '../contexts/LanguageContext';

interface ProblemCameraAssistantProps {
  onClose: () => void;
  onConfirm: (text: string) => void;
}

const ProblemCameraAssistant: React.FC<ProblemCameraAssistantProps> = ({ onClose, onConfirm }) => {
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestResponse, setLatestResponse] = useState<string>("");
  const { t, language } = useLanguage();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Audio Contexts
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  // Logic Refs
  const nextStartTimeRef = useRef(0);
  const isActiveRef = useRef(false);
  const frameIntervalRef = useRef<number | null>(null);
  const sessionRef = useRef<any>(null);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  const startSession = async () => {
    try {
      if (!process.env.API_KEY) throw new Error("Chave de API ausente.");
      
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Setup Audio Output
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      // Setup Media Stream (Video + Audio)
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true, 
        video: { width: 640, height: 480 } // Lower res for stability
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }

      const sysInst = language === 'pt' 
        ? "Você é um especialista em análise de problemas industriais. Veja a imagem e ouça o usuário. Descreva o problema de forma técnica e objetiva para um relatório PDCA. Seja conciso."
        : language === 'en'
        ? "You are an expert in industrial problem analysis. View the image and listen to the user. Describe the problem technically and objectively for a PDCA report. Be concise."
        : "Eres un experto en análisis de problemas industriales. Vea la imagen y escuche al usuario. Describa el problema técnica y objetivamente para un informe PDCA. Sea conciso.";

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setIsActive(true);
            
            // --- 1. Audio Input Setup ---
            const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            inputAudioContextRef.current = inputCtx;
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            processor.onaudioprocess = (e) => {
              if (!isActiveRef.current) return;
              const inputData = e.inputBuffer.getChannelData(0);
              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
              
              const pcmBlob = {
                data: btoa(String.fromCharCode(...new Uint8Array(int16.buffer))),
                mimeType: 'audio/pcm;rate=16000'
              };
              
              sessionPromise.then(s => s.sendRealtimeInput({ media: pcmBlob }));
            };
            source.connect(processor);
            processor.connect(inputCtx.destination);

            // --- 2. Video Frame Setup ---
            frameIntervalRef.current = window.setInterval(() => {
              if (!isActiveRef.current || !videoRef.current || !canvasRef.current) return;
              
              const ctx = canvasRef.current.getContext('2d');
              if (!ctx) return;

              canvasRef.current.width = videoRef.current.videoWidth;
              canvasRef.current.height = videoRef.current.videoHeight;
              ctx.drawImage(videoRef.current, 0, 0);

              const base64 = canvasRef.current.toDataURL('image/jpeg', 0.6).split(',')[1];
              
              sessionPromise.then(s => s.sendRealtimeInput({ 
                media: { mimeType: 'image/jpeg', data: base64 } 
              }));
            }, 1000); // Send 1 frame per second to be safe
          },
          onmessage: async (msg: LiveServerMessage) => {
            // Play Audio Output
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

            // Capture Transcription
            if (msg.serverContent?.outputTranscription) {
              setLatestResponse(prev => prev + " " + msg.serverContent!.outputTranscription!.text);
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
      setError(err.message || "Erro ao conectar camera.");
    }
  };

  useEffect(() => {
    startSession();
    return () => {
      isActiveRef.current = false;
      if (frameIntervalRef.current) clearInterval(frameIntervalRef.current);
      if (sessionRef.current) sessionRef.current.close();
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
      if (inputAudioContextRef.current) inputAudioContextRef.current.close();
      if (audioContextRef.current) audioContextRef.current.close();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm">
      <div className="bg-slate-900 w-full max-w-2xl rounded-2xl border border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        <div className="relative bg-black aspect-video flex items-center justify-center overflow-hidden">
          <video ref={videoRef} className="w-full h-full object-cover transform scale-x-[-1]" muted playsInline />
          <canvas ref={canvasRef} className="hidden" />
          {!isActive && <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white font-bold">{error || t.camera.init}</div>}
          <div className="absolute top-4 right-4 flex gap-2">
            <div className="bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold animate-pulse flex items-center gap-2">
               <div className="w-2 h-2 bg-white rounded-full"></div> LIVE
            </div>
            <button 
              onClick={onClose} 
              className="w-8 h-8 bg-black/50 hover:bg-slate-700 text-white rounded-full flex items-center justify-center transition-colors"
              title="Fechar"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
        </div>
        
        <div className="p-6 space-y-4">
          <div className="space-y-2">
            <h3 className="text-white font-bold text-lg">{t.camera.title}</h3>
            <p className="text-slate-400 text-xs">{t.camera.desc}</p>
          </div>
          
          <div className="bg-slate-800 p-4 rounded-xl min-h-[80px] max-h-[150px] overflow-y-auto border border-slate-700">
             <p className="text-indigo-300 text-sm italic">{latestResponse || t.camera.waiting}</p>
          </div>

          <div className="flex gap-3">
             <button onClick={onClose} className="flex-1 py-3 bg-slate-700 text-white rounded-xl font-bold hover:bg-slate-600 transition-colors">{t.camera.cancel}</button>
             <button onClick={() => onConfirm(latestResponse)} className="flex-[2] py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2">
               <i className="fas fa-check"></i> {t.camera.confirm}
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProblemCameraAssistant;

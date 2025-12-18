
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Modality, LiveServerMessage } from '@google/genai';
import { getGeminiClient, createPcmBlob, decodeBase64, decodeAudioData } from '../services/geminiService';

interface VoiceChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  context: string;
}

const VoiceChatModal: React.FC<VoiceChatModalProps> = ({ isOpen, onClose, context }) => {
  const [isActive, setIsActive] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [status, setStatus] = useState<'connecting' | 'listening' | 'speaking' | 'idle'>('idle');
  
  const audioContextInRef = useRef<AudioContext | null>(null);
  const audioContextOutRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionRef = useRef<any>(null);

  const stopAllAudio = useCallback(() => {
    sourcesRef.current.forEach(source => {
      try { source.stop(); } catch (e) {}
    });
    sourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  }, []);

  const cleanup = useCallback(() => {
    setIsActive(false);
    stopAllAudio();
    if (audioContextInRef.current) audioContextInRef.current.close();
    if (audioContextOutRef.current) audioContextOutRef.current.close();
    if (sessionRef.current) sessionRef.current = null;
    setStatus('idle');
  }, [stopAllAudio]);

  useEffect(() => {
    if (!isOpen) {
      cleanup();
    }
  }, [isOpen, cleanup]);

  const startSession = async () => {
    try {
      setStatus('connecting');
      const ai = getGeminiClient();
      audioContextInRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextOutRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: `You are an expert math tutor. The student has just solved a math problem with this context: "${context}". Help them understand the concepts, answer questions about the steps, and encourage them. Speak clearly and concisely.`,
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {}
        },
        callbacks: {
          onopen: () => {
            setIsActive(true);
            setStatus('listening');
            
            const source = audioContextInRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = audioContextInRef.current!.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              if (sessionRef.current) {
                const inputData = e.inputBuffer.getChannelData(0);
                const pcmBlob = createPcmBlob(inputData);
                sessionRef.current.sendRealtimeInput({ media: pcmBlob });
              }
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContextInRef.current!.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            if (msg.serverContent?.outputTranscription) {
              setTranscript(prev => prev + ' ' + msg.serverContent!.outputTranscription!.text);
            }

            const audioData = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData && audioContextOutRef.current) {
              setStatus('speaking');
              const ctx = audioContextOutRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              
              const buffer = await decodeAudioData(decodeBase64(audioData), ctx);
              const source = ctx.createBufferSource();
              source.buffer = buffer;
              source.connect(ctx.destination);
              
              source.onended = () => {
                sourcesRef.current.delete(source);
                if (sourcesRef.current.size === 0) setStatus('listening');
              };
              
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
            }

            if (msg.serverContent?.interrupted) {
              stopAllAudio();
              setStatus('listening');
            }
          },
          onerror: (err) => {
            console.error('Gemini Live Error:', err);
            cleanup();
          },
          onclose: () => {
            cleanup();
          }
        }
      });

      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error('Failed to start voice chat:', err);
      setStatus('idle');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="p-6 text-center">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-gray-800">Tutor Voice Chat</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <i className="fa-solid fa-xmark text-xl"></i>
            </button>
          </div>

          <div className="relative flex justify-center mb-8">
            <div className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-500 ${
              status === 'speaking' ? 'bg-indigo-100 scale-110' : 
              status === 'listening' ? 'bg-green-100' : 'bg-gray-100'
            }`}>
              {status === 'speaking' && (
                <div className="absolute inset-0 rounded-full border-4 border-indigo-400 animate-ping opacity-25"></div>
              )}
              <i className={`fa-solid ${
                status === 'speaking' ? 'fa-volume-high text-indigo-500' : 
                status === 'listening' ? 'fa-microphone text-green-500' : 
                'fa-microphone-slash text-gray-400'
              } text-4xl transition-transform duration-300 ${status === 'listening' ? 'scale-110' : ''}`}></i>
            </div>
          </div>

          <p className="text-gray-600 font-medium mb-2 capitalize">
            {status === 'connecting' ? 'Connecting to AI...' : 
             status === 'listening' ? 'AI is listening...' : 
             status === 'speaking' ? 'AI is speaking...' : 'Ready to start'}
          </p>
          
          <div className="bg-gray-50 rounded-xl p-4 min-h-[100px] max-h-[150px] overflow-y-auto mb-6 text-sm text-gray-500 italic">
            {transcript || "Transcription will appear here..."}
          </div>

          {!isActive ? (
            <button
              onClick={startSession}
              disabled={status === 'connecting'}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <i className="fa-solid fa-play"></i>
              Start Conversation
            </button>
          ) : (
            <button
              onClick={cleanup}
              className="w-full py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <i className="fa-solid fa-stop"></i>
              Stop Session
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default VoiceChatModal;

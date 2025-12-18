
import React, { useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { solveMathProblem } from './services/geminiService';
import VoiceChatModal from './components/VoiceChatModal';

const App: React.FC = () => {
  const [image, setImage] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('');
  const [textInput, setTextInput] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [solution, setSolution] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setError(null);
      setSolution(null);
      setMimeType(file.type);
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        setImage(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSolve = async () => {
    if (!image && !textInput.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const result = await solveMathProblem({ 
        image: image || undefined, 
        mimeType: image ? mimeType : undefined,
        text: textInput.trim() || undefined
      });
      setSolution(result);
    } catch (err) {
      setError('Не удалось решить задачу. Пожалуйста, проверьте введённые данные.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const resetApp = () => {
    setImage(null);
    setSolution(null);
    setError(null);
    setTextInput('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] text-slate-900 pb-20">
      <nav className="bg-white/80 backdrop-blur-md border-b sticky top-0 z-40 px-6 py-4 sm:px-10 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2.5 rounded-xl shadow-indigo-100 shadow-lg">
            <i className="fa-solid fa-calculator text-white text-xl"></i>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">MathSolver AI</h1>
        </div>
        <button 
          onClick={resetApp}
          className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-bold hover:bg-indigo-100 transition-colors"
        >
          Новая задача
        </button>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-12">
        {!solution ? (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
              {/* Image Upload Area */}
              <div className="bg-white p-8 rounded-[2.5rem] shadow-xl shadow-indigo-100/50 border-2 border-dashed border-slate-200 transition-all hover:border-indigo-400 group flex flex-col items-center justify-center text-center">
                {image ? (
                  <div className="relative w-full">
                    <img 
                      src={`data:${mimeType};base64,${image}`} 
                      alt="Preview" 
                      className="w-full h-auto rounded-2xl object-cover max-h-[250px] mb-4 shadow-md"
                    />
                    <button 
                      onClick={() => setImage(null)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white w-8 h-8 rounded-full shadow-lg"
                    >
                      <i className="fa-solid fa-times"></i>
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                      <i className="fa-solid fa-camera-retro text-3xl text-indigo-500"></i>
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2">Загрузите фото</h3>
                    <p className="text-slate-500 text-sm mb-6">Алгебра, геометрия или чертеж</p>
                    <input 
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      id="file-upload" 
                      onChange={handleFileUpload}
                      ref={fileInputRef}
                    />
                    <label 
                      htmlFor="file-upload" 
                      className="cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 px-6 rounded-xl transition-all inline-block w-full"
                    >
                      Выбрать фото
                    </label>
                  </>
                )}
              </div>

              {/* Text Input Area */}
              <div className="bg-white p-8 rounded-[2.5rem] shadow-xl shadow-indigo-100/50 border border-slate-100 flex flex-col">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-500">
                    <i className="fa-solid fa-keyboard"></i>
                  </div>
                  <h3 className="text-xl font-bold text-slate-800">Напишите задачу</h3>
                </div>
                <textarea 
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Например: реши уравнение 2x + 5 = 15..."
                  className="flex-1 w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none text-lg min-h-[150px]"
                />
              </div>
            </div>

            <div className="flex justify-center pt-4">
              <button 
                onClick={handleSolve}
                disabled={loading || (!image && !textInput.trim())}
                className="w-full max-w-md py-5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-bold rounded-2xl shadow-xl shadow-indigo-200 flex items-center justify-center gap-4 transition-all text-xl"
              >
                {loading ? (
                  <>
                    <i className="fa-solid fa-wand-sparkles animate-pulse"></i>
                    Решаем задачу...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-brain"></i>
                    Решить сейчас
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <div className="bg-white p-3 rounded-[2rem] shadow-xl overflow-hidden relative border border-slate-100 flex items-center justify-center">
                {image ? (
                  <img 
                    src={`data:${mimeType};base64,${image}`} 
                    alt="Assignment" 
                    className="w-full h-auto rounded-[1.5rem] object-cover max-h-[400px]"
                  />
                ) : (
                  <div className="p-8 text-center text-slate-400">
                    <i className="fa-solid fa-font text-6xl mb-4 block"></i>
                    <p className="italic font-medium">Текстовая задача</p>
                    <p className="text-xs mt-2 truncate max-w-xs">{textInput}</p>
                  </div>
                )}
              </div>

              <div className="bg-white p-10 rounded-[2.5rem] border border-indigo-50 shadow-xl flex flex-col items-center text-center justify-center">
                <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center text-white mb-6 shadow-lg shadow-green-100">
                  <i className="fa-solid fa-check-double text-xl"></i>
                </div>
                <h3 className="text-2xl font-bold text-slate-800 mb-3">Задание решено</h3>
                <p className="text-slate-500 mb-8 text-lg">Нажмите кнопку, чтобы обсудить решение голосом.</p>
                <button 
                  onClick={() => setIsVoiceModalOpen(true)}
                  className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl flex items-center justify-center gap-4 transition-all shadow-xl shadow-indigo-100 text-xl"
                >
                  <i className="fa-solid fa-microphone-lines"></i>
                  Голосовая помощь
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-2xl flex items-center gap-4 text-lg">
                <i className="fa-solid fa-circle-exclamation text-2xl"></i>
                {error}
              </div>
            )}

            {solution && (
              <div className="bg-white p-10 md:p-16 rounded-[3rem] shadow-2xl shadow-slate-200/50 border border-white animate-in fade-in zoom-in duration-700">
                <div className="flex items-center gap-4 mb-12">
                  <span className="bg-amber-100 text-amber-700 px-5 py-2 rounded-full text-xs font-black uppercase tracking-[0.2em]">
                    Шаги решения
                  </span>
                  <div className="h-px flex-1 bg-slate-100"></div>
                </div>
                
                <article className="math-content prose prose-slate prose-lg md:prose-xl max-w-none prose-headings:font-bold prose-headings:text-slate-900 prose-p:text-slate-700 prose-strong:text-indigo-700 prose-li:marker:text-indigo-400">
                  <ReactMarkdown 
                    remarkPlugins={[remarkMath]} 
                    rehypePlugins={[rehypeKatex]}
                    components={{
                      h1: ({node, ...props}) => <h1 className="text-3xl md:text-4xl mb-8 pb-4 border-b-2 border-slate-50" {...props} />,
                      h2: ({node, ...props}) => <h2 className="text-2xl md:text-3xl mt-12 mb-6 text-indigo-900 font-extrabold" {...props} />,
                      h3: ({node, ...props}) => <h3 className="text-xl md:text-2xl mt-8 mb-4 font-bold text-slate-800" {...props} />,
                      p: ({node, ...props}) => <p className="leading-relaxed mb-6" {...props} />,
                      li: ({node, ...props}) => <li className="mb-4" {...props} />,
                    }}
                  >
                    {solution}
                  </ReactMarkdown>
                </article>
              </div>
            )}
          </div>
        )}
      </main>

      <VoiceChatModal 
        isOpen={isVoiceModalOpen} 
        onClose={() => setIsVoiceModalOpen(false)} 
        context={solution || ''} 
      />
      
      <footer className="mt-auto text-center py-12 text-slate-400 text-sm font-medium tracking-wide">
        ИНТЕЛЛЕКТУАЛЬНЫЙ МАТЕМАТИЧЕСКИЙ ПОМОЩНИК
      </footer>
    </div>
  );
};

export default App;

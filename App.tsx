
import React, { useState, useEffect } from 'react';
import { AppState, RockAnalysis } from './types';
import { GeminiService } from './services/geminiService';
import Camera from './components/Camera';

declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
  interface Window {
    aistudio?: AIStudio;
  }
}

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    image: null,
    analysis: null,
    videoUrl: null,
    isAnalyzing: false,
    isAnimating: false,
    error: null,
    animationProgress: ""
  });
  const [showCamera, setShowCamera] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Detectar si la app ya está instalada o se abre como PWA
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    // Capturar el evento de instalación para mostrar el botón manual
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    });

    window.addEventListener('appinstalled', () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    });
  }, []);

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setState(prev => ({ ...prev, image: base64, analysis: null, videoUrl: null, error: null }));
        analyzeRock(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCapture = (base64: string) => {
    setState(prev => ({ ...prev, image: base64, analysis: null, videoUrl: null, error: null }));
    setShowCamera(false);
    analyzeRock(base64);
  };

  const analyzeRock = async (imageB64: string) => {
    if (window.aistudio) {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        await window.aistudio.openSelectKey();
      }
    }

    setState(prev => ({ ...prev, isAnalyzing: true, error: null }));
    try {
      const result = await GeminiService.analyzeRock(imageB64);
      setState(prev => ({ ...prev, analysis: result, isAnalyzing: false }));
    } catch (err: any) {
      setState(prev => ({ 
        ...prev, 
        isAnalyzing: false, 
        error: "Error al identificar la roca. Intenta con una imagen más clara." 
      }));
    }
  };

  const startAnimation = async () => {
    if (!state.image || !state.analysis) return;
    setState(prev => ({ ...prev, isAnimating: true, error: null }));
    try {
      const videoUrl = await GeminiService.animateRock(
        state.image, 
        `Anima esta roca ${state.analysis.name} en su hábitat natural con iluminación majestuosa.`,
        (msg) => setState(prev => ({ ...prev, animationProgress: msg }))
      );
      setState(prev => ({ ...prev, videoUrl, isAnimating: false }));
    } catch (err: any) {
      setState(prev => ({ ...prev, isAnimating: false, error: "La animación falló." }));
    }
  };

  const reset = () => {
    setState({
      image: null,
      analysis: null,
      videoUrl: null,
      isAnalyzing: false,
      isAnimating: false,
      error: null,
      animationProgress: ""
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Banner de Instalación (Solo si no está instalada y el navegador lo permite) */}
      {installPrompt && !isInstalled && (
        <div className="bg-amber-500 text-slate-900 p-4 flex items-center justify-between sticky top-0 z-50 shadow-lg animate-bounce-short">
          <div className="flex items-center gap-3">
            <img src="https://cdn-icons-png.flaticon.com/512/3659/3659833.png" className="w-8 h-8" alt="logo" />
            <p className="text-xs font-black uppercase tracking-tight">¡Instala Undac Rocas en tu pantalla de inicio!</p>
          </div>
          <button 
            onClick={handleInstallClick}
            className="bg-slate-900 text-white px-4 py-2 rounded-lg text-[10px] font-black uppercase"
          >
            INSTALAR YA
          </button>
        </div>
      )}

      {/* Cabecera */}
      <header className="bg-slate-900 text-white shadow-lg sticky top-0 z-30 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-amber-500 p-2 rounded-xl">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-slate-900" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 000 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tighter uppercase">Undac Rocas</h1>
            <p className="text-[10px] text-amber-400 font-bold tracking-widest uppercase">Ingeniería Geológica</p>
          </div>
        </div>
        <button onClick={reset} className="text-xs font-bold bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full transition-all border border-white/10">
          NUEVO
        </button>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-6 md:p-10 space-y-10">
        {!state.image ? (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-10">
            <div className="relative">
              <div className="absolute -inset-4 bg-amber-500/20 blur-3xl rounded-full"></div>
              <div className="relative bg-white p-10 rounded-full shadow-2xl border border-slate-100">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 002-2H4a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
            
            <div className="max-w-md">
              <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight">Geología en tus manos</h2>
              <p className="text-slate-500 mt-4 text-lg">Analiza rocas al instante. Diseñado para trabajo de campo en Pasco.</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
              <button 
                onClick={() => setShowCamera(true)}
                className="flex-1 bg-slate-900 hover:bg-black text-white px-8 py-5 rounded-2xl font-bold shadow-2xl flex items-center justify-center gap-3 group"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                </svg>
                USAR CÁMARA
              </button>
              <label className="flex-1 bg-white border-2 border-slate-200 hover:border-slate-900 px-8 py-5 rounded-2xl font-bold text-slate-500 cursor-pointer flex items-center justify-center gap-3 transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
                SUBIR FOTO
                <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
              </label>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-10 items-start">
            <div className="space-y-6">
              <div className="aspect-square rounded-3xl overflow-hidden shadow-2xl relative">
                <img src={state.image} alt="Roca" className="w-full h-full object-cover" />
                {state.isAnalyzing && (
                  <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm flex flex-col items-center justify-center text-white">
                    <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                    <span className="font-black text-lg uppercase">Analizando...</span>
                  </div>
                )}
              </div>
              {state.videoUrl ? (
                <div className="aspect-video rounded-3xl overflow-hidden shadow-2xl bg-black">
                  <video src={state.videoUrl} controls autoPlay loop className="w-full h-full object-cover" />
                </div>
              ) : state.analysis && (
                <button 
                  onClick={startAnimation}
                  disabled={state.isAnimating}
                  className="w-full bg-amber-500 text-slate-900 py-5 rounded-2xl font-black shadow-xl flex items-center justify-center gap-3 disabled:opacity-50"
                >
                  {state.isAnimating ? state.animationProgress : "ANIMACIÓN 3D"}
                </button>
              )}
            </div>

            <div className="space-y-6">
              {state.analysis && (
                <div className="animate-in fade-in slide-in-from-bottom-5 duration-500 space-y-6">
                  <div className="bg-white p-8 rounded-[2rem] shadow-xl border border-slate-100">
                    <div className="flex justify-between items-start mb-6">
                      <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">{state.analysis.name}</h2>
                      <span className="bg-slate-900 text-amber-400 px-3 py-1 rounded-full text-[10px] font-black uppercase">
                        {state.analysis.type}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Textura</p>
                        <p className="text-slate-800 font-bold text-sm">{state.analysis.texture}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Composición</p>
                        <p className="text-slate-800 font-bold text-sm">{state.analysis.composition}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-8 rounded-[2rem] shadow-xl border border-slate-100">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Propiedades</h3>
                    <ul className="space-y-3">
                      {state.analysis.characteristics.map((c, i) => (
                        <li key={i} className="flex gap-3 text-sm font-medium text-slate-700">
                          <span className="text-amber-500">•</span> {c}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-slate-900 p-8 rounded-[2rem] text-white">
                    <h3 className="text-[10px] font-black text-amber-500 uppercase tracking-widest mb-3">Origen Geológico</h3>
                    <p className="text-slate-300 italic text-sm leading-relaxed">{state.analysis.geologicalContext}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="py-12 text-center text-slate-400 space-y-4">
        <p className="text-[10px] font-black uppercase tracking-[0.3em]">Undac Pasco - Geología</p>
        <div className="bg-slate-100 inline-block px-4 py-2 rounded-full border border-slate-200">
           <p className="text-[10px] font-bold text-slate-500">v2.1 PWA Ready</p>
        </div>
      </footer>

      {showCamera && (
        <Camera onCapture={handleCapture} onClose={() => setShowCamera(false)} />
      )}

      <style>{`
        @keyframes bounce-short {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        .animate-bounce-short {
          animation: bounce-short 2s infinite ease-in-out;
        }
      `}</style>
    </div>
  );
};

export default App;

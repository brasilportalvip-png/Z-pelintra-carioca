import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { X, Gift, MessageCircle, ExternalLink, Sparkles, BellOff } from 'lucide-react';
import {
  AI_TRANSPARENCY_NOTICE,
  LIVEPIX_URL,
  VOLUNTARY_AGRADO_NOTICE,
  ZE_AGRADOS_LIST,
  ZE_IMAGES,
  ZE_POPUP_MOMENTS,
  type ZeEmotionScene,
} from '../data/zePelintra.js';

const POPUP_PREF_KEY = 'ze_popups_disabled';
const SUPPRESSED_PATHS = new Set([
  '/auth',
  '/credits',
  '/readings',
  '/compatibility',
  '/admin',
  '/privacidade',
  '/termos',
  '/cerebro',
]);

interface ZePresenceContextValue {
  openAgradoModal: (highlightId?: string) => void;
  summonEmotionPopup: (emotionIndex?: number) => void;
  popupsDisabled: boolean;
  setPopupsDisabled: (disabled: boolean) => void;
}

const ZePresenceContext = createContext<ZePresenceContextValue>({
  openAgradoModal: () => {},
  summonEmotionPopup: () => {},
  popupsDisabled: false,
  setPopupsDisabled: () => {},
});

export function useZePresence() {
  return useContext(ZePresenceContext);
}

function isUserTyping(): boolean {
  if (typeof document === 'undefined') return false;
  const tag = document.activeElement?.tagName?.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select';
}

export const ZePresenceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const [activePopup, setActivePopup] = useState<ZeEmotionScene | null>(null);
  const [agradoOpen, setAgradoOpen] = useState(false);
  const [selectedAgradoId, setSelectedAgradoId] = useState<string>('charuto_chocolate');
  const [popupsDisabled, setPopupsDisabledState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(POPUP_PREF_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const momentIndexRef = useRef(0);
  const hideTimerRef = useRef<number | null>(null);
  const hasInteractedRef = useRef(false);

  const setPopupsDisabled = useCallback((disabled: boolean) => {
    setPopupsDisabledState(disabled);
    try {
      localStorage.setItem(POPUP_PREF_KEY, String(disabled));
    } catch {
      // ignore storage errors
    }
    if (disabled) {
      setActivePopup(null);
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    }
  }, []);

  const clearHideTimer = () => {
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const summonEmotionPopup = useCallback((emotionIndex?: number, manual: boolean = false) => {
    if (!manual && (popupsDisabled || SUPPRESSED_PATHS.has(location.pathname) || isUserTyping())) {
      return;
    }

    const idx =
      typeof emotionIndex === 'number'
        ? emotionIndex % ZE_POPUP_MOMENTS.length
        : momentIndexRef.current % ZE_POPUP_MOMENTS.length;
    momentIndexRef.current = idx + 1;
    const chosen = ZE_POPUP_MOMENTS[idx];
    setActivePopup(chosen);

    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => {
      setActivePopup(null);
    }, 9500);
  }, [popupsDisabled, location.pathname]);

  const openAgradoModal = useCallback((highlightId?: string) => {
    if (highlightId) {
      setSelectedAgradoId(highlightId);
    }
    setActivePopup(null);
    clearHideTimer();
    setAgradoOpen(true);
  }, []);

  const isSuppressedRoute = SUPPRESSED_PATHS.has(location.pathname);

  // Schedule gentle automatic appearances only on non-suppressed routes when opted in
  useEffect(() => {
    if (popupsDisabled || isSuppressedRoute) {
      return;
    }

    const markInteracted = () => {
      hasInteractedRef.current = true;
    };
    window.addEventListener('pointerdown', markInteracted, { once: true });
    window.addEventListener('keydown', markInteracted, { once: true });
    window.addEventListener('scroll', markInteracted, { once: true, passive: true });

    const initialTimer = window.setTimeout(() => {
      if (hasInteractedRef.current && !agradoOpen && !isUserTyping()) {
        summonEmotionPopup(undefined, false);
      }
    }, 18000);

    const intervalTimer = window.setInterval(() => {
      if (!agradoOpen && document.visibilityState === 'visible' && !isUserTyping()) {
        summonEmotionPopup(undefined, false);
      }
    }, 60000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalTimer);
      clearHideTimer();
      window.removeEventListener('pointerdown', markInteracted);
      window.removeEventListener('keydown', markInteracted);
      window.removeEventListener('scroll', markInteracted);
    };
  }, [agradoOpen, summonEmotionPopup, popupsDisabled, isSuppressedRoute]);

  // Dismiss floating card when switching to sensitive/form/legal routes
  useEffect(() => {
    if (isSuppressedRoute) {
      setActivePopup(null);
      clearHideTimer();
    }
  }, [isSuppressedRoute]);

  const handlePopupAction = (scene: ZeEmotionScene) => {
    setActivePopup(null);
    clearHideTimer();
    if (scene.ctaAction === 'livepix') {
      setAgradoOpen(true);
    } else {
      navigate('/chat');
    }
  };

  const selectedAgrado =
    ZE_AGRADOS_LIST.find((item) => item.id === selectedAgradoId) || ZE_AGRADOS_LIST[1];

  const isAuthLegal = location.pathname === '/privacidade' || location.pathname === '/termos';

  return (
    <ZePresenceContext.Provider
      value={{
        openAgradoModal,
        summonEmotionPopup: (idx?: number) => summonEmotionPopup(idx, true),
        popupsDisabled,
        setPopupsDisabled,
      }}
    >
      {children}

      {/* Floating 3D Emotion Presence Pop-up of Seu Zé (controllable & dismissible) */}
      <AnimatePresence>
        {activePopup && !agradoOpen && !isSuppressedRoute && (
          <motion.aside
            key={`${activePopup.title}-${activePopup.key}`}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 40, y: 20, rotateY: -14, scale: 0.94 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0, y: 0, rotateY: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 48, y: 12, rotateY: 12, scale: 0.92 }}
            transition={{ duration: shouldReduceMotion ? 0.15 : 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-20 right-3 z-50 w-[min(92vw,345px)] ze-perspective md:bottom-24 md:right-6"
            aria-label="Mensagem de Zé Pelintra Carioca"
          >
            <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/55 bg-[#0f0608]/95 p-3.5 text-white backdrop-blur-xl ze-card-glow">
              <button
                type="button"
                onClick={() => {
                  setActivePopup(null);
                  clearHideTimer();
                }}
                className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-lg text-gray-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Fechar mensagem"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-start gap-3">
                <div className={`${shouldReduceMotion ? '' : 'animate-float-3d'} relative h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-[#D4AF37]/60 bg-black shadow-[0_0_20px_rgba(220,38,38,0.45)]`}>
                  <img
                    src={activePopup.image}
                    alt={activePopup.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                </div>

                <div className="min-w-0 flex-1 pr-5">
                  <p className="text-[11px] font-medium text-[#F5D67A]">
                    {activePopup.subtitle}
                  </p>
                  <h4 className="mt-0.5 font-serif text-base font-bold leading-tight text-white">
                    {activePopup.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-gray-200">
                    “{activePopup.quote}”
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                {activePopup.ctaAction === 'livepix' ? (
                  <button
                    type="button"
                    onClick={() => openAgradoModal()}
                    className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-red-800 via-red-700 to-amber-600 px-3 py-2 text-xs font-bold text-white transition-all hover:brightness-110 cursor-pointer"
                  >
                    <Gift className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{activePopup.ctaLabel}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handlePopupAction(activePopup)}
                    className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-red-800 to-red-700 px-3 py-2 text-xs font-bold text-white transition-colors hover:from-red-700 hover:to-red-600 cursor-pointer"
                  >
                    <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{activePopup.ctaLabel}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openAgradoModal()}
                  className="flex min-h-[40px] shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/45 bg-black/70 px-3 py-2 text-xs font-semibold text-[#F5D67A] transition-colors hover:bg-red-950/60 whitespace-nowrap cursor-pointer"
                >
                  Agrados
                </button>
              </div>

              <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2">
                <span className="text-[10px] text-gray-400">Experiência digital com IA</span>
                <button
                  type="button"
                  onClick={() => setPopupsDisabled(true)}
                  className="inline-flex items-center gap-1 text-[10px] font-medium text-gray-300 underline-offset-2 hover:text-[#F5D67A] hover:underline cursor-pointer"
                >
                  <BellOff className="h-3 w-3" />
                  <span>Não mostrar mais</span>
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Discreet Floating Trigger (Desktop only; mobile has BottomNav Agrado button) */}
      {!isAuthLegal && (
        <div className="fixed bottom-5 right-5 z-40 hidden items-center gap-2 md:flex">
          <button
            type="button"
            onClick={() => summonEmotionPopup(undefined, true)}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-black/85 px-3.5 py-2 text-xs font-semibold text-[#F5D67A] backdrop-blur-md transition-colors hover:bg-red-950/70 whitespace-nowrap cursor-pointer"
            title="Chamar aparição de Zé Pelintra"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Chamar Seu Zé</span>
          </button>

          <button
            type="button"
            onClick={() => openAgradoModal()}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D4AF37]/70 bg-gradient-to-r from-red-800 to-red-700 px-4 py-2 text-xs font-bold text-white shadow-[0_0_24px_rgba(220,38,38,0.45)] transition-all hover:brightness-110 whitespace-nowrap cursor-pointer"
          >
            <Gift className="h-4 w-4 text-[#F5D67A]" />
            <span>Agrado opcional</span>
          </button>
        </div>
      )}

      {/* Full Interactive Agrado & Presentes Modal */}
      <AnimatePresence>
        {agradoOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[99985] flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Agrados voluntários para Zé Pelintra Carioca"
            onClick={() => setAgradoOpen(false)}
          >
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 18 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 14 }}
              transition={{ duration: shouldReduceMotion ? 0.15 : 0.28, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative grid w-full max-w-2xl max-h-[90dvh] grid-cols-1 overflow-y-auto rounded-3xl border border-[#D4AF37]/60 bg-[#0d0608] text-white ze-card-glow md:grid-cols-[240px_1fr]"
            >
              <button
                type="button"
                onClick={() => setAgradoOpen(false)}
                className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-xl bg-black/60 text-gray-300 transition-colors hover:bg-red-900 hover:text-white cursor-pointer"
                aria-label="Fechar janela de agrados"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Left Portrait Column */}
              <div className="relative min-h-[220px] overflow-hidden md:h-full">
                <img
                  src={selectedAgrado.category === 'Firmeza' ? ZE_IMAGES.prospero : ZE_IMAGES.brinde}
                  alt="Zé Pelintra Carioca"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d0608] via-[#0d0608]/25 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <p className="font-serif text-xl font-bold text-[#F5D67A]">
                    Zé Pelintra Carioca
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-gray-200">
                    “Quem chega com respeito sempre encontra a casa aberta. Se quiser fortalecer este trabalho, Seu Zé agradece o carinho.”
                  </p>
                </div>
              </div>

              {/* Right Selection & LivePix CTA */}
              <div className="flex flex-col justify-between p-5 sm:p-6">
                <div>
                  <p className="text-xs font-medium text-[#F5D67A]">
                    Apoio voluntário e opcional · LivePix
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-bold text-white">
                    Oferecer um agrado simbólico
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-gray-300">
                    {VOLUNTARY_AGRADO_NOTICE}
                  </p>

                  <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {ZE_AGRADOS_LIST.map((item) => {
                      const active = item.id === selectedAgradoId;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedAgradoId(item.id)}
                          className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[#D4AF37] bg-red-950/60 shadow-[0_0_16px_rgba(212,175,55,0.2)]'
                              : 'border-white/10 bg-black/50 hover:border-red-800/70'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-white">{item.name}</span>
                            <span className="shrink-0 font-mono text-[11px] font-semibold text-[#F5D67A] tabular-nums">
                              {item.suggestedValue}
                            </span>
                          </div>
                          <span className="mt-1 text-[11px] leading-snug text-gray-300">
                            {item.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-2 border-t border-white/10 pt-4">
                  <a
                    href={LIVEPIX_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-800 via-red-700 to-amber-600 px-5 py-3 text-sm font-bold text-white shadow-[0_0_25px_rgba(220,38,38,0.45)] transition-all hover:brightness-110"
                  >
                    <Gift className="h-4 w-4 text-[#F5D67A]" />
                    <span>Abrir LivePix (contribuição voluntária)</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <p className="text-center text-[11px] text-gray-400">
                    Link oficial: <span className="text-[#F5D67A]">livepix.gg/portalvipbrasil</span>
                  </p>
                  <p className="text-center text-[10px] leading-snug text-gray-500">
                    {AI_TRANSPARENCY_NOTICE}
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ZePresenceContext.Provider>
  );
};

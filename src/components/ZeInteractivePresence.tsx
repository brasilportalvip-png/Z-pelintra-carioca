import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { X, BookOpen, Gift, MessageCircle, ExternalLink, BellOff } from 'lucide-react';
import {
  SERVICE_NOTICE,
  LIVEPIX_URL,
  VOLUNTARY_AGRADO_NOTICE,
  ZE_AGRADOS_LIST,
  ZE_IMAGES,
} from '../data/zePelintra.js';
import { AGRADO_CALLS, BOOK_ACTION, nextPopup, personalize, type PopupQueue, type ZePopup } from '../data/zePopups.js';
import { LIVRO } from '../data/livro.js';
import { useApp } from '../contexts/AppContext.js';

const POPUP_PREF_KEY = 'ze_popups_disabled';
const POPUP_QUEUE_KEY = 'ze_popups_fila';

// Cores, fundo e jeito de entrar mudam de um recado para o outro.
const SKINS = [
  { box: 'border-[#D4AF37]/55 bg-[#0f0608]/95', kicker: 'text-[#F5D67A]', button: 'from-red-800 to-red-700' },
  { box: 'border-red-500/60 bg-[#1a0407]/95', kicker: 'text-red-300', button: 'from-amber-700 to-red-700' },
  { box: 'border-emerald-500/45 bg-[#04120d]/95', kicker: 'text-emerald-300', button: 'from-emerald-800 to-emerald-700' },
  { box: 'border-sky-400/45 bg-[#050d18]/95', kicker: 'text-sky-300', button: 'from-sky-800 to-indigo-800' },
  { box: 'border-fuchsia-400/45 bg-[#140515]/95', kicker: 'text-fuchsia-300', button: 'from-fuchsia-800 to-red-800' },
  { box: 'border-amber-400/60 bg-[#171003]/95', kicker: 'text-amber-300', button: 'from-amber-700 to-amber-600' },
  { box: 'border-white/35 bg-[#101010]/95', kicker: 'text-gray-200', button: 'from-zinc-700 to-red-800' },
  { box: 'border-violet-400/45 bg-[#0c0718]/95', kicker: 'text-violet-300', button: 'from-violet-800 to-red-800' },
];
const LAYOUTS = ['lado', 'direita', 'faixa', 'bilhete'] as const;
const ENTRANCES = [
  { opacity: 0, x: 60, rotateY: -28 },
  { opacity: 0, y: 60, rotateX: 24 },
  { opacity: 0, scale: 0.7, rotateY: 40 },
  { opacity: 0, rotate: 7, y: 30 },
];

function readQueue(): PopupQueue | null {
  try {
    const q = JSON.parse(localStorage.getItem(POPUP_QUEUE_KEY) || 'null');
    return q && Array.isArray(q.talk) && Array.isArray(q.gift) && Array.isArray(q.book) && typeof q.shown === 'number' ? q : null;
  } catch {
    return null;
  }
}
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
  summonEmotionPopup: () => void;
  /** O chamado do agrado, que muda ao longo da visita. */
  agradoCall: string;
  popupsDisabled: boolean;
  setPopupsDisabled: (disabled: boolean) => void;
}

const ZePresenceContext = createContext<ZePresenceContextValue>({
  openAgradoModal: () => {},
  summonEmotionPopup: () => {},
  agradoCall: AGRADO_CALLS[0],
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
  const { user } = useApp();

  const [activePopup, setActivePopup] = useState<ZePopup | null>(null);
  const [agradoOpen, setAgradoOpen] = useState(false);
  const [selectedAgradoId, setSelectedAgradoId] = useState<string>('charuto_chocolate');
  const [popupsDisabled, setPopupsDisabledState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(POPUP_PREF_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [callIndex, setCallIndex] = useState(() => Math.floor(Math.random() * AGRADO_CALLS.length));
  const agradoCall = AGRADO_CALLS[callIndex];
  const queueRef = useRef<PopupQueue | null>(null);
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

  // O botão do agrado troca de frase a cada 20 segundos.
  useEffect(() => {
    const id = window.setInterval(() => setCallIndex((i) => (i + 1) % AGRADO_CALLS.length), 20_000);
    return () => window.clearInterval(id);
  }, []);

  const summonEmotionPopup = useCallback((manual: boolean = false) => {
    if (popupsDisabled || (!manual && (SUPPRESSED_PATHS.has(location.pathname) || isUserTyping()))) {
      return;
    }
    // A fila fica guardada: nem fechando o site um recado repete antes da hora.
    const { popup, queue } = nextPopup(queueRef.current || readQueue());
    queueRef.current = queue;
    try {
      localStorage.setItem(POPUP_QUEUE_KEY, JSON.stringify(queue));
    } catch {
      // sem espaço ou navegação privada: segue só na memória
    }
    setActivePopup(popup);

    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => {
      setActivePopup(null);
    }, 11000);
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
        summonEmotionPopup(false);
      }
    }, 18000);

    const intervalTimer = window.setInterval(() => {
      if (!agradoOpen && document.visibilityState === 'visible' && !isUserTyping()) {
        summonEmotionPopup(false);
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

  const handlePopupAction = (popup: ZePopup) => {
    setActivePopup(null);
    clearHideTimer();
    if (popup.action === 'agrado') setAgradoOpen(true);
    else if (popup.action === BOOK_ACTION && document.getElementById('livro')) document.getElementById('livro')?.scrollIntoView({ behavior: 'smooth' });
    else navigate(popup.action);
  };

  const selectedAgrado =
    ZE_AGRADOS_LIST.find((item) => item.id === selectedAgradoId) || ZE_AGRADOS_LIST[1];

  const isAuthLegal = location.pathname === '/privacidade' || location.pathname === '/termos';

  return (
    <ZePresenceContext.Provider
      value={{
        openAgradoModal,
        summonEmotionPopup: () => summonEmotionPopup(true),
        agradoCall,
        popupsDisabled,
        setPopupsDisabled,
      }}
    >
      {children}

      {/* Recado de Seu Zé: dá para fechar e para desligar */}
      <AnimatePresence>
        {activePopup && !agradoOpen && !isSuppressedRoute && (
          <PopupCard
            key={activePopup.id}
            popup={activePopup}
            fullName={user?.fullName}
            still={Boolean(shouldReduceMotion)}
            onAction={() => handlePopupAction(activePopup)}
            onAgrado={() => openAgradoModal()}
            onClose={() => {
              setActivePopup(null);
              clearHideTimer();
            }}
            onMute={() => setPopupsDisabled(true)}
          />
        )}
      </AnimatePresence>

      {/* O chamado do agrado, sempre à vista (no celular com conta, ele fica no menu de baixo) */}
      {!isAuthLegal && location.pathname !== '/chat' && (
        <div className={`fixed bottom-5 right-4 z-40 md:right-5 md:block ${user ? 'hidden' : ''}`}>
          <button
            id="btn_agrado_flutuante"
            type="button"
            onClick={() => openAgradoModal()}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D4AF37]/70 bg-gradient-to-r from-red-800 to-red-700 px-4 py-2 text-xs font-bold text-white shadow-[0_0_24px_rgba(220,38,38,0.45)] transition-all hover:brightness-110 whitespace-nowrap cursor-pointer"
          >
            <Gift className="h-4 w-4 text-[#F5D67A]" />
            <span>{agradoCall}</span>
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
                    “Quem chega com respeito encontra a porta aberta, com agrado ou sem agrado. Mas confesso: gosto muito de ser lembrado.”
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
                    Deixar um agrado para Seu Zé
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
                    {SERVICE_NOTICE}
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

interface PopupCardProps {
  popup: ZePopup;
  fullName?: string;
  still: boolean;
  onAction: () => void;
  onAgrado: () => void;
  onClose: () => void;
  onMute: () => void;
}

const PopupCard: React.FC<PopupCardProps> = ({ popup, fullName, still, onAction, onAgrado, onClose, onMute }) => {
  const skin = SKINS[popup.id % SKINS.length];
  const layout = popup.action === BOOK_ACTION ? LAYOUTS[popup.id % 2] : LAYOUTS[Math.floor(popup.id / SKINS.length) % LAYOUTS.length];
  const from = still ? { opacity: 0 } : ENTRANCES[popup.id % ENTRANCES.length];
  const say = (t: string) => personalize(t, fullName);
  const isGift = popup.action === 'agrado';
  const isBook = popup.action === BOOK_ACTION;
  const photo = (box: string) => (
    <div className={`${box} ${still ? '' : 'animate-float-3d'} relative shrink-0 overflow-hidden border border-white/20 bg-black`}>
      <img src={isBook ? LIVRO.cover : ZE_IMAGES[popup.mood]} alt={isBook ? 'Capa do livro Zé Pelintra Carioca' : 'Zé Pelintra Carioca'} referrerPolicy="no-referrer" className="h-full w-full object-cover object-top" />
    </div>
  );
  const words = (
    <div className={`min-w-0 flex-1 ${layout === 'direita' ? 'pl-1' : ''} ${layout === 'lado' ? 'pr-6' : ''}`}>
      <p className={`text-[11px] font-semibold ${skin.kicker}`}>{popup.emoji} {say(popup.kicker)}</p>
      <h4 className="mt-0.5 font-serif text-base font-bold leading-tight text-white">{say(popup.title)}</h4>
      <p className="mt-1.5 text-xs leading-relaxed text-gray-200">{say(popup.quote)}</p>
    </div>
  );

  return (
    <motion.aside
      initial={from}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0, rotateX: 0, rotateY: 0 }}
      exit={from}
      transition={{ duration: still ? 0.15 : 0.4, ease: [0.16, 1, 0.3, 1] }}
      style={{ transformPerspective: 900 }}
      className="fixed bottom-20 right-3 z-50 w-[min(92vw,345px)] md:bottom-24 md:right-6"
      aria-label="Recado de Zé Pelintra Carioca"
      data-popup={popup.id}
    >
      <div className={`relative overflow-hidden rounded-2xl border p-3.5 text-white backdrop-blur-xl ze-card-glow ${skin.box}`}>
        <button
          type="button"
          onClick={onClose}
          className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-lg bg-black/50 text-gray-200 transition-colors hover:text-white cursor-pointer"
          aria-label="Fechar recado"
        >
          <X className="h-4 w-4" />
        </button>

        {layout === 'faixa' ? (
          <>
            {photo('-mx-3.5 -mt-3.5 mb-3 h-44 border-0 [&>img]:object-[50%_14%]')}
            {words}
          </>
        ) : layout === 'bilhete' ? (
          <div className="flex flex-col items-center text-center">
            {photo('mb-2 h-16 w-16 rounded-full')}
            {words}
          </div>
        ) : (
          <div className={`flex items-start gap-3 ${layout === 'direita' ? 'flex-row-reverse pt-1' : ''}`}>
            {photo(`${isBook ? 'h-28 rounded-md' : 'h-24 rounded-xl'} w-20 ${layout === 'direita' ? 'mt-7' : ''}`)}
            {words}
          </div>
        )}

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onAction}
            className={`flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r px-3 py-2 text-xs font-bold text-white transition-all hover:brightness-110 cursor-pointer ${skin.button}`}
          >
            {isGift ? <Gift className="h-3.5 w-3.5 shrink-0" /> : isBook ? <BookOpen className="h-3.5 w-3.5 shrink-0" /> : <MessageCircle className="h-3.5 w-3.5 shrink-0" />}
            <span className="truncate">{popup.cta}</span>
          </button>
          {!isGift && (
            <button
              type="button"
              onClick={onAgrado}
              className="flex min-h-[40px] shrink-0 items-center justify-center rounded-xl border border-white/25 bg-black/50 px-3 py-2 text-xs font-semibold text-gray-100 transition-colors hover:bg-black/80 whitespace-nowrap cursor-pointer"
            >
              Agrado
            </button>
          )}
        </div>

        <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2">
          <span className="text-[10px] text-gray-400">{isGift ? 'Voluntário, só se quiser' : isBook ? 'PDF por e-mail' : 'Portal das Almas'}</span>
          <button
            type="button"
            onClick={onMute}
            className="inline-flex items-center gap-1 text-[10px] font-medium text-gray-300 underline-offset-2 hover:text-[#F5D67A] hover:underline cursor-pointer"
          >
            <BellOff className="h-3 w-3" />
            <span>Não mostrar mais</span>
          </button>
        </div>
      </div>
    </motion.aside>
  );
};

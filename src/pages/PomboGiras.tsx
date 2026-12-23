import React, { useEffect, useState, useRef } from 'react';
import { useApp } from '../contexts/AppContext';
import { MAJOR_POMBO_GIRAS } from '../data/pomboGiras';
import { FALANGE, plainName, type FalangeBook, type FalangeGroup } from '../data/falange';
import { ReadingViewer } from '../components/ReadingViewer';
import { motion } from 'motion/react';
import { Search, Sparkles, AlertCircle } from 'lucide-react';
import {
  POMBO_GIRA_ADVICE_COST,
  INSUFFICIENT_CREDITS_MESSAGE,
} from '../config/pricing';

function generateClientUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idemp_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

const GROUPS: Array<{ id: FalangeGroup; label: string }> = [
  { id: 'malandragem', label: 'Malandragem' },
  { id: 'pombagira', label: 'Pombagiras' },
  { id: 'cigano', label: 'Povo Cigano' },
  { id: 'exu', label: 'Exus' },
];

/** Um pedaço do livro na ficha da entidade. */
const BookPart: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="rounded-lg bg-black/60 border border-gray-900 p-4">
    <h4 className="font-bold text-[#D4AF37] uppercase text-[10px] tracking-wider mb-1.5 font-mono">{title}</h4>
    <div className="text-gray-300 leading-relaxed text-xs md:text-sm space-y-2 whitespace-pre-line break-words">{children}</div>
  </div>
);

// O livro não muda durante a visita: busca uma vez só.
let loadedBook: FalangeBook | null = null;

export const PomboGiras: React.FC = () => {
  const { user, apiFetch, setUserCredits, addHistoryItem } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedName, setSelectedName] = useState(FALANGE[0].name);
  const [book, setBook] = useState<FalangeBook | null>(loadedBook);
  const [bookError, setBookError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const selectedPG = FALANGE.find((e) => e.name === selectedName) || FALANGE[0];
  const shownRef = useRef(selectedName);
  shownRef.current = selectedName;
  const own = MAJOR_POMBO_GIRAS.find((p) => p.name === selectedPG.name);
  const profile = book?.profiles.find((p) => p.name === selectedPG.name);
  const [customAdvice, setCustomAdvice] = useState<string | null>(null);
  const [isLoadingAdvice, setIsLoadingAdvice] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const idempotencyKeyRef = useRef<string>(generateClientUUID());

  useEffect(() => {
    if (loadedBook) return;
    let alive = true;
    setBookError('');
    apiFetch('/api/rag?action=falange')
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !Array.isArray(data.profiles)) throw new Error(data.error);
        loadedBook = data;
        if (alive) setBook(data);
      })
      .catch((err) => { if (alive) setBookError((err instanceof SyntaxError ? '' : err?.message) || 'Não foi possível abrir o livro agora.'); });
    return () => { alive = false; };
  }, [apiFetch, attempt]);

  // Busca sem ligar para acento, hífen ou maiúscula
  const wanted = plainName(searchQuery).split(' ').filter(Boolean);
  const filtered = FALANGE.filter((e) => {
    const text = plainName(`${e.name} ${e.search || ''}`);
    return wanted.every((w) => text.includes(w));
  });

  const handleSelectPomboGira = (name: string) => {
    setSelectedName(name);
    if (window.innerWidth < 768) setTimeout(() => cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    setCustomAdvice(null);
    setErrorMsg('');
    idempotencyKeyRef.current = generateClientUUID();
  };

  const handleRequestAdvice = async () => {
    if (!user) return;
    setErrorMsg('');

    if (user.credits < POMBO_GIRA_ADVICE_COST) {
      setErrorMsg(INSUFFICIENT_CREDITS_MESSAGE);
      return;
    }

    setIsLoadingAdvice(true);
    try {
      const res = await apiFetch('/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: 'Diga quem você é, como o livro ensina, e me dê um conselho para o meu momento de vida.',
          pomboGiraName: selectedPG.name,
          idempotencyKey: idempotencyKeyRef.current,
        })
      });

      const data = await res.json().catch(() => ({
        code: 'OPERATION_IN_PROGRESS',
        error: 'O servidor não respondeu agora. Espere um minuto e tente de novo.',
      }));
      if (!res.ok) {
        if (typeof data.newCreditsBalance === 'number') setUserCredits(data.newCreditsBalance);
        if (data.code !== 'OPERATION_IN_PROGRESS') {
          idempotencyKeyRef.current = generateClientUUID();
        }
        throw new Error(data.error || 'Erro ao conectar à entidade.');
      }

      if (!data.reply || typeof data.reply !== 'string') {
        idempotencyKeyRef.current = generateClientUUID();
        throw new Error('A entidade não retornou uma mensagem. Tente novamente.');
      }

      // Refresh idempotency key on success for subsequent advice
      idempotencyKeyRef.current = generateClientUUID();

      if (typeof data.newCreditsBalance === 'number') {
        setUserCredits(data.newCreditsBalance);
      }

      const title = `Conselho de ${selectedPG.name}`;
      addHistoryItem({
        id: data.readingId || `pg_${Date.now()}`,
        userId: user.uid,
        type: 'pombo_gira_advice',
        title,
        date: new Date().toISOString(),
        content: data.reply,
        creditsUsed: POMBO_GIRA_ADVICE_COST, // 5 créditos
      });

      // Se a pessoa já abriu outra entidade, o conselho fica só no histórico.
      if (shownRef.current === selectedPG.name) setCustomAdvice(data.reply);
    } catch (err: any) {
      if (shownRef.current === selectedPG.name) setErrorMsg(err.message || 'Falha ao canalizar conselho inédito.');
    } finally {
      setIsLoadingAdvice(false);
    }
  };

  return (
    <div id="mp_pombagiras_portal" className="mx-auto max-w-6xl px-4 py-8 text-white">
      {/* Title */}
      <div className="mb-8 text-center">
        <Sparkles className="mx-auto w-9 h-9 text-[#F5D67A] mb-2" />
        <h2 className="font-serif text-2xl md:text-4xl font-extrabold tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-white to-[#F5D67A]">
          Falange da Malandragem & Guardiões
        </h2>
        <p className="text-xs md:text-sm text-gray-300 max-w-xl mx-auto mt-2">
          Chega com respeito que a casa te apresenta: Zé Pelintra, as Pombagiras, os Exus e o povo cigano, com o ponto, a oferenda e a firmeza de cada um.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Busca e lista, só com quem está no livro */}
        <div className="rounded-xl border border-gray-800 bg-black/75 p-4 backdrop-blur-sm flex flex-col h-[500px]">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#D4AF37] mb-2">
            Pesquisa de Falangeiras ({filtered.length} encontradas)
          </span>

          <div className="relative mb-4">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" />
            <input
              id="pg_search_box"
              type="text"
              placeholder="Digite o nome (Ex: Zé Pelintra, Navalha, Lapa)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-md border border-gray-800 bg-gray-950 pl-10 pr-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {filtered.length === 0 && (
              <p className="text-xs text-gray-500 text-center py-6">Ninguém com este nome no livro.</p>
            )}
            {GROUPS.map((group) => {
              const list = filtered.filter((e) => e.group === group.id);
              return list.length === 0 ? null : (
                <div key={group.id} className="space-y-1.5">
                  <h3 className="pt-2 text-[10px] font-mono uppercase tracking-wider text-[#D4AF37]">{group.label}</h3>
                  {list.map(({ name }) => (
                    <button
                      key={name}
                      id={`pg_item_select_${plainName(name).replace(/ /g, '_')}`}
                      onClick={() => handleSelectPomboGira(name)}
                      className={`w-full text-left px-3 py-2 rounded text-xs tracking-wide transition-all ${
                        selectedPG.name === name
                          ? 'bg-red-950/60 border border-[#D4AF37]/50 text-white font-bold'
                          : 'text-gray-400 hover:text-white hover:bg-red-950/10'
                      }`}
                    >
                      🎩 {name}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Details & Advice Card */}
        <div ref={cardRef} className="md:col-span-2 flex flex-col gap-6 scroll-mt-20">
            <motion.div
              key={selectedPG.name}
              id="pombagira_profile_card"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="rounded-xl border border-[#D4AF37]/30 bg-gradient-to-b from-black to-red-950/15 p-6 backdrop-blur-sm shadow-[0_0_25px_rgba(139,0,0,0.15)]"
            >
              <div className="flex items-center justify-between border-b border-gray-900 pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">🎩</span>
                  <div>
                    <h3 className="font-serif text-lg md:text-xl font-bold text-[#D4AF37]">
                      {selectedPG.name}
                    </h3>
                    <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider">
                      {own?.realm || GROUPS.find((g) => g.id === selectedPG.group)?.label}
                    </span>
                  </div>
                </div>

                {own && (
                  <span className="rounded-full bg-red-950/40 border border-red-900/30 px-3 py-1 text-[10px] text-red-300 font-mono">
                    Atuação: {own.element}
                  </span>
                )}
              </div>

              {/* Attributes */}
              <div className="space-y-4 text-xs md:text-sm">
                {own && (
                  <>
                <div>
                  <h4 className="font-bold text-gray-300 uppercase text-[10px] tracking-wider mb-1 font-mono">Doutrina e Mistério</h4>
                  <p className="text-gray-200 leading-relaxed">{own.description}</p>
                </div>

                <div className="rounded-lg bg-black/60 border border-gray-900 p-4">
                  <h4 className="font-bold text-[#D4AF37] uppercase text-[10px] tracking-wider mb-1.5 font-mono">🍉 Oferenda de Sintonia & Respeito</h4>
                  <p className="text-gray-300 leading-relaxed text-xs">{own.offering}</p>
                </div>

                <div className="border-t border-gray-900 pt-4">
                  <h4 className="font-bold text-gray-300 uppercase text-[10px] tracking-wider mb-2 font-mono">💬 Conselho Espiritual Estável</h4>
                  <p className="text-gray-300 leading-relaxed italic border-l-2 border-[#D4AF37] pl-3">
                    "{own.advice}"
                  </p>
                </div>
                  </>
                )}

                {!book && !bookError && <p className="text-xs text-gray-400">Abrindo o livro...</p>}
                {bookError && (
                  <div className="text-xs text-gray-300 flex flex-wrap items-center gap-3">
                    <span>{bookError}</span>
                    <button onClick={() => setAttempt((n) => n + 1)} className="underline text-[#F5D67A] cursor-pointer">Tentar de novo</button>
                  </div>
                )}
                {book && profile && (
                  <div id="falange_livro" className="space-y-4">
                    {own && Object.keys(profile).length > 1 && (
                      <h4 className="border-t border-gray-900 pt-4 font-serif text-base font-bold text-[#F5D67A]">O que o livro traz</h4>
                    )}
                    {profile.about && <BookPart title="Quem é">{profile.about}</BookPart>}
                    {profile.points && (
                      <BookPart title="O que os pontos cantam">
                        {profile.points.map((p) => <p key={p}>{p}</p>)}
                      </BookPart>
                    )}
                    {profile.offering && (
                      <BookPart title="Oferenda">
                        <p>{profile.offering}</p>
                        {profile.place && <p><strong className="text-gray-100">Onde entregar:</strong> {profile.place}</p>}
                        {profile.second && <p><strong className="text-gray-100">Outra oferenda:</strong> {profile.second}</p>}
                        {book.offeringRule && <p className="text-[11px] text-gray-400">{book.offeringRule}</p>}
                      </BookPart>
                    )}
                    {profile.phalanx && (
                      <BookPart title="Falange">
                        {profile.phalanx.map((p) => <p key={p}>{p}</p>)}
                      </BookPart>
                    )}
                    {profile.works && (
                      <BookPart title={`Trabalhos, amarrações e banhos (${profile.works.length})`}>
                        <div id="falange_trabalhos" className="divide-y divide-white/10">
                          {profile.works.map((w) => (
                            <details key={`${selectedPG.name}-${w.title}`} className="group">
                              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 py-2 text-sm font-semibold text-gray-100 hover:text-[#F5D67A]">
                                <span className="whitespace-normal">{w.title}</span>
                                <span aria-hidden="true" className="text-lg text-[#D4AF37] group-open:rotate-45">+</span>
                              </summary>
                              <div className="pb-3">{w.text}</div>
                            </details>
                          ))}
                        </div>
                      </BookPart>
                    )}
                    {profile.seat && (
                      <BookPart title="Assentamento">
                        <p><strong className="text-gray-100">O que leva além da base:</strong> {profile.seat}</p>
                        {selectedPG.group === 'pombagira' && book.pombagiraSeat && <p>{book.pombagiraSeat}</p>}
                        {profile.slaughter && <p><strong className="text-gray-100">Matança:</strong> {profile.slaughter}</p>}
                        {book.seatBase && (
                          <details>
                            <summary className="cursor-pointer text-[#F5D67A]">Ver a base comum</summary>
                            <div className="mt-2">{book.seatBase}</div>
                          </details>
                        )}
                      </BookPart>
                    )}
                  </div>
                )}

                {/* Custom channeled advice section */}
                <div className="border-t border-gray-900 pt-5">
                  {customAdvice ? (
                    <motion.div
                      id="channeled_advice_result"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-lg border border-rose-900/30 bg-gradient-to-br from-red-950/20 to-black p-4 text-xs"
                    >
                      <h4 className="font-bold text-rose-400 uppercase text-[10px] tracking-wider mb-2 font-mono flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        Mensagem Canalizada em Tempo Real
                      </h4>
                      <ReadingViewer content={customAdvice} compact className="text-gray-100 text-sm" />
                    </motion.div>
                  ) : (
                    <div className="text-center">
                      {errorMsg && (
                        <div className="mb-3 rounded-md bg-red-950/20 border border-red-900/30 p-2.5 text-xs text-red-400 flex items-center justify-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{errorMsg}</span>
                        </div>
                      )}

                      <button
                        id="btn_request_channeled_advice"
                        onClick={handleRequestAdvice}
                        disabled={isLoadingAdvice}
                        className="w-full sm:w-auto px-6 py-2.5 rounded bg-gradient-to-r from-red-800 to-red-650 hover:from-red-700 hover:to-red-600 text-xs font-bold uppercase tracking-wider text-white border border-[#D4AF37]/40 shadow-md cursor-pointer transition-all hover:scale-103"
                      >
                        {isLoadingAdvice ? 'Canalizando...' : `Canalizar Conselho Inédito Exclusivo (${POMBO_GIRA_ADVICE_COST} Créditos)`}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
        </div>
      </div>
    </div>
  );
};

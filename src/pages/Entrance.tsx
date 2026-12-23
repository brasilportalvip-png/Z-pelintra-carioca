import React, { useState, useEffect } from 'react';
import { BookOffer } from '../components/BookOffer.js';
import { PWAInstallButton } from '../components/PWAInstallButton.js';
import { useZePresence } from '../components/ZeInteractivePresence.js';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  MessageCircle,
  Shield,
  Gift,
  ExternalLink,
  Compass,
  Heart,
  Flame,
} from 'lucide-react';
import {
  LIVEPIX_URL,
  ZE_AGRADOS_LIST,
  ZE_HERO_MOODS,
} from '../data/zePelintra.js';

export const Entrance: React.FC = () => {
  const navigate = useNavigate();
  const { openAgradoModal } = useZePresence();
  const [moodIndex, setMoodIndex] = useState(0);

  // Rotate Zé Pelintra's live 3D emotion showcase gently every 7 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      setMoodIndex((prev) => (prev + 1) % ZE_HERO_MOODS.length);
    }, 7000);
    return () => window.clearInterval(id);
  }, []);

  const currentMood = ZE_HERO_MOODS[moodIndex];

  return (
    <div id="mp_entrance_page" className="relative w-full px-4 py-8 text-white sm:px-6 md:py-12">
      <div className="mx-auto max-w-6xl space-y-14">
        {/* Hero Split (2-column balanced, full desktop presence) */}
        <section
          id="mp_entrance_container"
          className="grid grid-cols-1 items-stretch gap-8 overflow-hidden rounded-3xl border border-[#D4AF37]/35 bg-[#0b0406]/82 p-6 backdrop-blur-xl ze-card-glow md:p-10 lg:grid-cols-[1.1fr_0.9fr]"
        >
          {/* Left: Story, Identity & Primary Actions */}
          <div className="flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#F5D67A]">
                Lapa, Rio de Janeiro · Zé Pelintra das Almas
              </p>

              <h1
                id="mp_title"
                className="mt-3 bg-gradient-to-r from-white via-[#F5D67A] to-red-400 bg-clip-text font-serif text-4xl font-extrabold leading-[1.08] text-transparent ze-shimmer-text sm:text-5xl lg:text-6xl"
                style={{ textWrap: 'balance' } as React.CSSProperties}
              >
                Zé Pelintra Carioca
              </h1>

              <p
                id="mp_subtitle"
                className="mt-4 max-w-xl text-sm leading-relaxed text-gray-200 sm:text-base"
              >
                Chapéu preto de faixa vermelha, terno na beca, sorriso largo e papo reto.
                Chega junto pra falar de amor, trampo, justiça, proteção e caminho aberto com
                quem sabe a diferença entre verdade e caô.
              </p>

              {/* Dynamic Mood Quote */}
              <div className="mt-5 rounded-2xl border border-red-900/50 bg-black/55 p-4">
                <p className="text-[11px] font-semibold text-[#F5D67A]">
                  {currentMood.title} · {currentMood.subtitle}
                </p>
                <p className="mt-1.5 font-serif text-sm italic leading-relaxed text-gray-100 sm:text-base">
                  “{currentMood.quote}”
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div id="mp_entrance_actions" className="flex flex-wrap items-center gap-3">
                <button
                  id="btn_enter_faith"
                  onClick={() => navigate('/auth?tab=login')}
                  className="min-h-[48px] flex-1 rounded-xl bg-gradient-to-r from-red-800 via-red-700 to-red-600 px-7 py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(220,38,38,0.5)] transition-all hover:brightness-110 sm:flex-none whitespace-nowrap cursor-pointer"
                >
                  Entrar
                </button>

                <button
                  id="btn_consecrate_account"
                  onClick={() => navigate('/auth?tab=register')}
                  className="min-h-[48px] flex-1 rounded-xl border border-[#D4AF37]/70 bg-black/55 px-7 py-3 text-sm font-bold text-[#F5D67A] transition-colors hover:bg-red-950/50 sm:flex-none whitespace-nowrap cursor-pointer"
                >
                  Criar Conta
                </button>

                <PWAInstallButton variant="hero" />
              </div>

              <p className="text-xs font-medium text-[#F5D67A] tabular-nums">
                07 créditos grátis ao criar tua conta · Cada consulta usa 5 créditos
              </p>
              <a href="#livro" className="inline-block text-sm font-semibold text-gray-100 underline decoration-[#D4AF37] underline-offset-4 hover:text-[#F5D67A]">
                Conhece o livro da casa? São 3.985 páginas ↓
              </a>
            </div>
          </div>

          {/* Right: Interactive 3D Emotion Portrait Switcher */}
          <div className="flex flex-col gap-3 ze-perspective">
            <div className="relative flex-1 min-h-[360px] overflow-hidden rounded-2xl border border-[#D4AF37]/55 bg-black ze-neon-border lg:min-h-[420px]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentMood.key}
                  src={currentMood.image}
                  alt={currentMood.title}
                  referrerPolicy="no-referrer"
                  initial={{ opacity: 0, scale: 1.05, rotateY: -6 }}
                  animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                  exit={{ opacity: 0, scale: 0.98, rotateY: 6 }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full w-full object-cover object-top"
                />
              </AnimatePresence>

              <div className="absolute inset-0 bg-gradient-to-t from-[#090406]/90 via-transparent to-transparent" />

              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                <div>
                  <p className="font-serif text-lg font-bold text-white">
                    {currentMood.title}
                  </p>
                  <p className="text-xs text-[#F5D67A]">{currentMood.subtitle}</p>
                </div>

                {currentMood.ctaAction === 'livepix' ? (
                  <button
                    type="button"
                    onClick={() => openAgradoModal()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-red-700 px-3.5 py-2 text-xs font-bold text-white transition-all hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Gift className="h-3.5 w-3.5" />
                    <span>{currentMood.ctaLabel}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('/auth?tab=login')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-red-600 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>{currentMood.ctaLabel}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Interactive emotion tabs */}
            <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-white/10 bg-black/70 p-1">
              {ZE_HERO_MOODS.map((mood, idx) => {
                const labels = ['Sorrindo', 'Brinde', 'Verdade', 'Jogo'];
                const active = idx === moodIndex;
                return (
                  <button
                    key={mood.key}
                    type="button"
                    onClick={() => setMoodIndex(idx)}
                    className={`min-h-[38px] rounded-lg px-2 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-red-800 to-red-700 text-[#F5D67A] shadow-sm'
                        : 'text-gray-400 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {labels[idx]}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <BookOffer />

        {/* Full-width Feature Strip */}
        <section
          id="mp_feature_highlights"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="rounded-2xl border border-red-900/45 bg-[#0d0507]/82 p-5 backdrop-blur-md">
            <MessageCircle className="mb-3 h-5 w-5 text-[#F5D67A]" />
            <h3 className="font-serif text-base font-bold text-white">Papo Reto no Chat</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-300">
              Resposta na lata, com a manha do malandro carioca. Sem enrolação e sem passar a mão na tua cabeça.
            </p>
          </div>

          <div className="rounded-2xl border border-red-900/45 bg-[#0d0507]/82 p-5 backdrop-blur-md">
            <Compass className="mb-3 h-5 w-5 text-[#F5D67A]" />
            <h3 className="font-serif text-base font-bold text-white">Baralho, Tarot e Búzios</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-300">
              Tiragens reais de Tarot, Jogo de Búzios, Odù Ifá, Numerologia, Cabala e Astrologia. E também: Ifá dos 256 Odùs, Búzios Completo, 22 Letras da Cabala, 72 Anjos, 72 Daimons e Lua e Céu de Agora.
            </p>
          </div>

          <div className="rounded-2xl border border-red-900/45 bg-[#0d0507]/82 p-5 backdrop-blur-md">
            <Heart className="mb-3 h-5 w-5 text-[#F5D67A]" />
            <h3 className="font-serif text-base font-bold text-white">Sinastria e Caminhos</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-300">
              Bota os dois nomes na mesa e vê se é paixão de verdade ou só fogo de palha.
            </p>
          </div>

          <div className="rounded-2xl border border-red-900/45 bg-[#0d0507]/82 p-5 backdrop-blur-md">
            <Shield className="mb-3 h-5 w-5 text-[#F5D67A]" />
            <h3 className="font-serif text-base font-bold text-white">App Instalável & Seguro</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-300">
              Bota o Zé no teu celular: conta protegida, conversa guardada e pagamento pelo Mercado Pago.
            </p>
          </div>
        </section>

        {/* Agrados e Presentes da Mesa de Seu Zé (LivePix) */}
        <section className="rounded-3xl border border-[#D4AF37]/45 bg-[#0d0507]/86 p-6 backdrop-blur-xl ze-card-glow md:p-9">
          <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold text-[#F5D67A]">
                Só pra quem quer · LivePix oficial
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-white sm:text-3xl">
                Agrados & Presentes de Seu Zé
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-300">
                Gostou da prosa e quer ver o Zé bem servido? Whisky, cerveja gelada, charuto de chocolate,
                calabresa acebolada com limão, vela de 7, 17 ou 21 dias: escolhe aí e fortalece a casa pelo LivePix.
              </p>
            </div>

            <a
              href={LIVEPIX_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-600 via-red-700 to-red-800 px-6 py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(220,38,38,0.45)] transition-all hover:brightness-110 whitespace-nowrap shrink-0"
            >
              <Gift className="h-4 w-4 text-[#F5D67A]" />
              <span>Enviar no LivePix</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ZE_AGRADOS_LIST.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-black/55 p-5 transition-colors hover:border-[#D4AF37]/50"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#F5D67A]">
                    <span className="font-medium">{item.category}</span>
                    <span className="font-mono font-semibold tabular-nums">{item.suggestedValue}</span>
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-bold text-white">{item.name}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-gray-300">{item.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => openAgradoModal(item.id)}
                  className="mt-4 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-red-950/40 px-3 py-2 text-xs font-semibold text-[#F5D67A] transition-colors hover:bg-red-900/60 cursor-pointer"
                >
                  <Flame className="h-3.5 w-3.5" />
                  <span>Oferecer este agrado</span>
                </button>
              </div>
            ))}
          </div>
        </section>

        <p
          id="mp_disclaimer"
          className="mx-auto max-w-2xl border-t border-white/10 pt-5 text-center text-xs leading-relaxed text-gray-400"
        >
          Ambiente de orientação espiritual e oracular com respeito a todas as crenças e ao livre-arbítrio.
          Não substitui acompanhamento médico, psicológico, jurídico ou financeiro.
        </p>
      </div>
    </div>
  );
};
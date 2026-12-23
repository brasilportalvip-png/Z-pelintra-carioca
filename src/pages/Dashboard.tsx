import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useZePresence } from '../components/ZeInteractivePresence.js';
import { PWAInstallButton } from '../components/PWAInstallButton.js';
import { motion } from 'motion/react';
import {
  Coins,
  MessageCircle,
  Compass,
  Heart,
  Users,
  BookOpen,
  Gift,
  Library,
  History,
} from 'lucide-react';
import { ZE_IMAGES } from '../data/zePelintra.js';

export const Dashboard: React.FC = () => {
  const { user } = useApp();
  const { openAgradoModal } = useZePresence();
  const navigate = useNavigate();

  if (!user) return null;

  const shortcuts = [
    { to: '/readings', title: 'Oráculos', desc: 'Tarot, Búzios, Odù, Numerologia e Cabala', icon: Compass },
    { to: '/compatibility', title: 'Sintonia Amorosa', desc: 'Cruzamento de mapas e cartas do casal', icon: Heart },
    { to: '/pombagiras', title: 'Falange & Guardiões', desc: 'Malandros, Zé Pelintra e Pombagiras', icon: Users },
    { to: '/diary', title: 'Diário Espiritual', desc: 'Registre sonhos, sinais e experiências', icon: BookOpen },
    { to: '/library', title: 'Biblioteca', desc: 'Velas de 7 a 21 dias, ervas e fundamentos', icon: Library },
    { to: '/readings?historico=1', title: 'Minhas consultas', desc: 'Reveja suas leituras e conversas anteriores', icon: History },
    { to: '/credits', title: 'Créditos & Planos', desc: 'Recarga via Mercado Pago e Tarot completo', icon: Coins },
  ];

  return (
    <div id="mp_dashboard" className="mx-auto max-w-5xl px-4 py-8 text-white">
      <motion.div
        id="mp_simple_dashboard"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="grid grid-cols-1 items-center gap-6 rounded-3xl border border-[#D4AF37]/40 bg-[#0d0507]/85 p-6 backdrop-blur-xl ze-card-glow md:grid-cols-[180px_1fr] md:p-8"
      >
        <div className="mx-auto h-40 w-36 overflow-hidden rounded-2xl border border-[#D4AF37]/60 bg-black shadow-[0_0_25px_rgba(220,38,38,0.4)] md:h-48 md:w-44">
          <img
            src={ZE_IMAGES.sorrindo}
            alt="Zé Pelintra Carioca"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top"
          />
        </div>

        <div className="text-center md:text-left">
          <p className="text-xs font-semibold text-[#F5D67A]">
            Salve a Malandragem · Mesa aberta
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-white md:text-4xl">
            Bem-vindo, {user.fullName}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-gray-300">
            Chega junto que aqui não tem enrolação. Pergunte direto no chat ou escolha um dos oráculos da casa. Cada consulta utiliza 5 créditos.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 md:justify-start">
            <button
              id="btn_enter_maria_padilha_chat"
              type="button"
              onClick={() => navigate('/chat')}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-800 to-red-600 px-6 py-2.5 text-sm font-bold text-white shadow-[0_0_22px_rgba(220,38,38,0.45)] transition-all hover:brightness-110 cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Falar com Zé Pelintra</span>
            </button>

            <button
              type="button"
              onClick={() => openAgradoModal()}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/60 bg-black/60 px-5 py-2.5 text-sm font-bold text-[#F5D67A] transition-colors hover:bg-red-950/60 cursor-pointer"
            >
              <Gift className="h-4 w-4" />
              <span>Mandar agrado</span>
            </button>

            <PWAInstallButton variant="compact" />
          </div>
        </div>
      </motion.div>

      <div className="mt-6 flex items-center justify-between rounded-2xl border border-red-900/45 bg-black/65 px-5 py-3.5 text-sm">
        <span className="text-gray-300">Saldo disponível</span>
        <strong className="flex items-center gap-1.5 text-lg font-bold text-[#F5D67A] tabular-nums">
          <Coins className="h-4 w-4" />
          {user.credits} créditos
        </strong>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.to}
              type="button"
              onClick={() => navigate(item.to)}
              className="flex flex-col items-start rounded-2xl border border-white/10 bg-[#0d0507]/80 p-5 text-left transition-all hover:border-[#D4AF37]/50 hover:bg-red-950/30 cursor-pointer"
            >
              <Icon className="mb-3 h-5 w-5 text-[#F5D67A]" />
              <h3 className="font-serif text-lg font-bold text-white">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-gray-300">{item.desc}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
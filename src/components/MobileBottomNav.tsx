import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MessageCircle, Compass, Users, Gift, Coins } from 'lucide-react';
import { useApp } from '../contexts/AppContext.js';
import { useZePresence } from './ZeInteractivePresence.js';

export const MobileBottomNav: React.FC = () => {
  const { user } = useApp();
  const { openAgradoModal } = useZePresence();
  const location = useLocation();

  // Hide inside /chat so the message composer owns the thumb zone cleanly
  if (!user || location.pathname === '/chat') return null;

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav
      aria-label="Navegação principal mobile"
      className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 items-center border-t border-red-900/50 bg-[#090406]/95 px-1 pt-1.5 pb-safe backdrop-blur-lg md:hidden"
    >
      <Link
        to="/chat"
        className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
          isActive('/chat') ? 'text-[#F5D67A]' : 'text-gray-400 hover:text-white'
        }`}
      >
        <MessageCircle className="h-5 w-5" />
        <span>Chat</span>
      </Link>

      <Link
        to="/readings"
        className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
          isActive('/readings') ? 'text-[#F5D67A]' : 'text-gray-400 hover:text-white'
        }`}
      >
        <Compass className="h-5 w-5" />
        <span>Oráculos</span>
      </Link>

      <button
        type="button"
        onClick={() => openAgradoModal()}
        className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-[#F5D67A] cursor-pointer"
        aria-label="Enviar agrado para Zé Pelintra"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-red-700 to-amber-600 shadow-[0_0_12px_rgba(220,38,38,0.55)]">
          <Gift className="h-4 w-4 text-white" />
        </span>
        <span>Agrado</span>
      </button>

      <Link
        to="/pombagiras"
        className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
          isActive('/pombagiras') ? 'text-[#F5D67A]' : 'text-gray-400 hover:text-white'
        }`}
      >
        <Users className="h-5 w-5" />
        <span>Falange</span>
      </Link>

      <Link
        to="/credits"
        className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
          isActive('/credits') ? 'text-[#F5D67A]' : 'text-gray-400 hover:text-white'
        }`}
      >
        <Coins className="h-5 w-5" />
        <span>Créditos</span>
      </Link>
    </nav>
  );
};

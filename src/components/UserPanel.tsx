import React from 'react';
import { useNavigate } from 'react-router-dom';
import { formatBirthDate } from '../utils/readingText';
import { LogOut, Coins, Crown, Mail, Phone, Calendar, Gift, ExternalLink, Bell, BellOff, History } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useZePresence } from './ZeInteractivePresence.js';
import { ZE_IMAGES, LIVEPIX_URL } from '../data/zePelintra';

export const UserPanel: React.FC = () => {
  const { user, logout } = useApp();
  const navigate = useNavigate();
  const { popupsDisabled, setPopupsDisabled } = useZePresence();

  if (!user) return null;

  const planoAtual =
    user.lastPlanId === 'prata'
      ? 'Plano Prata'
      : user.lastPlanId === 'ouro'
      ? 'Plano Ouro'
      : user.lastPlanId === 'diamante'
      ? 'Plano Diamante'
      : 'Nenhum plano comprado ainda';

  return (
    <div className="w-full max-w-md mx-auto bg-[#0c0507]/95 border border-[#D4AF37]/50 rounded-2xl p-5 ze-card-glow text-white">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-full overflow-hidden border border-[#D4AF37]/70 bg-black shrink-0">
          <img
            src={ZE_IMAGES.logo}
            alt="Zé Pelintra Carioca"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="min-w-0">
          <h2 className="text-lg font-bold text-[#F5D67A] truncate">
            {user.fullName || 'Consulente'}
          </h2>
          <p className="text-xs text-gray-300">Painel no Portal de Zé Pelintra</p>
        </div>
      </div>

      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between bg-red-950/45 rounded-xl p-3 border border-red-900/60">
          <span className="flex items-center gap-2 text-gray-200">
            <Coins className="w-4 h-4 text-[#F5D67A]" />
            Créditos
          </span>
          <strong className="text-[#F5D67A] text-lg tabular-nums">{user.credits ?? 0}</strong>
        </div>

        <div className="flex items-center justify-between bg-red-950/45 rounded-xl p-3 border border-red-900/60">
          <span className="flex items-center gap-2 text-gray-200">
            <Crown className="w-4 h-4 text-[#F5D67A]" />
            Plano atual
          </span>
          <strong className="text-[#F5D67A] text-xs">{planoAtual}</strong>
        </div>

        <div className="bg-black/60 rounded-xl p-3 border border-white/10 space-y-2 text-xs">
          <p className="flex items-center gap-2 text-gray-200 break-all">
            <Mail className="w-4 h-4 shrink-0 text-red-400" />
            {user.email}
          </p>

          <p className="flex items-center gap-2 text-gray-200">
            <Phone className="w-4 h-4 shrink-0 text-red-400" />
            {user.phone || 'Telefone não informado'}
          </p>

          {user.birthDate && (
            <p className="flex items-center gap-2 text-gray-200 tabular-nums">
              <Calendar className="w-4 h-4 shrink-0 text-red-400" />
              {formatBirthDate(user.birthDate)} {user.birthTime ? `(${user.birthTime})` : ''}
            </p>
          )}
        </div>

        <div className="bg-black/60 rounded-xl p-3 border border-white/10 text-xs space-y-1 tabular-nums">
          <p><strong>Nível:</strong> {user.level || 1}</p>
          <p><strong>XP:</strong> {user.xp || 0}</p>
          <p><strong>Última compra:</strong> {user.lastPlanId ? planoAtual : 'Nenhuma'}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setPopupsDisabled(!popupsDisabled)}
        className="mt-4 w-full flex items-center justify-center gap-2 bg-black/70 hover:bg-zinc-900 text-gray-200 font-semibold py-2.5 rounded-xl border border-white/15 text-xs transition-all cursor-pointer"
      >
        {popupsDisabled ? (
          <>
            <Bell className="w-4 h-4 text-[#F5D67A]" />
            <span>Ativar aparições automáticas</span>
          </>
        ) : (
          <>
            <BellOff className="w-4 h-4 text-gray-400" />
            <span>Silenciar aparições automáticas</span>
          </>
        )}
      </button>

      <a
        href={LIVEPIX_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2.5 w-full flex items-center justify-center gap-2 bg-gradient-to-r from-amber-600 to-red-700 hover:brightness-110 text-white font-bold py-3 rounded-xl text-xs transition-all"
      >
        <Gift className="w-4 h-4" />
        <span>Apoio voluntário no LivePix (opcional)</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </a>

      <button
        type="button"
        onClick={() => navigate('/readings?historico=1')}
        className="mt-2.5 w-full flex items-center justify-center gap-2 bg-black/70 hover:bg-zinc-900 text-[#F5D67A] font-bold py-3 rounded-xl border border-[#D4AF37]/40 text-xs transition-all cursor-pointer"
      >
        <History className="w-4 h-4" />
        <span>Minhas consultas</span>
      </button>

      {user.role === 'admin' && (
        <button
          type="button"
          onClick={() => navigate('/admin')}
          className="mt-3 w-full flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-[#F5D67A] font-bold py-3 rounded-xl border border-[#D4AF37]/40 text-xs transition-all cursor-pointer"
        >
          Painel Administrativo
        </button>
      )}

      <button
        onClick={logout}
        className="mt-3 w-full flex items-center justify-center gap-2 bg-red-900/70 hover:bg-red-800 text-white font-bold py-3 rounded-xl border border-red-700/60 text-xs transition-all cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>Sair da conta</span>
      </button>
    </div>
  );
};
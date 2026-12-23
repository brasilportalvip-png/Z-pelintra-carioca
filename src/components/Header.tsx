import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../contexts/AppContext.js';
import { useZePresence } from './ZeInteractivePresence.js';
import { PWAInstallButton } from './PWAInstallButton.js';
import { ZE_IMAGES } from '../data/zePelintra.js';
import { Coins, LogOut, ShieldAlert, Gift } from 'lucide-react';

export const Header: React.FC = () => {
  const { user, logout } = useApp();
  const { openAgradoModal, agradoCall } = useZePresence();
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = user?.role === 'admin';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinks = [
    { to: '/chat', label: 'Chat' },
    { to: '/readings', label: 'Oráculos' },
    { to: '/pombagiras', label: 'Falange' },
    { to: '/compatibility', label: 'Sintonia' },
    { to: '/diary', label: 'Diário' },
    { to: '/cerebro', label: 'Cérebro' },
  ];

  return (
    <header
      id="mp_premium_header"
      className="sticky top-0 z-40 w-full border-b border-red-900/45 bg-[#090406]/90 px-4 py-2 backdrop-blur-md pt-safe"
    >
      <div className="mx-auto flex h-12 max-w-7xl items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand mark */}
        <Link
          to={user ? '/chat' : '/'}
          className="flex min-w-0 items-center gap-2.5 whitespace-nowrap shrink-0"
        >
          <img
            src={ZE_IMAGES.logo}
            alt="Zé Pelintra Carioca"
            referrerPolicy="no-referrer"
            className="h-9 w-9 shrink-0 rounded-full border border-[#D4AF37]/70 object-cover shadow-[0_0_14px_rgba(220,38,38,0.45)]"
          />
          <span className="truncate bg-gradient-to-r from-[#F5D67A] via-white to-red-400 bg-clip-text font-serif text-base font-bold tracking-tight text-transparent md:text-lg">
            Zé Pelintra Carioca
          </span>
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        {user ? (
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
            {navLinks.map((item) => {
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative whitespace-nowrap shrink-0 py-1 transition-colors ${
                    isActive
                      ? 'text-[#F5D67A] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-[#D4AF37]'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : (
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-300">
            <Link to="/cerebro" className="hover:text-[#F5D67A] whitespace-nowrap shrink-0 transition-colors">
              Cérebro
            </Link>
            <Link to="/privacidade" className="hover:text-white whitespace-nowrap shrink-0 transition-colors">
              Privacidade
            </Link>
            <Link to="/termos" className="hover:text-white whitespace-nowrap shrink-0 transition-colors">
              Termos
            </Link>
            <button
              type="button"
              onClick={() => openAgradoModal()}
              className="hover:text-[#F5D67A] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Agrados
            </button>
          </nav>
        )}

        {/* Zone 3: Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden sm:block">
            <PWAInstallButton variant="compact" />
          </div>

          {user ? (
            <>
              <Link
                id="header_credits_badge"
                to="/credits"
                className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-red-950/60 px-3 py-1.5 text-xs font-bold text-[#F5D67A] transition-colors hover:border-[#D4AF37] whitespace-nowrap shrink-0 tabular-nums"
                title="Seus créditos espirituais"
              >
                <Coins className="h-3.5 w-3.5" />
                <span>{user.credits}</span>
              </Link>

              {isAdmin && (
                <Link
                  id="nav_link_admin"
                  to="/admin"
                  className="hidden sm:flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/35 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-900/40 whitespace-nowrap shrink-0"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Admin</span>
                </Link>
              )}

              <button
                id="header_logout_btn"
                onClick={handleLogout}
                title="Sair da conta"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-900/50 bg-red-950/40 text-red-200 transition-colors hover:bg-red-900/60 hover:text-white cursor-pointer"
                aria-label="Sair"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => openAgradoModal()}
              className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-red-800 to-red-700 px-3.5 py-1.5 text-xs font-bold text-white transition-all hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Gift className="h-3.5 w-3.5 text-[#F5D67A]" />
              <span className="sm:hidden">Agrado</span>
              <span className="hidden sm:inline">{agradoCall}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

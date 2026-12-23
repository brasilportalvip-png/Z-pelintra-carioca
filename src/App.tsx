import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { AppProvider, useApp } from './contexts/AppContext.js';
import { BackgroundEffects } from './components/BackgroundEffects.js';
import { Header } from './components/Header.js';
import { MobileBottomNav } from './components/MobileBottomNav.js';
import { ErrorBoundary } from './components/ErrorBoundary.js';
import { SpecialOrderReturn } from './components/SpecialTarotPlan.js';
import { ZePresenceProvider } from './components/ZeInteractivePresence.js';
import { CookieNotice } from './components/CookieNotice.js';
import { PageHead } from './components/PageHead.js';
import { openCookieNotice } from './utils/consent.js';
import { OfflineIndicator } from './components/OfflineIndicator.js';
import { LIVEPIX_URL } from './data/zePelintra.js';

// Core Pages
import { Entrance } from './pages/Entrance.js';
import { Auth } from './pages/Auth.js';
import { CompleteProfile } from './pages/CompleteProfile.js';
import { Chat } from './pages/Chat.js';
import { CreditsStore } from './pages/CreditsStore.js';
import { AdminPanel } from './pages/AdminPanel.js';
import { PrivacyPolicy } from './pages/PrivacyPolicy.js';
import { TermsOfService } from './pages/TermsOfService.js';

// Lazy loaded feature pages
const Readings = lazy(() => import('./pages/Readings.js').then((m) => ({ default: m.Readings })));
const PomboGiras = lazy(() => import('./pages/PomboGiras.js').then((m) => ({ default: m.PomboGiras })));
const LoveCompatibility = lazy(() => import('./pages/LoveCompatibility.js').then((m) => ({ default: m.LoveCompatibility })));
const Diary = lazy(() => import('./pages/Diary.js').then((m) => ({ default: m.Diary })));
const Library = lazy(() => import('./pages/Library.js').then((m) => ({ default: m.Library })));
const Dashboard = lazy(() => import('./pages/Dashboard.js').then((m) => ({ default: m.Dashboard })));
const KnowledgeBrain = lazy(() => import('./pages/KnowledgeBrain.js').then((m) => ({ default: m.KnowledgeBrain })));

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady } = useApp();
  const { pathname, search } = useLocation();
  // Ao abrir ou recarregar, o login leva um instante para voltar: espera antes de mandar entrar.
  if (!authReady) return <LoadingFallback />;
  if (!user) return <Navigate to={`/auth?tab=login&next=${encodeURIComponent(pathname + search)}`} replace />;
  // Conta criada pelo Google: os oráculos precisam da data de nascimento.
  return user.birthDate ? <>{children}</> : <CompleteProfile />;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady } = useApp();
  const { pathname } = useLocation();
  if (!authReady) return <LoadingFallback />;
  if (!user) return <Navigate to={`/auth?tab=login&next=${encodeURIComponent(pathname)}`} replace />;
  return user.role === 'admin' ? <>{children}</> : <Navigate to="/chat" replace />;
};

function LoadingFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-[#F5D67A] font-serif text-base">
      Abrindo a mesa de Zé Pelintra...
    </div>
  );
}

function AppContent() {
  const location = useLocation();
  const isChat = location.pathname === '/chat';

  // Cada página abre do começo, não na altura em que a anterior estava.
  useEffect(() => {
    if (location.hash) {
      const id = window.setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView(), 80);
      return () => window.clearTimeout(id);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname, location.hash]);

  return (
    <div className="relative min-h-screen font-sans antialiased text-white selection:bg-red-800 selection:text-white flex flex-col justify-between overflow-x-hidden">
      <PageHead />
      <BackgroundEffects />

      {!isChat && <Header />}

      <main className={`relative z-10 w-full flex-1 ${!isChat ? 'pb-20 md:pb-0' : ''}`}>
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
            <Route path="/" element={<Entrance />} />
            <Route path="/auth" element={<Auth />} />

            <Route
              path="/chat"
              element={
                <PrivateRoute>
                  <Chat />
                </PrivateRoute>
              }
            />

            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              }
            />

            <Route
              path="/readings"
              element={
                <PrivateRoute>
                  <Readings />
                </PrivateRoute>
              }
            />

            <Route
              path="/pombagiras"
              element={
                <PrivateRoute>
                  <PomboGiras />
                </PrivateRoute>
              }
            />

            <Route
              path="/compatibility"
              element={
                <PrivateRoute>
                  <LoveCompatibility />
                </PrivateRoute>
              }
            />

            <Route
              path="/diary"
              element={
                <PrivateRoute>
                  <Diary />
                </PrivateRoute>
              }
            />

            <Route
              path="/library"
              element={
                <PrivateRoute>
                  <Library />
                </PrivateRoute>
              }
            />

            <Route
              path="/credits"
              element={
                <PrivateRoute>
                  <CreditsStore />
                </PrivateRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminPanel />
                </AdminRoute>
              }
            />

            <Route path="/cerebro" element={<AdminRoute><KnowledgeBrain /></AdminRoute>} />
            <Route path="/privacidade" element={<PrivacyPolicy />} />
            <Route path="/termos" element={<TermsOfService />} />

            <Route path="/login" element={<Navigate to="/auth?tab=login" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      <MobileBottomNav />
      <SpecialOrderReturn />
      <OfflineIndicator />
      <CookieNotice />

      {!isChat && (
        <footer className="relative z-20 border-t border-red-950/70 bg-[#080405]/95 py-8 px-4 text-center text-xs text-gray-400">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-col items-center md:items-start">
              <span className="font-serif text-sm text-[#F5D67A] font-bold">
                Zé Pelintra Carioca — Portal das Almas
              </span>
              <p className="text-[11px] text-gray-400 mt-1 max-w-md">
                Conversa franca, respeito a todas as crenças e ao livre-arbítrio.
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-5 text-xs text-gray-300">
              <Link to="/" className="hover:text-[#F5D67A] transition-colors">Início</Link>
              <a href={LIVEPIX_URL} target="_blank" rel="noopener noreferrer" className="text-[#F5D67A] hover:underline">
                Agrados (LivePix)
              </a>
              <a href="/guia" className="hover:text-[#F5D67A] transition-colors">Guias</a>
              <Link to="/privacidade" className="hover:text-[#F5D67A] transition-colors">Privacidade (LGPD)</Link>
              <Link to="/termos" className="hover:text-[#F5D67A] transition-colors">Termos de Uso</Link>
              <button type="button" onClick={openCookieNotice} className="hover:text-[#F5D67A] transition-colors cursor-pointer">Cookies</button>
              <a href="/excluir-conta" className="hover:text-[#F5D67A] transition-colors">Excluir conta</a>
              <a href="mailto:brasilportalvip@gmail.com" className="hover:text-[#F5D67A] transition-colors">Suporte</a>
            </div>
          </div>

          <div className="mt-6 border-t border-zinc-900 pt-4 text-[11px] text-gray-400">
            © {new Date().getFullYear()} Portal Vip Brasil. Todos os direitos reservados.
          </div>
        </footer>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <ZePresenceProvider>
            <AppContent />
          </ZePresenceProvider>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}

import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall.js';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 left-4 z-[99980] flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-950/95 px-3.5 py-2 text-xs font-semibold text-amber-100 shadow-lg backdrop-blur-md md:bottom-4">
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-300" />
      <span>Modo offline — exibindo conteúdo salvo.</span>
    </div>
  );
};

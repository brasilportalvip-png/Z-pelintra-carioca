import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.js';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'hero';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  const buttonClasses =
    variant === 'hero'
      ? 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/60 bg-black/75 px-5 py-2.5 text-xs font-bold tracking-wide text-[#F5D67A] transition-colors hover:bg-red-950/60 hover:text-white whitespace-nowrap shrink-0 cursor-pointer'
      : 'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-red-950/50 px-3 py-1.5 text-xs font-semibold text-[#F5D67A] transition-colors hover:bg-red-900/60 whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`${buttonClasses} ${className}`}
        aria-label="Baixar aplicativo no celular"
      >
        {isIOS ? <Smartphone className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
        <span>{variant === 'hero' ? 'Baixar App no Celular' : 'Baixar App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[99990] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Como instalar o aplicativo"
        >
          <div className="relative w-full max-w-sm rounded-2xl border border-[#D4AF37]/50 bg-[#0f0809] p-6 text-white shadow-2xl ze-card-glow">
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-3 flex items-center gap-2 text-[#D4AF37]">
              <Smartphone className="h-5 w-5" />
              <h3 className="font-serif text-lg font-bold">Instalar Zé Pelintra no celular</h3>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm leading-relaxed text-gray-200">
                <li>1. No Safari, toque no botão <strong>Compartilhar</strong> na barra inferior.</li>
                <li>2. Role a lista e toque em <strong>Adicionar à Tela de Início</strong>.</li>
                <li>3. Confirme em <strong>Adicionar</strong> para ter o app direto no celular.</li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm leading-relaxed text-gray-200">
                <li>1. Abra o menu do navegador (três pontos no canto superior).</li>
                <li>2. Toque em <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</li>
                <li>3. Confirme para abrir Zé Pelintra Carioca em tela cheia como app.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-gradient-to-r from-red-800 to-red-700 py-2.5 text-sm font-bold text-white transition-colors hover:from-red-700 hover:to-red-600 cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
};

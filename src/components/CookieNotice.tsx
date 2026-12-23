import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cookieChoice, onCookieAsk, setCookieChoice, type CookieChoice } from '../utils/consent.js';

/** Aviso de cookies: recusar é tão fácil quanto aceitar. */
export const CookieNotice: React.FC = () => {
  const [open, setOpen] = useState(() => cookieChoice() === null);
  useEffect(() => onCookieAsk(() => setOpen(true)), []);
  if (!open) return null;

  const choose = (choice: CookieChoice) => {
    setCookieChoice(choice);
    setOpen(false);
  };

  return (
    <div id="cookie_notice" role="dialog" aria-label="Aviso de cookies" className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-xl rounded-2xl border border-[#D4AF37]/60 bg-[#0d0608]/98 p-4 text-white shadow-2xl md:bottom-5">
      <p className="text-sm leading-relaxed text-gray-200">
        <strong className="text-[#F5D67A]">Papo reto sobre cookies:</strong> a casa usa os necessários pra tua conta funcionar. Se tu deixar, a gente também conta as visitas. Propaganda, nenhuma.{' '}
        <Link to="/privacidade" className="underline text-[#F5D67A]">Saber mais</Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => choose('needed')} className="min-h-[44px] rounded-xl border border-[#D4AF37]/60 bg-black/60 px-3 text-xs font-bold text-[#F5D67A] cursor-pointer">Só os necessários</button>
        <button type="button" onClick={() => choose('all')} className="min-h-[44px] rounded-xl bg-red-800 px-3 text-xs font-bold text-white cursor-pointer">Já é, pode contar</button>
      </div>
    </div>
  );
};

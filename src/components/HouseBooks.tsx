import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import type { RagBookRecord } from '../types/rag.js';
import { LIVRO, LIVRO_PARTES } from '../data/livro.js';

/** O que visitante e cliente veem em /cerebro: os livros da casa, sem as ferramentas do administrador. */
export const HouseBooks: React.FC<{ books: RagBookRecord[]; signedIn: boolean; loading: boolean; error: string | null; onRetry: () => void }> = ({ books, signedIn, loading, error, onRetry }) => (
  <div className="mx-auto max-w-5xl px-4 py-8 text-white">
    <h1 className="font-serif text-2xl font-bold text-[#F5D67A] md:text-4xl">Os livros da casa</h1>
    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-200 md:text-base">
      É deles que saem as respostas de Seu Zé: o que o jogo mostra, ele explica com o que está escrito aqui.
    </p>

    {signedIn && (
      <div className="mt-6">
        {loading ? (
          <p className="text-sm text-gray-300">Abrindo a estante...</p>
        ) : error ? (
          <div className="rounded-xl border border-red-700/70 bg-red-950/50 p-4 text-sm text-red-100">
            <p>{error}</p>
            <button type="button" onClick={onRetry} className="mt-3 min-h-[44px] rounded-xl border border-white/25 px-4 text-sm font-semibold cursor-pointer">Tentar de novo</button>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {books.map((b) => (
              <li key={b.bookId} className="flex items-start gap-3 rounded-2xl border border-[#D4AF37]/35 bg-[#0d0608]/90 p-4">
                <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" />
                <div className="min-w-0">
                  <p className="break-words font-serif text-base font-bold">{b.title}</p>
                  <p className="mt-0.5 text-sm text-gray-300">{b.author}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    )}

    <div className="mt-6 flex flex-col gap-6 rounded-3xl border border-[#D4AF37]/40 bg-[#0d0608]/95 p-6 md:flex-row">
      <img src={LIVRO.cover} alt={`Capa do livro ${LIVRO.title}, de ${LIVRO.author}`} className="mx-auto w-40 shrink-0 self-start rounded-lg md:mx-0 md:w-52" />
      <div>
        <h2 className="font-serif text-xl font-bold md:text-2xl">{LIVRO.title}</h2>
        <p className="mt-1 text-sm text-gray-300">{LIVRO.subtitle}. {LIVRO.pages} páginas.</p>
        <ul className="mt-4 grid gap-x-6 gap-y-1.5 text-sm text-gray-200 sm:grid-cols-2">
          {LIVRO_PARTES.map(([name]) => <li key={name}>{name}</li>)}
        </ul>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/#livro" className="inline-flex min-h-[44px] items-center rounded-xl bg-gradient-to-r from-amber-500 to-[#D4AF37] px-5 text-sm font-bold text-black">Conhecer o livro</Link>
          <Link to={signedIn ? '/chat' : '/auth?tab=register'} className="inline-flex min-h-[44px] items-center rounded-xl border border-[#D4AF37]/50 px-5 text-sm font-bold text-[#F5D67A]">
            {signedIn ? 'Conversar com Seu Zé' : 'Criar conta'}
          </Link>
        </div>
      </div>
    </div>
  </div>
);

import React, { useState } from 'react';
import { BookOpen, Check, ExternalLink, Mail } from 'lucide-react';
import { LIVRO, LIVRO_PARTES } from '../data/livro.js';
import { LIVEPIX_URL } from '../data/zePelintra.js';

const SUBJECT = 'Comprei o livro Zé Pelintra Carioca';
const BODY = [
  'Salve! Paguei o livro Zé Pelintra Carioca (PDF) pelo LivePix e quero receber.',
  '',
  'Meu nome:',
  'E-mail para receber o PDF:',
  'Data e hora do pagamento:',
  '',
  '(anexe aqui o comprovante)',
].join('\n');

/** Usa o mesmo contato do botão Suporte, no rodapé: se ele mudar, muda aqui junto. */
function openSupport(): boolean {
  const link = document.querySelector<HTMLAnchorElement>('footer a[href^="mailto:"]');
  if (!link) return false;
  window.location.href = `${link.href.split('?')[0]}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(BODY)}`;
  return true;
}

const BuyLink: React.FC<{ id: string }> = ({ id }) => (
  <a
    id={id}
    href={LIVEPIX_URL}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-[#D4AF37] to-amber-600 px-7 py-3 text-base font-extrabold text-black shadow-[0_0_30px_rgba(212,175,55,0.45)] transition-all hover:brightness-110 sm:w-auto"
  >
    <BookOpen className="h-5 w-5" />
    <span className="whitespace-nowrap">Quero o livro por R$ {LIVRO.price}</span>
    <ExternalLink className="h-4 w-4" />
  </a>
);

export const BookOffer: React.FC = () => {
  const [hint, setHint] = useState(false);

  return (
    <section id="livro" aria-labelledby="livro_titulo" className="scroll-mt-20 overflow-hidden rounded-3xl border border-[#D4AF37]/60 bg-[radial-gradient(circle_at_20%_10%,#4a2412_0%,#1b0b07_45%,#0b0406_100%)] p-6 ze-card-glow md:p-10">
      <div className="grid items-center gap-8 lg:grid-cols-[320px_1fr] lg:gap-12">
        <div className="mx-auto w-52 sm:w-64 lg:w-full" style={{ perspective: '1100px' }}>
          <img
            src={LIVRO.cover}
            width={640}
            height={905}
            loading="lazy"
            alt="Capa do livro Zé Pelintra Carioca, de Flavio Costa"
            className="w-full rounded-r-lg rounded-l-sm border-l-4 border-[#2a130a] shadow-[18px_22px_45px_rgba(0,0,0,0.75)] transition-transform duration-500 [transform:rotateY(-16deg)] hover:[transform:rotateY(0deg)] motion-reduce:transition-none"
          />
        </div>

        <div>
          <p className="text-sm font-semibold text-[#F5D67A]">O livro que tá por trás de toda consulta desta casa</p>
          <h2 id="livro_titulo" className="mt-2 font-serif text-3xl font-extrabold leading-tight text-white sm:text-4xl lg:text-5xl" style={{ textWrap: 'balance' } as React.CSSProperties}>
            Uma biblioteca inteira de axé num livro só
          </h2>
          <p className="mt-4 text-base leading-relaxed text-gray-200">
            Se liga: o que muito filho de santo leva a vida catando em caderno velho, conversa de mais velho e livro esgotado
            tá aqui, organizado, em português e na palma da tua mão. São <strong className="text-white">{LIVRO.pages} páginas</strong> que
            vão do Ifá à Jurema, de Exu a São Cipriano, dos búzios ao tarot.
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            {[[LIVRO.pages, 'páginas em PDF'], ['256', 'odùs de Ifá'], ['666', 'ebós reunidos'], ['12', 'partes completas']].map(([n, t]) => (
              <div key={t} className="flex flex-col-reverse border-l-2 border-[#D4AF37]/60 pl-3">
                <dt className="text-xs text-gray-300">{t}</dt>
                <dd className="font-serif text-2xl font-bold tabular-nums text-[#F5D67A]">{n}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center">
            <BuyLink id="btn_comprar_livro" />
            <p className="text-sm leading-snug text-gray-200">
              Sai por <strong className="text-white">menos de 10 centavos a página</strong>.<br />Pagamento único, o livro é teu.
            </p>
          </div>
        </div>
      </div>

      <h3 className="mt-12 font-serif text-2xl font-bold text-white">O que tem lá dentro</h3>
      <ol className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {LIVRO_PARTES.map(([title, text]) => (
          <li key={title} className="border-t border-[#D4AF37]/25 pt-3">
            <strong className="font-serif text-lg text-[#F5D67A]">{title}</strong>
            <p className="mt-0.5 text-sm leading-relaxed text-gray-300">{text}</p>
          </li>
        ))}
      </ol>

      <div className="mt-12 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <h3 className="font-serif text-2xl font-bold text-white">É pra tu, se…</h3>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-gray-200">
            {[
              'Tu joga búzios, tarot ou baralho e quer responder com fundamento, não com achismo.',
              'Tu é de terreiro e quer estudar em casa, no teu tempo, sem depender de pedaço solto da internet.',
              'Tu tá chegando agora e quer entender a religião pela raiz, sem medo e sem preconceito.',
              'Tu trabalha com atendimento ou conteúdo e precisa de uma base digital de verdade: o texto é pesquisável, dividido em partes e capítulos.',
            ].map((t) => (
              <li key={t} className="flex gap-3"><Check className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" /><span>{t}</span></li>
            ))}
          </ul>
          <blockquote className="mt-6 font-serif text-lg italic leading-relaxed text-[#F5D67A]">
            “Quem sabe, sabe. Quem não sabe procura no livro, parceiro. E esse aí eu assino embaixo.”
          </blockquote>
        </div>

        <div>
          <h3 className="font-serif text-2xl font-bold text-white">Como comprar, mole, mole</h3>
          <ol className="mt-4 space-y-4 text-sm leading-relaxed text-gray-200">
            {[
              ['Paga no LivePix', `Toca no botão, põe o valor de R$\u00a0${LIVRO.price},00 e escreve LIVRO na mensagem.`],
              ['Manda o comprovante', 'Pelo Suporte ou por e-mail, com teu nome e o e-mail onde quer receber.'],
              ['Recebe o PDF', 'Pagamento conferido, o livro chega no teu e-mail. Lê no celular, no tablet ou no computador.'],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D4AF37] font-bold text-black">{i + 1}</span>
                <span><strong className="block text-base text-white">{t}</strong>{d}</span>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
            <BuyLink id="btn_comprar_livro_2" />
            <button
              id="btn_livro_comprovante"
              type="button"
              onClick={() => setHint(openSupport())}
              className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/60 bg-black/50 px-5 text-sm font-bold text-[#F5D67A] cursor-pointer hover:bg-black/80"
            >
              <Mail className="h-4 w-4" /> Já paguei: enviar comprovante
            </button>
          </div>
          {hint && <p role="status" className="mt-3 text-sm text-gray-200">Se o e-mail não abriu, toca em <strong>Suporte</strong>, lá no rodapé.</p>}
          <p className="mt-4 text-xs leading-relaxed text-gray-400">
            Produto digital em PDF, sem versão impressa. A compra do livro não dá créditos no site. Conteúdo de estudo e tradição: não promete resultado e não substitui cuidado médico, psicológico ou jurídico.
          </p>
        </div>
      </div>
    </section>
  );
};

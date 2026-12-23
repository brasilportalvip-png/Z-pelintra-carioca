import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { motion } from 'motion/react';
import { 
  Compass, Coins, Calendar, User, FileText, ChevronRight, HelpCircle, Check, Printer, ArrowLeft, RefreshCw, AlertTriangle
} from 'lucide-react';
import { ORACLE_TITLES } from '../config/oracleTitles';
import { ReadingViewer } from '../components/ReadingViewer';
import { formatBirthDate, readingToPrintHtml } from '../utils/readingText';
import {
  READING_CONSULTATION_COST,
  INSUFFICIENT_CREDITS_MESSAGE,
} from '../config/pricing';

function generateClientUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idemp_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/** Final do número da consulta guardada: o mesmo PDF sai sempre com o mesmo código. */
const codeOf = (id?: string) => String(id || '').replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase();

export const Readings: React.FC = () => {
  const { user, history, apiFetch, setUserCredits, addHistoryItem } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const viewId = searchParams.get('view');
  const [showHistory, setShowHistory] = useState(searchParams.get('historico') === '1');
  const [readingDate, setReadingDate] = useState<string>(new Date().toISOString());
  const [readingCode, setReadingCode] = useState('');

  const [activeReading, setActiveReading] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [readingResult, setReadingResult] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTitle, setActiveTitle] = useState('Leitura Espiritual');

  // Question / Context for the oracle
  const [question, setQuestion] = useState('');

  // Fields for a specific person involved in the query
  const [hasSpecificPerson, setHasSpecificPerson] = useState(false);
  const [specificPersonName, setSpecificPersonName] = useState('');
  const [specificPersonDate, setSpecificPersonDate] = useState('');
  const [specificPersonRelationship, setSpecificPersonRelationship] = useState('outro');

  const idempotencyKeyRef = useRef<string>(generateClientUUID());

  // Os botões ficam lá embaixo na lista: sobe para a pessoa ver o andamento, a leitura ou o aviso.
  useEffect(() => {
    if (isLoading || readingResult || errorMsg) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [isLoading, readingResult, errorMsg]);

  // If viewing a history item, load it.
  // Do not clear a newly generated reading when history changes.
  useEffect(() => {
    if (viewId && history.length > 0) {
      const item = history.find(h => h.id === viewId);
      if (item) {
        setReadingResult(item.content);
        setActiveReading(item.type);
        setActiveTitle(item.title);
        setReadingDate(item.date);
        setReadingCode(codeOf(item.id));
        }
    }
  }, [viewId, history]);

  const oracleOptions = [
    {
      id: 'odu',
      title: 'Odù Ifá Regente',
      desc: 'Uma caída de búzios que revela o Odù que rege o seu momento.',
      cost: READING_CONSULTATION_COST,
      icon: '✨'
    },
    {
      id: 'buzios',
      title: 'Jogo de Búzios',
      desc: 'Consulta às conchas sagradas e revelação da influência dos Orixás.',
      cost: READING_CONSULTATION_COST,
      icon: '🐚'
    },
    {
      id: 'tarot',
      title: 'Tarot das Três Cartas',
      desc: 'Visualização completa do passado, presente e tendências futuras.',
      cost: READING_CONSULTATION_COST,
      icon: '🃏'
    },
    {
      id: 'baralho_cigano',
      title: 'Baralho Cigano (36 Cartas)',
      desc: 'Tiragem prática e direta de três cartas do Lenormand para cenário, desafio e direção.',
      cost: READING_CONSULTATION_COST,
      icon: '🎴',
      badge: 'NOVO'
    },
    {
      id: 'baralho_tradicional',
      title: 'Baralho Tradicional (52 Cartas)',
      desc: 'A mesa clássica de Copas, Ouros, Espadas e Paus no estilo da boemia carioca.',
      cost: READING_CONSULTATION_COST,
      icon: '♠️',
      badge: 'NOVO'
    },
    {
      id: 'moedas',
      title: 'Oráculo das 3 Moedas',
      desc: 'As três moedas jogadas seis vezes, formando um dos 64 hexagramas do I Ching, como o livro ensina.',
      cost: READING_CONSULTATION_COST,
      icon: '🪙',
      badge: 'NOVO'
    },
    {
      id: 'dados',
      title: 'Oráculo dos 3 Dados',
      desc: 'Três dados lançados e a soma lida pela tabela dos antigos livros de sorte.',
      cost: READING_CONSULTATION_COST,
      icon: '🎲',
      badge: 'NOVO'
    },
    {
      id: 'numerology',
      title: 'Numerologia da Alma',
      desc: 'Mapa numérico completo com sua missão de vida e desafios cármicos.',
      cost: READING_CONSULTATION_COST,
      icon: '🔢'
    },
    {
      id: 'cabala',
      title: 'Cabala e Anjo Guardião',
      desc: 'Sua esfera na Árvore da Vida, Arcanjo regente e anjo protetor.',
      cost: READING_CONSULTATION_COST,
      icon: '🌌'
    },
    {
      id: 'astrology',
      title: 'Astrologia e Horário Planetário',
      desc: 'Fase da lua regente, horário planetário e seu impacto astral.',
      cost: READING_CONSULTATION_COST,
      icon: '🌙'
    },
    {
      id: 'ifa_256',
      title: ORACLE_TITLES.ifa_256,
      desc: 'Lançamento do opelê: um dos 256 odùs de Ifá, com o que ele ensina e o conselho para a sua pergunta.',
      cost: READING_CONSULTATION_COST,
      icon: '📿',
      badge: 'NOVO'
    },
    {
      id: 'buzios_completo',
      title: ORACLE_TITLES.buzios_completo,
      desc: 'Duas caídas dos 16 búzios: o odù principal que fala por você e o segundo que completa o recado.',
      cost: READING_CONSULTATION_COST,
      icon: '🐚',
      badge: 'NOVO'
    },
    {
      id: 'lua_ceu',
      title: ORACLE_TITLES.lua_ceu,
      desc: 'A Lua de verdade neste momento: fase, signo, planetas e as próximas datas para agir ou esperar.',
      cost: READING_CONSULTATION_COST,
      icon: '🌕',
      badge: 'NOVO'
    },
    {
      id: 'cabala_letras',
      title: ORACLE_TITLES.cabala_letras,
      desc: 'Três das 22 letras hebraicas e seus caminhos na Árvore da Vida: situação, desafio e direção.',
      cost: READING_CONSULTATION_COST,
      icon: '📜',
      badge: 'NOVO'
    },
    {
      id: 'anjos_72',
      title: ORACLE_TITLES.anjos_72,
      desc: 'O anjo da guarda do seu nascimento e um anjo mensageiro para a sua pergunta.',
      cost: READING_CONSULTATION_COST,
      icon: '👼',
      badge: 'NOVO'
    },
    {
      id: 'daimons_72',
      title: ORACLE_TITLES.daimons_72,
      desc: 'Um dos 72 daimons da Goetia para a sua pergunta, e o anjo de mesmo número que o governa.',
      cost: READING_CONSULTATION_COST,
      icon: '🔥',
      badge: 'NOVO'
    },
    {
      id: 'premium_complete',
      title: 'Grande Consulta Completa',
      desc: 'A leitura definitiva integrando Tarot, Baralho Cigano, Baralho Tradicional, Moedas, Dados, Odù Ifá, Búzios, Numerologia, Cabala, Astrologia e Reflexão de Zé Pelintra Carioca.',
      cost: READING_CONSULTATION_COST,
      icon: '👑',
      badge: 'MAIS PROCURADO'
    }
  ];

  const handleRunReading = async (type: string, cost: number) => {
    if (!user) return;
    setErrorMsg('');

    if (user.credits < cost) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      setErrorMsg(INSUFFICIENT_CREDITS_MESSAGE);
      return;
    }
    if (hasSpecificPerson && !specificPersonName.trim()) {
      setErrorMsg('Escreva o nome da pessoa, ou desmarque a opção de pessoa específica.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await apiFetch('/api/reading', {
        method: 'POST',
        body: JSON.stringify({
          type,
          question: question.trim() || undefined,
          userData: {
            fullName: user.fullName,
            birthDate: user.birthDate,
            birthTime: user.birthTime,
            timezone: user.timezone || 'America/Sao_Paulo'
          },
          specificName: hasSpecificPerson ? specificPersonName.trim() : undefined,
          specificDate: hasSpecificPerson ? specificPersonDate : undefined,
          relationshipContext: hasSpecificPerson ? specificPersonRelationship : undefined,
          participantRelation: hasSpecificPerson ? specificPersonRelationship : undefined,
          idempotencyKey: idempotencyKeyRef.current,
        })
      });

      // Se o servidor cair, a resposta não é JSON. A mesma chave é mantida para não cobrar duas vezes.
      const data = await res.json().catch(() => ({
        code: 'OPERATION_IN_PROGRESS',
        error: 'O servidor não respondeu agora. Espere um minuto e tente de novo.',
      }));
      if (!res.ok) {
        if (typeof data.newCreditsBalance === 'number') {
          setUserCredits(data.newCreditsBalance);
        }
        if (data.code !== 'OPERATION_IN_PROGRESS') {
          idempotencyKeyRef.current = generateClientUUID();
        }
        throw new Error(data.error || 'Erro na consulta do oráculo.');
      }

      if (!data.reading || typeof data.reading !== 'string' || !data.reading.trim()) {
        idempotencyKeyRef.current = generateClientUUID();
        throw new Error('O oráculo não retornou uma leitura. Tente novamente.');
      }

      // Refresh idempotency key for future new consultations
      idempotencyKeyRef.current = generateClientUUID();

      if (typeof data.newCreditsBalance === 'number') {
        setUserCredits(data.newCreditsBalance);
      }

      // Se a tentativa anterior já tinha terminado, volta aquela leitura: usa o tipo que veio.
      const doneType: string = data.type || type;
      const title = oracleOptions.find(o => o.id === doneType)?.title || 'Oráculo';
      const date = data.readingRecord?.createdAt || new Date().toISOString();
      addHistoryItem({
        id: data.readingRecord?.id || `h_${Date.now()}`,
        userId: user.uid,
        type: doneType,
        title,
        question: question.trim() || undefined,
        date,
        content: data.reading,
        creditsUsed: cost,
      });

      setReadingResult(data.reading);
      setActiveReading(doneType);
      setActiveTitle(title);
      setReadingDate(date);
      setReadingCode(codeOf(data.readingRecord?.id));
    } catch (err: any) {
      setErrorMsg(err.message || 'Falha ao consultar os oráculos sagrados. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = () => {
    const printContent = `
      <html>
        <head>
          <title>Relatório Espiritual - Zé Pelintra Carioca</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Inter:wght@400;600&display=swap');
            body {
              font-family: 'Inter', sans-serif;
              color: #111;
              margin: 40px;
              line-height: 1.6;
            }
            .cover {
              text-align: center;
              padding: 80px 20px;
              border: 3px double #D4AF37;
              margin-bottom: 40px;
              page-break-after: always;
            }
            .cover h1 {
              font-family: 'Cinzel', serif;
              font-size: 26px;
              color: #8B0000;
              margin-top: 20px;
            }
            .metadata-table {
              width: 100%;
              border-collapse: collapse;
              margin: 30px 0;
            }
            .metadata-table th, .metadata-table td {
              border: 1px solid #ddd;
              padding: 10px;
              text-align: left;
              font-size: 13px;
            }
            .metadata-table th {
              background-color: #f9f9f9;
            }
            .content {
              font-size: 14px;
            }
            .content h3 {
              font-family: 'Cinzel', serif;
              color: #8B0000;
              border-bottom: 2px solid #D4AF37;
              padding-bottom: 5px;
              margin-top: 30px;
            }
            .footer {
              margin-top: 40px;
              text-align: center;
              font-size: 11px;
              color: #777;
              border-top: 1px solid #eee;
              padding-top: 20px;
            }
          </style>
        </head>
        <body>
          <div class="cover">
            <div style="font-size: 48px;">🎩</div>
            <h1>ZÉ PELINTRA CARIOCA</h1>
            <h2>Portal das Almas · Lapa, Rio de Janeiro</h2>
            <p>Relatório de Orientação, Oráculos e Autoconhecimento</p>
            <div style="margin-top: 60px; font-size: 13px;">
              <p>Consulente: <strong>${escapeHtml(user?.fullName || 'Consulente')}</strong></p>
              <p>Data da Consulta: <strong>${new Date(readingDate).toLocaleDateString('pt-BR')}</strong></p>
              ${readingCode ? `<p>Código da Consulta: <strong>ZP-${escapeHtml(readingCode)}</strong></p>` : ''}
            </div>
          </div>

          <div class="content">
            <h3>DADOS DO CONSULENTE & ENERGIAS</h3>
            <table class="metadata-table">
              <tr>
                <th>Nome Completo</th>
                <td>${escapeHtml(user?.fullName || '')}</td>
                <th>Data de Nascimento</th>
                <td>${escapeHtml(formatBirthDate(user?.birthDate))}</td>
              </tr>
              <tr>
                <th>Hora de Nascimento</th>
                <td>${escapeHtml(user?.birthTime || 'Não informada')}</td>
                <th>Vibração do Portal</th>
                <td>Ativo</td>
              </tr>
              ${hasSpecificPerson ? `
              <tr>
                <th>Pessoa Consultada</th>
                <td>${escapeHtml(specificPersonName)}</td>
                <th>Nascimento Pessoa</th>
                <td>${escapeHtml(formatBirthDate(specificPersonDate) || 'Não informada')}</td>
              </tr>
              ` : ''}
            </table>

            <h3>${escapeHtml(activeTitle.toUpperCase())}</h3>
            <div style="margin-top: 20px;">
              ${readingToPrintHtml(readingResult || '')}
            </div>

            <div class="footer">
              <p>Este relatório foi gerado pelos oráculos ancestrais do portal Zé Pelintra Carioca.</p>
              <p>Salve a Malandragem! Saravá Seu Zé Pelintra das Almas.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    // Try iframe print first (safe for sandboxed iFrames without window.open)
    try {
      const existingIframe = document.getElementById('print-iframe');
      if (existingIframe) existingIframe.remove();

      const iframe = document.createElement('iframe');
      iframe.id = 'print-iframe';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(printContent);
        doc.close();
        setTimeout(() => {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        }, 500);
        return;
      }
    } catch (e) {
      console.warn('Iframe print failed, trying window.print', e);
    }

    // Direct fallback
    window.print();
  };

  const handleReset = () => {
    setReadingResult(null);
    setActiveReading(null);
    setSearchParams({});
    setHasSpecificPerson(false);
    setSpecificPersonName('');
    setSpecificPersonDate('');
  };

  return (
    <div id="mp_readings_portal" className="mx-auto max-w-5xl px-4 py-8 text-white">
      {/* READING RESULT VIEW */}
      {readingResult ? (
        <motion.div
          id="reading_result_container"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-[#D4AF37]/40 bg-black/85 p-6 md:p-8 backdrop-blur-sm shadow-[0_0_40px_rgba(139,0,0,0.3)]"
        >
          {/* Controls Bar */}
          <div className="mb-6 flex flex-wrap gap-3 items-center justify-between border-b border-gray-900 pb-4">
            <button
              id="btn_back_to_oracles"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-gray-800 bg-gray-950 text-xs text-gray-300 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar aos Oráculos
            </button>

            <div className="flex gap-2">
              <button
                id="btn_print_pdf"
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-gradient-to-r from-[#D4AF37] to-yellow-600 text-xs font-bold text-black hover:opacity-90 cursor-pointer shadow-[0_0_10px_rgba(212,175,55,0.2)]"
              >
                <Printer className="w-3.5 h-3.5" />
                Gerar PDF Oficial
              </button>
            </div>
          </div>

          {/* Report Paper */}
          <div id="spiritual_report_paper" className="prose prose-invert max-w-none text-xs md:text-sm text-gray-100 space-y-4 font-sans leading-relaxed">
            <div className="text-center mb-8 flex flex-col items-center">
              <div className="w-20 h-20 rounded-full overflow-hidden border border-[#D4AF37]/50 shadow-[0_0_15px_rgba(212,175,55,0.4)] mb-3">
                <img
                  src="/pwa-192x192.png"
                  alt="Zé Pelintra Carioca"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <h2 className="font-serif text-xl md:text-2xl font-bold text-[#D4AF37] mt-1 uppercase tracking-wider">
                Revelação do Oráculo Sagrado
              </h2>
              <span className="text-[10px] font-mono text-gray-400">{activeTitle} · {new Date(readingDate).toLocaleDateString('pt-BR')}</span>
            </div>

            {/* Structured reading output without dangerouslySetInnerHTML */}
            <div 
              id="reading_output_html" 
              className="max-h-[65vh] overflow-y-auto overscroll-contain space-y-4 border border-red-950/40 rounded-xl bg-red-950/5 p-4 pr-3 md:p-6 md:pr-4 scrollbar-thin scrollbar-track-black/60 scrollbar-thumb-red-700"
            >
              <ReadingViewer content={readingResult || ''} />
            </div>
          </div>

          <div className="mt-8 border-t border-gray-900 pt-4 text-center">
            <p className="text-[11px] text-gray-500 font-mono">
              Obrigado por consultar o Portal. Guarde estas orientações com discrição e fé em seu coração.
            </p>
          </div>
        </motion.div>
      ) : (
        /* LIST OF ORACLES TO RUN */
        <div>
          {/* Header titles */}
          <div className="mb-8 text-center">
            <Compass className="mx-auto w-10 h-10 text-red-500 mb-2 animate-spin-slow" />
            <h2 className="font-serif text-2xl md:text-4xl font-extrabold tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-white to-[#D4AF37]">
              Oráculos & Consultas do Destino
            </h2>
            <p className="text-xs md:text-sm text-gray-300 max-w-xl mx-auto mt-2">
              Escolha o seu jogo e faça a pergunta. Para ver a mesa inteira de uma vez, a Consulta Premium reúne tudo em um só dossiê.
            </p>
          </div>

          {history.length > 0 && (
            <div id="readings_history" className="mx-auto mb-6 max-w-xl rounded-xl border border-[#D4AF37]/30 bg-black/60">
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                aria-expanded={showHistory}
                className="flex min-h-[48px] w-full items-center justify-between px-4 text-sm font-bold text-[#F5D67A] cursor-pointer"
              >
                <span className="flex items-center gap-2"><FileText className="h-4 w-4" /> Minhas consultas ({history.length})</span>
                <ChevronRight className={`h-4 w-4 transition-transform ${showHistory ? 'rotate-90' : ''}`} />
              </button>
              {showHistory && (
                <ul className="max-h-80 divide-y divide-white/10 overflow-y-auto border-t border-white/10">
                  {history.map((h) => (
                    <li key={h.id}>
                      <button type="button" onClick={() => setSearchParams({ view: h.id })} className="w-full px-4 py-3 text-left hover:bg-white/5 cursor-pointer">
                        <span className="flex items-baseline justify-between gap-3">
                          <strong className="text-sm text-white">{h.title}</strong>
                          <span className="shrink-0 text-xs tabular-nums text-gray-400">{new Date(h.date).toLocaleDateString('pt-BR')}</span>
                        </span>
                        {h.question && <span className="mt-0.5 block truncate text-xs text-gray-300">{h.question}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Question / Context Input */}
          <div className="mb-6 max-w-xl mx-auto rounded-xl border border-gray-800 bg-black/60 p-4">
            <label className="block text-xs font-bold text-gray-200 mb-1 flex items-center justify-between">
              <span>Sua Pergunta ou Situação para o Oráculo (Opcional)</span>
              <span className="text-[10px] text-gray-400 font-normal">Ex: Sociedade, trabalho, amor ou caminhos</span>
            </label>
            <input
              id="oracle_question_input"
              type="text"
              maxLength={2000}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ex: Como ficará minha sociedade com Carlos? Ou deixe em branco para consulta geral."
              className="w-full rounded-md border border-gray-800 bg-gray-950 px-3 py-2 text-xs text-white placeholder-gray-600 focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          {/* Specific Person Involved in Query */}
          <div className="mb-8 max-w-xl mx-auto rounded-xl border border-red-900/20 bg-red-950/10 p-5">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                id="checkbox_specific_person"
                type="checkbox"
                checked={hasSpecificPerson}
                onChange={(e) => setHasSpecificPerson(e.target.checked)}
                className="w-4 h-4 rounded border-gray-800 bg-black text-red-600 focus:ring-0 focus:ring-offset-0"
              />
              <div className="flex flex-col text-left">
                <span className="text-xs font-bold text-gray-200">Esta consulta envolve uma pessoa específica?</span>
                <span className="text-[10px] text-gray-400">Marque se você for perguntar sobre alguém (família, trabalho, sociedade, amor ou outra relação).</span>
              </div>
            </label>

            {hasSpecificPerson && (
              <motion.div
                id="specific_person_fields"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-4 pt-4 border-t border-red-950/40 grid grid-cols-1 sm:grid-cols-3 gap-3"
              >
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-gray-300 mb-1">Nome da Pessoa</label>
                  <div className="relative">
                    <User className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-gray-500" />
                    <input
                      id="specific_person_name_input"
                      type="text"
                      placeholder="Nome completo"
                      value={specificPersonName}
                      onChange={(e) => setSpecificPersonName(e.target.value)}
                      className="w-full rounded-md border border-gray-800 bg-gray-950 pl-8 pr-3 py-1.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                      required={hasSpecificPerson}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-gray-300 mb-1">Data de Nascimento (se conhecida)</label>
                  <div className="relative">
                    <Calendar className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-gray-500" />
                    <input
                      id="specific_person_birth_input"
                      type="date"
                      value={specificPersonDate}
                      onChange={(e) => setSpecificPersonDate(e.target.value)}
                      className="w-full rounded-md border border-gray-800 bg-gray-950 pl-8 pr-3 py-1.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-gray-300 mb-1">Relação com a Questão</label>
                  <select
                    id="specific_person_relation_select"
                    value={specificPersonRelationship}
                    onChange={(e) => setSpecificPersonRelationship(e.target.value)}
                    className="w-full rounded-md border border-gray-800 bg-gray-950 px-3 py-1.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option value="amor">Amor / Afeto</option>
                    <option value="ex">Ex-parceiro(a)</option>
                    <option value="conjuge">Cônjuge</option>
                    <option value="familia">Família</option>
                    <option value="amizade">Amizade</option>
                    <option value="sociedade">Sociedade / Parceria</option>
                    <option value="trabalho">Trabalho / Colega</option>
                    <option value="chefe">Chefe / Superior</option>
                    <option value="funcionario">Funcionário</option>
                    <option value="cliente">Cliente / Negócios</option>
                    <option value="outro">Outro</option>
                  </select>
                </div>
              </motion.div>
            )}
          </div>

          {errorMsg && (
            <div id="readings_error_alert" className="mb-6 mx-auto max-w-xl rounded-lg border border-red-500/50 bg-red-950/40 p-3 text-xs text-red-300 text-center flex items-center justify-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
              <span className="whitespace-pre-line">{errorMsg}</span>
            </div>
          )}

          {/* Grid Layout */}
          {isLoading ? (
            <div id="reading_loading_screen" className="text-center py-12 bg-black/80 rounded-xl border border-[#D4AF37]/30 flex flex-col items-center shadow-lg">
              <div className="w-28 h-28 rounded-full overflow-hidden border border-[#D4AF37]/60 shadow-[0_0_20px_rgba(212,175,55,0.4)] mb-4">
                <img
                  src="/pwa-192x192.png"
                  alt="Zé Pelintra Carioca"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="font-serif text-lg font-bold text-white flex items-center gap-2 justify-center">
                <RefreshCw className="w-4 h-4 text-[#D4AF37] animate-spin" /> Abrindo a mesa e lendo os sinais...
              </h3>
              <p className="text-xs text-gray-300 mt-2 max-w-xs mx-auto leading-normal px-4">
                Zé Pelintra Carioca está analisando as cartas, os búzios e os caminhos sob a luz da Lapa.
              </p>
            </div>
          ) : (
            <div id="oracles_bento_grid" className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {oracleOptions.map((oracle, i) => (
                <div
                  key={oracle.id}
                  id={`oracle_item_${oracle.id}`}
                  className={`relative rounded-xl border p-5 backdrop-blur-sm flex flex-col justify-between transition-all duration-300 ${
                    oracle.id === 'premium_complete'
                      ? 'border-[#D4AF37]/50 bg-gradient-to-r from-red-950/50 via-black to-black md:col-span-2 shadow-[0_0_20px_rgba(212,175,55,0.15)]'
                      : 'border-gray-800 bg-black/60 hover:border-red-900/50'
                  }`}
                >
                  {oracle.badge && (
                    <span className="absolute -top-2.5 right-4 rounded-full bg-gradient-to-r from-yellow-500 to-[#D4AF37] px-2.5 py-0.5 text-[9px] font-bold text-black uppercase font-mono shadow">
                      {oracle.badge}
                    </span>
                  )}

                  <div className="flex gap-4 items-start">
                    <span className="text-4xl">{oracle.icon}</span>
                    <div>
                      <h4 className={`font-serif text-base font-bold ${oracle.id === 'premium_complete' ? 'text-[#D4AF37] text-lg' : 'text-white'}`}>
                        {oracle.title}
                      </h4>
                      <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                        {oracle.desc}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-gray-900 flex items-center justify-between">
                    <span className="text-xs font-mono text-gray-400 flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5 text-[#D4AF37]" />
                      Custo: <strong>{oracle.cost} {oracle.cost === 1 ? 'Crédito' : 'Créditos'}</strong>
                    </span>

                    <button
                      id={`btn_run_${oracle.id}`}
                      onClick={() => handleRunReading(oracle.id, oracle.cost)}
                      className={`px-4 py-1.5 rounded text-xs font-bold uppercase tracking-wider cursor-pointer transition-all hover:scale-103 ${
                        oracle.id === 'premium_complete'
                          ? 'bg-gradient-to-r from-[#D4AF37] to-yellow-600 text-black shadow'
                          : 'bg-red-950/40 border border-red-900/40 text-red-300 hover:bg-red-900/30'
                      }`}
                    >
                      Realizar Consulta
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { UserPanel } from '../components/UserPanel';
import { useZePresence } from '../components/ZeInteractivePresence.js';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send,
  AlertTriangle,
  Coins,
  HelpCircle,
  LogOut,
  LogIn,
  User,
  ArrowLeft,
  Gift,
  MessagesSquare,
  Plus,
} from 'lucide-react';
import { ConversationsPanel, groupConversations, type Conversation } from '../components/ConversationsPanel';
import { parseCommand, type ChatCommand } from '../data/siteGuide.js';
import { ReadingViewer } from '../components/ReadingViewer';
import { ORACLE_QUESTION_COST } from '../config/pricing';
import { SERVICE_NOTICE, ZE_IMAGES, type ZeEmotionKey } from '../data/zePelintra.js';

function generateClientUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idemp_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  /** Recado do próprio site (abrir tela, nova conversa): não vai para a consulta. */
  local?: boolean;
}

const newConversationId = () => `conv_${generateClientUUID()}`;

/** Conversa guardada enquanto o site está aberto: ir em Créditos e voltar não apaga nada. */
let savedChat: { uid: string; messages: ChatMessage[]; conversationId: string } | null = null;

const EMOTION_LABELS: Record<ZeEmotionKey, string> = {
  sorrindo: 'De boa, só na escuta',
  pensativo: 'Peraí que eu tô vendo aqui...',
  prospero: 'Tá na mesa, parceiro',
  brinde: 'Já é! Manda a próxima',
};

export const Chat: React.FC = () => {
  const { user, logout, apiFetch, setUserCredits, addHistoryItem, history, deleteHistoryItems } = useApp();
  const { openAgradoModal, summonEmotionPopup, agradoCall } = useZePresence();
  const navigate = useNavigate();

  const [messages, setMessages] = useState<ChatMessage[]>(() => (savedChat && savedChat.uid === user?.uid ? savedChat.messages : []));
  const [conversationId, setConversationId] = useState(() => (savedChat && savedChat.uid === user?.uid ? savedChat.conversationId : newConversationId()));
  const [showConversations, setShowConversations] = useState(false);
  const [askDelete, setAskDelete] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showUserPanel, setShowUserPanel] = useState(false);
  const [zeEmotion, setZeEmotion] = useState<ZeEmotionKey>('sorrindo');
  const [revealedCard, setRevealedCard] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentChatIdempotencyKeyRef = useRef<string>(generateClientUUID());
  const replyCountRef = useRef(0);

  const CREDIT_COST = ORACLE_QUESTION_COST; // 5 créditos

  useEffect(() => {
    if (user) savedChat = { uid: user.uid, messages, conversationId };
  }, [messages, user, conversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const startNew = (text?: string) => {
    setConversationId(newConversationId());
    setMessages(text ? [{ id: 'loc_' + Date.now(), role: 'model', text, local: true }] : []);
    setRevealedCard(null);
    setErrorMsg('');
    setZeEmotion('sorrindo');
    setShowConversations(false);
    setAskDelete(false);
  };

  const openConversation = (c: Conversation) => {
    setConversationId(c.id);
    setMessages(c.items.flatMap((i): ChatMessage[] => [
      { id: `${i.id}_p`, role: 'user', text: i.question || '' },
      { id: i.id, role: 'model', text: String(i.content || '') },
    ]));
    setRevealedCard(null);
    setErrorMsg('');
    setShowConversations(false);
  };

  const removeConversation = async (c: Conversation) => {
    await deleteHistoryItems(c.items.map((i) => i.id));
    if (c.id === conversationId) startNew('Pronto, rasguei essa folha do caderno. Começa outra aí, na moral.');
  };

  const deleteCurrent = async () => {
    const saved = groupConversations(history).find((c) => c.id === conversationId);
    try {
      if (saved) await removeConversation(saved);
      else startNew('Pronto, mesa limpa. Manda a próxima.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Não deu pra apagar agora. Tenta de novo.');
    } finally {
      setAskDelete(false);
    }
  };

  /** Ordem para o site: faz na hora, sem gastar crédito. */
  const runCommand = (command: ChatCommand, userText: string) => {
    const reply = (text: string) => setMessages((prev) => [
      ...prev,
      { id: 'usr_' + Date.now(), role: 'user', text: userText, local: true },
      { id: 'loc_' + Date.now(), role: 'model', text, local: true },
    ]);
    const go = (text: string, to: () => void) => {
      reply(text);
      window.setTimeout(to, 900);
    };
    switch (command.type) {
      case 'open': return go(`Já é! Tô te levando pra **${command.page.name}**. Tua conversa fica guardada aqui.`, () => navigate(command.page.path));
      case 'new': return startNew('Folha nova no caderno. Fala aí, qual é a boa?');
      case 'close': return go('Fechou, parceiro! A conversa ficou guardada em **Conversas**. Vai na fé.', () => { startNew(); navigate('/dashboard'); });
      case 'back': return go('Bora voltar então.', () => navigate(-1));
      case 'delete': return setAskDelete(true);
      case 'list': return setShowConversations(true);
      case 'agrado': return openAgradoModal();
      case 'profile': return setShowUserPanel(true);
      case 'logout': return go('Valeu a visita! Volta sempre.', handleLogout);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!inputText.trim()) return;
    if (isTyping) return;

    if (!user) {
      setErrorMsg('Entra na tua conta primeiro, parceiro.');
      return;
    }

    // Saudação e dúvida são de graça: quem decide se cobra é o servidor.
    const userText = inputText.trim();
    setInputText('');
    setErrorMsg('');
    const command = parseCommand(userText);
    if (command) return runCommand(command, userText);
    const sentIn = conversationId;
    setRevealedCard(null);

    const userMsg: ChatMessage = {
      id: 'usr_' + Date.now(),
      role: 'user',
      text: userText,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setIsTyping(true);
    setZeEmotion('pensativo');

    try {
      // Só as mensagens anteriores: a atual já vai em `message`.
      const chatHistory = messages.filter((m) => !m.local).slice(-20).map((m) => ({
        role: m.role,
        text: m.text.slice(0, 4000),
      }));

      const res = await apiFetch('/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: userText,
          history: chatHistory,
          pomboGiraName: 'Zé Pelintra Carioca das Almas',
          idempotencyKey: currentChatIdempotencyKeyRef.current,
          conversationId: sentIn,
        }),
      });

      // Se o servidor cair, a resposta não é JSON. A mesma chave é mantida para não cobrar duas vezes.
      const data = await res.json().catch(() => ({
        code: 'OPERATION_IN_PROGRESS',
        error: 'O servidor não respondeu agora. Espere um minuto e tente de novo.',
      }));

      if (!res.ok) {
        if (typeof data.newCreditsBalance === 'number') setUserCredits(data.newCreditsBalance);
        if (data.code !== 'OPERATION_IN_PROGRESS') {
          currentChatIdempotencyKeyRef.current = generateClientUUID();
        }
        throw new Error(data.error || 'A linha caiu aqui na mesa. Tenta de novo.');
      }

      currentChatIdempotencyKeyRef.current = generateClientUUID();

      if (typeof data.newCreditsBalance === 'number') {
        setUserCredits(data.newCreditsBalance);
      }

      setMessages([
        ...nextMessages,
        {
          id: data.readingId || 'mdl_' + Date.now(),
          role: 'model',
          text: data.reply,
        },
      ]);

      if (data.cardRevealed) {
        setRevealedCard(data.cardRevealed);
        setZeEmotion('prospero');
      } else {
        setZeEmotion('brinde');
      }

      replyCountRef.current += 1;
      // Trigger a lively floating emotion popup every 2 replies to remind of agrados
      if (replyCountRef.current % 2 === 0) {
        window.setTimeout(() => {
          summonEmotionPopup();
        }, 3000);
      }

      if (data.readingId) addHistoryItem({
        id: data.readingId || `h_${Date.now()}`,
        userId: user.uid,
        type: 'chat',
        title: 'Conversa no chat',
        question: userText,
        conversationId: sentIn,
        date: new Date().toISOString(),
        content: data.reply,
        creditsUsed: data.creditsCost !== undefined ? data.creditsCost : CREDIT_COST,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Não foi possível concluir esta consulta agora. Tente novamente.');
      // A pergunta volta para a caixa; se ficasse também na conversa, apareceria duas vezes.
      setMessages(messages);
      setInputText(userText);
      setZeEmotion('sorrindo');
    } finally {
      setIsTyping(false);
    }
  };

  const goToCredits = () => navigate('/credits');
  const goToSupport = () => {
    window.location.href = 'mailto:brasilportalvip@gmail.com?subject=Suporte%20Ze%20Pelintra%20Carioca';
  };
  const handleLogout = () => {
    setMessages([]);
    savedChat = null;
    logout();
    navigate('/');
  };

  if (!user) {
    return (
      <div className="relative h-[100dvh] w-full overflow-hidden bg-[#070506] text-white">
        <img
          src={ZE_IMAGES.bg}
          alt=""
          referrerPolicy="no-referrer"
          className="fixed inset-0 z-0 h-full w-full object-cover"
        />
        <div className="fixed inset-0 z-10 bg-black/65" />

        <div className="relative z-20 flex h-[100dvh] items-end justify-center px-4 pb-10">
          <div className="w-full max-w-md rounded-3xl border border-[#D4AF37]/50 bg-[#0d0507]/90 p-6 text-center backdrop-blur-xl ze-card-glow">
            <h1 className="mb-2 font-serif text-2xl font-bold text-[#F5D67A]">
              Zé Pelintra Carioca
            </h1>
            <p className="mb-5 text-sm leading-relaxed text-gray-200">
              Entra na tua conta, puxa a cadeira e abre o jogo com Seu Zé.
            </p>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-800 to-red-700 px-5 py-3 text-sm font-bold text-white cursor-pointer"
            >
              <LogIn className="h-5 w-5" />
              Entrar / Fazer Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#070506] text-white">
      <img
        src={ZE_IMAGES.bg}
        alt=""
        referrerPolicy="no-referrer"
        className="fixed inset-0 z-0 h-full w-full object-cover"
      />
      <div className="fixed inset-0 z-10 bg-gradient-to-b from-[#070506]/80 via-[#0d0507]/65 to-[#070506]/92" />

      <div className="relative z-20 flex h-[100dvh] flex-col overflow-hidden">
        {/* Top Compact Bar */}
        <div className="flex shrink-0 items-center justify-between gap-2 px-3 py-2.5 pt-safe">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="flex min-h-[40px] items-center gap-1 rounded-xl border border-white/15 bg-black/75 px-3 py-1.5 text-xs font-semibold text-gray-200 backdrop-blur-md hover:text-white cursor-pointer"
              title="Voltar para o painel"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Painel</span>
            </button>

            <div className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D4AF37]/50 bg-black/75 px-3 py-1.5 text-xs font-bold text-[#F5D67A] backdrop-blur-md tabular-nums">
              <Coins className="h-4 w-4" />
              <span>{user.credits}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openAgradoModal()}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-red-700 px-3 py-1.5 text-xs font-bold text-white shadow-[0_0_16px_rgba(220,38,38,0.45)] cursor-pointer"
            >
              <Gift className="h-4 w-4 text-[#F5D67A]" />
              <span className="hidden sm:inline">{agradoCall}</span>
              <span className="sm:hidden">Agrado</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-[40px] items-center justify-center rounded-xl border border-red-800/60 bg-black/75 px-3 py-1.5 text-xs font-semibold text-red-200 backdrop-blur-md hover:text-white cursor-pointer"
              aria-label="Sair"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Live Animated 3D Emotion Avatar of Zé Pelintra */}
        <div className="mx-auto flex shrink-0 flex-col items-center px-4 pb-2 pt-1 ze-perspective">
          <div className="relative flex items-center justify-center">
            <div className="absolute -inset-2 rounded-full bg-red-700/35 blur-2xl animate-lamp" />
            <div className="animate-float-3d relative h-28 w-28 overflow-hidden rounded-full border-2 border-[#D4AF37] bg-black shadow-[0_0_32px_rgba(220,38,38,0.6),0_0_18px_rgba(212,175,55,0.45)] sm:h-36 sm:w-36 md:h-40 md:w-40">
              <AnimatePresence mode="wait">
                <motion.img
                  key={zeEmotion}
                  src={ZE_IMAGES[zeEmotion]}
                  alt="Zé Pelintra Carioca"
                  referrerPolicy="no-referrer"
                  initial={{ opacity: 0, scale: 1.08 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.4 }}
                  className="h-full w-full object-cover object-top"
                />
              </AnimatePresence>
            </div>
          </div>

          <div className="mt-2 text-center">
            <p className="font-serif text-base font-bold text-[#F5D67A] sm:text-lg">
              Zé Pelintra Carioca
            </p>
            <p className="text-[11px] text-gray-300">
              {EMOTION_LABELS[zeEmotion]}
              {revealedCard ? ` · ${revealedCard}` : ''}
            </p>
            <div className="mt-2 flex justify-center gap-2">
              <button
                id="btn_chat_conversations"
                type="button"
                onClick={() => setShowConversations(true)}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/20 bg-black/75 px-3 text-xs font-semibold text-gray-100 cursor-pointer"
              >
                <MessagesSquare className="h-3.5 w-3.5" /> Conversas
              </button>
              <button
                id="btn_chat_new"
                type="button"
                disabled={isTyping || messages.length === 0}
                onClick={() => startNew()}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-black/75 px-3 text-xs font-semibold text-[#F5D67A] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Nova conversa
              </button>
            </div>
          </div>
        </div>

        {/* Chat Stream */}
        <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col rounded-t-3xl border border-red-900/55 bg-[#0b0406]/82 p-3 shadow-[0_20px_50px_rgba(0,0,0,0.92)] backdrop-blur-xl sm:p-4">
          <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1 scrollbar-thin">
            {messages.length === 0 && (
              <div className="mx-auto my-4 max-w-md rounded-2xl border border-[#D4AF37]/30 bg-black/55 p-4 text-center">
                <p className="font-serif text-sm italic text-[#F5D67A]">
                  “Coé! Puxa a cadeira e manda a real, sem caô. De amor, dinheiro, falsidade e caminho torto eu entendo. Qual é a parada?”
                </p>
              </div>
            )}

            {messages.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={`flex w-full ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl p-3.5 text-sm leading-relaxed shadow-xl backdrop-blur-md sm:max-w-[85%] sm:p-4 ${
                    m.role === 'user'
                      ? 'rounded-tr-sm bg-gradient-to-br from-red-800 to-red-900 text-white'
                      : 'rounded-tl-sm border border-[#D4AF37]/35 bg-black/85 text-gray-100'
                  }`}
                  style={{ whiteSpace: 'pre-line' }}
                >
                  {m.role === 'model' ? <ReadingViewer content={m.text} compact /> : m.text}
                </div>
              </motion.div>
            ))}

            {isTyping && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-[#D4AF37]/35 bg-black/75 px-4 py-3 text-sm text-[#F5D67A] backdrop-blur-md">
                  Segura aí, mermão, que o Zé tá abrindo teu jogo...
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="mx-auto flex max-w-md items-center justify-center gap-2 rounded-xl border border-red-500/50 bg-red-950/80 p-3 text-center text-xs text-red-100">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input & Action Bar */}
        <div className="shrink-0 border-t border-red-900/50 bg-[#090406]/95 p-3 pb-safe backdrop-blur-xl">
          <form onSubmit={handleSendMessage} className="mx-auto flex max-w-3xl flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <input
                id="chat_input"
                type="text"
                placeholder={
                  user.credits >= CREDIT_COST
                    ? 'Manda a real pro Seu Zé...'
                    : 'Tá sem crédito (tirar dúvida é de graça)'
                }
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                maxLength={2000}
                disabled={isTyping}
                className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-[#D4AF37]/55 bg-black/90 px-4 py-3 text-sm text-white placeholder-gray-400 outline-none focus:border-[#F5D67A] focus:ring-1 focus:ring-[#D4AF37] disabled:opacity-60"
              />

              <button
                id="btn_send_chat"
                type="submit"
                disabled={isTyping || !inputText.trim()}
                className="flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-red-800 to-red-600 px-5 py-3 text-sm font-bold text-white shadow-[0_0_20px_rgba(220,38,38,0.45)] transition-all hover:brightness-110 disabled:opacity-40 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Enviar</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={goToCredits}
                className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-black/75 px-2 py-2 text-xs font-semibold text-[#F5D67A] hover:bg-red-950/50 cursor-pointer"
              >
                <Coins className="h-3.5 w-3.5" />
                <span>Comprar</span>
              </button>

              <button
                type="button"
                onClick={goToSupport}
                className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-black/75 px-2 py-2 text-xs font-semibold text-gray-200 hover:bg-white/10 cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>Suporte</span>
              </button>

              <button
                type="button"
                onClick={() => setShowUserPanel(true)}
                className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-black/75 px-2 py-2 text-xs font-semibold text-[#F5D67A] hover:bg-red-950/50 cursor-pointer"
              >
                <User className="h-3.5 w-3.5" />
                <span>Perfil</span>
              </button>
            </div>
            <p className="text-center text-[10px] leading-snug text-gray-400">{SERVICE_NOTICE}</p>
          </form>
        </div>
      </div>

      {showConversations && (
        <ConversationsPanel
          history={history}
          currentId={conversationId}
          onOpen={openConversation}
          onNew={() => startNew()}
          onDelete={removeConversation}
          onClose={() => setShowConversations(false)}
        />
      )}

      {askDelete && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/85 px-4" role="dialog" aria-modal="true" aria-label="Apagar conversa">
          <div className="w-full max-w-sm rounded-2xl border border-[#D4AF37]/50 bg-[#0b0406] p-5 text-center">
            <p className="font-serif text-lg font-bold text-[#F5D67A]">Apagar esta conversa?</p>
            <p className="mt-2 text-sm text-gray-200">Ela some de vez, e os créditos usados não voltam.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setAskDelete(false)} className="min-h-[44px] rounded-xl border border-white/20 text-sm text-gray-200 cursor-pointer">Deixa quieto</button>
              <button id="btn_confirm_delete_chat" type="button" onClick={deleteCurrent} className="min-h-[44px] rounded-xl bg-red-700 text-sm font-bold text-white cursor-pointer">Apagar</button>
            </div>
          </div>
        </div>
      )}

      {showUserPanel && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/92 px-3 py-4 backdrop-blur-md">
          <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-3xl border border-[#D4AF37]/50 bg-[#0b0406] p-3 ze-card-glow">
            <button
              type="button"
              onClick={() => setShowUserPanel(false)}
              className="sticky top-0 z-[100000] ml-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-red-800 text-white font-bold shadow-lg cursor-pointer"
              aria-label="Fechar perfil"
            >
              X
            </button>

            <UserPanel />
          </div>
        </div>
      )}
    </div>
  );
};
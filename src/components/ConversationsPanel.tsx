import React, { useMemo, useState } from 'react';
import { MessageCircle, Plus, Trash2, X } from 'lucide-react';
import type { ReadingHistory } from '../types/spiritual';

export interface Conversation {
  id: string;
  title: string;
  date: string;
  /** Da mais antiga para a mais nova. */
  items: ReadingHistory[];
}

/** Junta as perguntas do histórico em conversas. As antigas, sem número de conversa, ficam sozinhas. */
export function groupConversations(history: ReadingHistory[]): Conversation[] {
  const groups = new Map<string, ReadingHistory[]>();
  for (const item of history) {
    if (!item.id.startsWith('read_chat_') || item.title.startsWith('Conselho de ')) continue;
    const key = item.conversationId || item.id;
    groups.set(key, [...(groups.get(key) || []), item]);
  }
  return [...groups].map(([id, list]) => {
    const items = [...list].sort((a, b) => a.date.localeCompare(b.date));
    return { id, items, title: items[0].question || 'Conversa', date: items[items.length - 1].date };
  }).sort((a, b) => b.date.localeCompare(a.date));
}

interface Props {
  history: ReadingHistory[];
  currentId: string;
  onOpen: (conversation: Conversation) => void;
  onNew: () => void;
  onDelete: (conversation: Conversation) => Promise<void>;
  onClose: () => void;
}

export const ConversationsPanel: React.FC<Props> = ({ history, currentId, onOpen, onNew, onDelete, onClose }) => {
  const list = useMemo(() => groupConversations(history), [history]);
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const remove = async (c: Conversation) => {
    setBusy(true);
    setError('');
    try {
      await onDelete(c);
      setAsking(null);
    } catch (err: any) {
      setError(err?.message || 'Não foi possível apagar agora. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/90 px-3 py-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Minhas conversas">
      <div id="chat_conversations" className="flex max-h-[88dvh] w-full max-w-md flex-col rounded-3xl border border-[#D4AF37]/50 bg-[#0b0406] p-4 ze-card-glow">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold text-[#F5D67A]">Minhas conversas</h2>
          <button type="button" onClick={onClose} aria-label="Fechar conversas" className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-800 text-white cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
        <button type="button" onClick={onNew} className="mb-3 flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-800 to-red-600 text-sm font-bold text-white cursor-pointer">
          <Plus className="h-4 w-4" /> Nova conversa
        </button>
        {error && <p className="mb-2 rounded-lg bg-red-950/70 p-2 text-center text-xs text-red-200">{error}</p>}
        <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto">
          {list.length === 0 && <li className="py-8 text-center text-sm text-gray-400">Ainda não tem conversa guardada.</li>}
          {list.map((c) => (
            <li key={c.id} className={`rounded-xl border bg-black/60 ${c.id === currentId ? 'border-[#D4AF37]/70' : 'border-white/10'}`}>
              {asking === c.id ? (
                <div className="p-3 text-center">
                  <p className="text-xs text-gray-200">Apagar esta conversa de vez? Os créditos usados não voltam.</p>
                  <div className="mt-2 flex justify-center gap-2">
                    <button type="button" disabled={busy} onClick={() => remove(c)} className="min-h-[40px] rounded-lg bg-red-700 px-4 text-xs font-bold text-white disabled:opacity-50 cursor-pointer">{busy ? 'Apagando...' : 'Apagar'}</button>
                    <button type="button" disabled={busy} onClick={() => setAsking(null)} className="min-h-[40px] rounded-lg border border-white/20 px-4 text-xs text-gray-200 cursor-pointer">Cancelar</button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center">
                  <button type="button" onClick={() => onOpen(c)} className="flex min-w-0 flex-1 items-center gap-2.5 p-3 text-left cursor-pointer">
                    <MessageCircle className="h-4 w-4 shrink-0 text-[#F5D67A]" />
                    <span className="min-w-0">
                      <strong className="block truncate text-sm text-white">{c.title}</strong>
                      <span className="text-[11px] tabular-nums text-gray-400">{new Date(c.date).toLocaleDateString('pt-BR')} · {c.items.length} {c.items.length === 1 ? 'pergunta' : 'perguntas'}</span>
                    </span>
                  </button>
                  <button type="button" onClick={() => setAsking(c.id)} aria-label={`Apagar conversa: ${c.title}`} className="flex h-12 w-12 shrink-0 items-center justify-center text-gray-400 hover:text-red-300 cursor-pointer">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

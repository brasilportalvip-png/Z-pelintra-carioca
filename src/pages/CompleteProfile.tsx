import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useApp } from '../contexts/AppContext.js';
import { INITIAL_CREDITS } from '../config/pricing.js';

const FIELD =
  'w-full min-h-[44px] rounded-md border border-gray-700 bg-gray-950 px-3 py-2 text-base text-white [color-scheme:dark] focus:border-[#D4AF37] focus:outline-none';
const LABEL = 'mb-1 block text-sm font-semibold text-gray-200';

/** Aparece uma vez, para quem entrou com Google e ainda não informou a data de nascimento. */
export const CompleteProfile: React.FC = () => {
  const { user, completeProfile, logout } = useApp();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await completeProfile({ fullName: fullName.trim(), birthDate, birthTime: birthTime || null });
    } catch (err: any) {
      setError(err?.message || 'Não foi possível salvar. Tente novamente.');
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-8 text-white">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 rounded-2xl border border-[#D4AF37]/40 bg-black/90 p-6 shadow-[0_0_35px_rgba(139,0,0,0.25)]"
      >
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#F5D67A]">Falta só isto para começar</h1>
          <p className="mt-1 text-sm leading-relaxed text-gray-300">
            Seu Zé usa o nome e a data de nascimento nas consultas. Ao salvar, você recebe {INITIAL_CREDITS} créditos de boas-vindas.
          </p>
        </div>

        {error && (
          <div role="alert" className="flex items-center gap-2 rounded-lg border border-red-500/50 bg-red-950/40 p-3 text-sm text-red-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="profile_name" className={LABEL}>Nome completo de solteiro</label>
          <input id="profile_name" type="text" autoComplete="name" minLength={2} maxLength={150} required value={fullName} onChange={(e) => setFullName(e.target.value)} className={FIELD} />
        </div>
        <div>
          <label htmlFor="profile_birthdate" className={LABEL}>Data de nascimento</label>
          <input id="profile_birthdate" type="date" autoComplete="bday" min="1900-01-01" max={new Date().toISOString().slice(0, 10)} required value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className={FIELD} />
        </div>
        <div>
          <label htmlFor="profile_birthtime" className={LABEL}>Hora de nascimento (opcional)</label>
          <input id="profile_birthtime" type="time" value={birthTime} onChange={(e) => setBirthTime(e.target.value)} className={FIELD} />
        </div>

        <p className="text-sm text-gray-300">Confira antes de salvar: estes dados não podem ser trocados depois.</p>

        <button type="submit" disabled={saving} className="min-h-[48px] w-full rounded-md bg-gradient-to-r from-red-800 to-red-600 text-sm font-bold text-white transition-all hover:brightness-110 disabled:opacity-50 cursor-pointer">
          {saving ? 'Salvando...' : 'Salvar e começar'}
        </button>
        <button type="button" onClick={() => void logout()} className="min-h-[44px] w-full text-sm text-gray-300 underline hover:text-white cursor-pointer">
          Sair da conta
        </button>
      </form>
    </div>
  );
};

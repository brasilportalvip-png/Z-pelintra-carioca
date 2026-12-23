import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ORACLE_TITLES } from '../config/oracleTitles.js';
import type { UserProfile, ReadingHistory, DiaryEntry } from '../types/spiritual.js';
import {
  auth,
  db,
  isFirebaseConfigured,
} from '../firebase/firebase.js';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  query,
  where,
  getDocs,
  limit,
  orderBy,
} from 'firebase/firestore';

interface AppContextType {
  user: UserProfile | null;
  authReady: boolean;
  history: ReadingHistory[];
  diary: DiaryEntry[];
  isAuthenticating: boolean;
  register: (data: {
    fullName: string;
    email: string;
    phone: string;
    birthDate: string;
    birthTime?: string | null;
    password: string;
    timezone?: string;
  }) => Promise<UserProfile>;
  login: (email: string, password: string) => Promise<UserProfile>;
  loginWithGoogle: () => Promise<UserProfile>;
  completeProfile: (data: { fullName: string; birthDate: string; birthTime?: string | null }) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  getAuthToken: () => Promise<string>;
  apiFetch: (url: string, options?: RequestInit) => Promise<Response>;
  setUserCredits: (credits: number) => void;
  addHistoryItem: (item: ReadingHistory) => void;
  deleteHistoryItems: (ids: string[]) => Promise<void>;
  addDiaryEntry: (title: string, content: string, category: DiaryEntry['category']) => Promise<void>;
  deleteDiaryEntry: (id: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function formatFirestoreProfile(raw: Record<string, any>): UserProfile {
  const createdAt =
    raw.createdAt && typeof raw.createdAt.toDate === 'function'
      ? raw.createdAt.toDate().toISOString()
      : String(raw.createdAt || new Date().toISOString());
  const updatedAt =
    raw.updatedAt && typeof raw.updatedAt.toDate === 'function'
      ? raw.updatedAt.toDate().toISOString()
      : raw.updatedAt
        ? String(raw.updatedAt)
        : undefined;
  return {
    ...(raw as UserProfile),
    createdAt,
    updatedAt,
  };
}

function formatFirestoreDiary(id: string, raw: Record<string, any>): DiaryEntry {
  const createdAt =
    raw.createdAt && typeof raw.createdAt.toDate === 'function'
      ? raw.createdAt.toDate().toISOString()
      : raw.createdAt
        ? String(raw.createdAt)
        : undefined;
  const updatedAt =
    raw.updatedAt && typeof raw.updatedAt.toDate === 'function'
      ? raw.updatedAt.toDate().toISOString()
      : raw.updatedAt
        ? String(raw.updatedAt)
        : undefined;
  return {
    ...(raw as Omit<DiaryEntry, 'id'>),
    id,
    createdAt,
    updatedAt,
  };
}

/** Mensagem que a pessoa entende, no lugar dos códigos em inglês do Firebase. */
function authMessage(err: any, fallback: string): string {
  const messages: Record<string, string> = {
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/user-not-found': 'E-mail ou senha incorretos.',
    'auth/wrong-password': 'E-mail ou senha incorretos.',
    'auth/invalid-email': 'Este e-mail não é válido. Confira e tente de novo.',
    'auth/user-disabled': 'Esta conta foi desativada. Fale com o suporte.',
    'auth/too-many-requests': 'Muitas tentativas seguidas. Espere alguns minutos ou troque a senha em "Esqueceu a senha?".',
    'auth/network-request-failed': 'Sem conexão com a internet. Verifique e tente de novo.',
    'auth/popup-closed-by-user': 'Login com Google cancelado.',
    'auth/cancelled-popup-request': 'Login com Google cancelado.',
    'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Permita pop-ups para entrar.',
    'auth/unauthorized-domain': 'O login com Google ainda não está liberado para este endereço. Entre com e-mail e senha.',
    'auth/operation-not-allowed': 'O login com Google está desligado agora. Entre com e-mail e senha.',
    'auth/account-exists-with-different-credential': 'Este e-mail já tem conta com senha. Entre com e-mail e senha.',
  };
  if (err?.code && messages[err.code]) return messages[err.code];
  return err instanceof FriendlyError ? err.message : fallback;
}
class FriendlyError extends Error {}

const BLOCKED_MESSAGE = 'Esta conta foi bloqueada por razões de segurança. Fale com o suporte.';

/** Ficha da pessoa. Quem tem login e ainda não tem ficha ganha uma, criada pelo servidor. */
async function loadOrCreateProfile(firebaseUser: FirebaseUser): Promise<UserProfile> {
  if (!db) throw new FriendlyError('O banco de dados não está disponível agora.');
  const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
  if (snap.exists()) return formatFirestoreProfile(snap.data());

  const res = await fetch('/api/account?action=ensure_profile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await firebaseUser.getIdToken()}` },
    body: '{}',
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok || !result.profile) throw new FriendlyError(result.error || 'Não foi possível abrir seu cadastro agora. Tente de novo.');
  return formatFirestoreProfile(result.profile);
}

/** O administrador pode estar marcado só no login: confere os dois lugares, como o servidor faz. */
async function withAdminClaim(firebaseUser: FirebaseUser, profile: UserProfile): Promise<UserProfile> {
  if (profile.role === 'admin') return profile;
  const token = await firebaseUser.getIdTokenResult?.().catch(() => null);
  return token?.claims?.admin ? { ...profile, role: 'admin' } : profile;
}

const HISTORY_LIMIT = 50;
const readingTitle = (id: string, data: Record<string, any>): string => {
  if (id.startsWith('read_love_') || data.spreadType === 'love_synastry') return 'Compatibilidade Amorosa';
  if (data.spreadType === 'conselho_entidade') return `Conselho de ${data.rawResult?.entity || 'uma entidade'}`;
  if (id.startsWith('read_chat_')) return 'Conversa no chat';
  return ORACLE_TITLES[data.oracleType] || 'Consulta';
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [history, setHistory] = useState<ReadingHistory[]>([]);
  const [diary, setDiary] = useState<DiaryEntry[]>([]);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Helper to get fresh Firebase ID token strictly from active Firebase Auth session
  const getAuthToken = useCallback(async (): Promise<string> => {
    try {
      if (auth && auth.currentUser) {
        const token = await auth.currentUser.getIdToken(false);
        if (token) return token;
      }
    } catch (e) {
      console.warn('[AppContext] getIdToken failed:', e);
    }
    return '';
  }, []);

  // Authenticated fetch wrapper
  const apiFetch = useCallback(async (url: string, options: RequestInit = {}): Promise<Response> => {
    const token = await getAuthToken();
    const headers = new Headers(options.headers || {});
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(url, { ...options, headers });
  }, [getAuthToken]);

  const loadUserData = useCallback(async (uid: string) => {
    // Purge any legacy unencrypted localStorage data
    try {
      localStorage.removeItem(`mp_history_${uid}`);
      localStorage.removeItem(`mp_diary_${uid}`);
    } catch {
      // ignore storage errors
    }

    if (!db || !auth?.currentUser) {
      setHistory([]);
      setDiary([]);
      return;
    }

    // 1. As consultas mais recentes primeiro
    const mine = [where('uid', '==', uid)];
    const readings = collection(db, 'readings');
    try {
      const snap = await getDocs(query(readings, ...mine, orderBy('createdAt', 'desc'), limit(HISTORY_LIMIT)))
        .catch(() => getDocs(query(readings, ...mine, limit(200)))); // banco sem índice: ordena aqui
      setHistory(
        snap.docs
          .map((d): ReadingHistory => {
            const data = d.data();
            return {
              id: d.id,
              userId: uid,
              type: data.oracleType || 'tarot',
              title: readingTitle(d.id, data),
              question: String(data.question || '').startsWith('Consulta geral aos oráculos') ? undefined : data.question,
              conversationId: data.conversationId,
              date: data.createdAt || new Date().toISOString(),
              content: data.interpretationHtml,
              creditsUsed: data.creditCost ?? 0,
            };
          })
          .sort((a, b) => b.date.localeCompare(a.date))
          .slice(0, HISTORY_LIMIT)
      );
    } catch (error) {
      console.warn('[AppContext] history failed:', error);
      setHistory([]);
    }

    // 2. Diário, do mais novo para o mais antigo
    try {
      const snap = await getDocs(query(collection(db, 'diary'), where('userId', '==', uid), limit(300)));
      setDiary(snap.docs.map((d) => formatFirestoreDiary(d.id, d.data())).sort((a, b) => String(b.date).localeCompare(String(a.date))));
    } catch (error) {
      console.warn('[AppContext] diary failed:', error);
      setDiary([]);
    }
  }, []);

  // Load user data on startup strictly via Firebase Auth
  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setUser(null);
      setHistory([]);
      setDiary([]);
      setAuthReady(true);
      return;
    }

    const activeAuth = auth;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const snap = await getDoc(doc(db!, 'users', firebaseUser.uid));
          if (snap.exists()) {
            const profile = await withAdminClaim(firebaseUser, formatFirestoreProfile(snap.data()));
            if (profile.isBlocked) {
              await signOut(activeAuth);
            } else {
              setUser(profile);
              // A tela abre já; histórico e diário chegam em seguida.
              void loadUserData(profile.uid);
            }
          }
        } catch (err) {
          console.warn('[AppContext] Firestore getDoc failed on auth state change:', err);
        }
      } else {
        setUser(null);
        setHistory([]);
        setDiary([]);
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [loadUserData]);

  const register = async (data: {
    fullName: string;
    email: string;
    phone: string;
    birthDate: string;
    birthTime?: string | null;
    password: string;
    timezone?: string;
  }): Promise<UserProfile> => {
    setIsAuthenticating(true);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok || !result.user) {
        throw new Error(result.error || 'Não foi possível criar a conta agora. Tente de novo em um minuto.');
      }

      const newUser: UserProfile = result.user;

      if (auth) {
        try {
          await signInWithEmailAndPassword(auth, data.email.trim(), data.password);
        } catch (authErr) {
          console.warn('[AppContext] Client auto-login after register failed:', authErr);
          throw new Error('Sua conta foi criada! Agora entre com o e-mail e a senha que você escolheu.');
        }
      }

      setUser(newUser);
      void loadUserData(newUser.uid);
      return newUser;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const openSession = async (firebaseUser: FirebaseUser): Promise<UserProfile> => {
    const profile = await withAdminClaim(firebaseUser, await loadOrCreateProfile(firebaseUser));
    if (profile.isBlocked) {
      if (auth) await signOut(auth);
      throw new FriendlyError(BLOCKED_MESSAGE);
    }
    setUser(profile);
    void loadUserData(profile.uid);
    return profile;
  };

  const login = async (email: string, password: string): Promise<UserProfile> => {
    if (!isFirebaseConfigured || !auth || !db) {
      throw new Error('Firebase de Zé Pelintra Carioca ainda não configurado neste ambiente.');
    }
    setIsAuthenticating(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      return await openSession(cred.user);
    } catch (err: any) {
      throw new Error(authMessage(err, 'Não foi possível entrar agora. Tente de novo em um minuto.'));
    } finally {
      setIsAuthenticating(false);
    }
  };

  const loginWithGoogle = async (): Promise<UserProfile> => {
    if (!isFirebaseConfigured || !auth || !db) {
      throw new Error('Firebase de Zé Pelintra Carioca ainda não configurado neste ambiente.');
    }
    setIsAuthenticating(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      return await openSession(cred.user);
    } catch (err: any) {
      throw new Error(authMessage(err, 'Não foi possível entrar com Google agora. Tente de novo em um minuto.'));
    } finally {
      setIsAuthenticating(false);
    }
  };

  const completeProfile = async (data: { fullName: string; birthDate: string; birthTime?: string | null }) => {
    const res = await apiFetch('/api/account?action=complete_profile', { method: 'POST', body: JSON.stringify(data) });
    const result = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(result.error || 'Não foi possível salvar. Tente novamente.');
    setUser((prev) => (prev ? { ...prev, ...result.profile } : prev));
  };

  const logout = async (): Promise<void> => {
    if (user?.uid) {
      try {
        localStorage.removeItem(`mp_history_${user.uid}`);
        localStorage.removeItem(`mp_diary_${user.uid}`);
      } catch {
        // ignore storage errors
      }
    }
    if (auth) {
      try {
        await signOut(auth);
      } catch (e) {
        console.warn('Sign out warning:', e);
      }
    }
    setUser(null);
    setHistory([]);
    setDiary([]);
  };

  const resetPassword = async (email: string): Promise<void> => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase de Zé Pelintra Carioca ainda não configurado neste ambiente.');
    }
    if (!email) throw new Error('Por favor, informe seu e-mail cadastrado.');
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err: any) {
      // Não revela se o e-mail existe.
      if (err?.code !== 'auth/user-not-found') throw new Error(authMessage(err, 'Não foi possível enviar o e-mail agora. Tente de novo.'));
    }
  };

  const setUserCredits = (credits: number) => {
    setUser((prev) => (prev ? { ...prev, credits } : prev));
  };

  const addHistoryItem = (item: ReadingHistory) => {
    setHistory((prev) => [item, ...prev.filter((h) => h.id !== item.id)]);
  };

  const deleteHistoryItems = async (ids: string[]) => {
    const res = await apiFetch('/api/account?action=reading_delete', { method: 'POST', body: JSON.stringify({ ids }) });
    const result = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(result.error || 'Não foi possível apagar agora. Tente de novo.');
    setHistory((prev) => prev.filter((h) => !ids.includes(h.id)));
  };

  const diaryRequest = async (action: string, body: unknown) => {
    const res = await apiFetch(`/api/account?action=${action}`, { method: 'POST', body: JSON.stringify(body) });
    const result = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(result.error || 'Não foi possível salvar agora. Seu texto continua aqui: tente de novo.');
    return result;
  };

  const addDiaryEntry = async (title: string, content: string, category: DiaryEntry['category']) => {
    const { entry } = await diaryRequest('diary_add', { title, content, category });
    setDiary((prev) => [entry, ...prev]);
  };

  const deleteDiaryEntry = async (id: string) => {
    await diaryRequest('diary_delete', { id });
    setDiary((prev) => prev.filter((d) => d.id !== id));
  };

  return (
    <AppContext.Provider
      value={{
        user,
        authReady,
        history,
        diary,
        isAuthenticating,
        register,
        login,
        loginWithGoogle,
        completeProfile,
        logout,
        resetPassword,
        getAuthToken,
        apiFetch,
        setUserCredits,
        addHistoryItem,
        deleteHistoryItems,
        addDiaryEntry,
        deleteDiaryEntry,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp deve ser usado dentro de AppProvider');
  }
  return context;
};

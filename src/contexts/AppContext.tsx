import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ORACLE_TITLES } from '../config/oracleTitles.js';
import type { UserProfile, ReadingHistory, DiaryEntry } from '../types/spiritual.js';
import {
  auth,
  db,
  isFirebaseConfigured,
  OperationType,
  handleFirestoreError,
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
  setDoc,
  query,
  where,
  getDocs,
  deleteDoc,
  limit,
  serverTimestamp,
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

async function ensureGoogleUserProfile(firebaseUser: FirebaseUser): Promise<UserProfile> {
  if (!db) {
    throw new Error('Firebase Firestore não está inicializado.');
  }
  const userPath = `users/${firebaseUser.uid}`;
  const userDocRef = doc(db, 'users', firebaseUser.uid);

  let snap;
  try {
    snap = await getDoc(userDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (snap.exists()) {
    return formatFirestoreProfile(snap.data());
  }

  const nowIso = new Date().toISOString();
  const payload = {
    uid: firebaseUser.uid,
    fullName: (firebaseUser.displayName || 'Consulente').slice(0, 160),
    email: (firebaseUser.email || '').slice(0, 180),
    phone: '',
    birthDate: '',
    birthTime: null,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo',
    credits: 0,
    isBlocked: false,
    isVerified: Boolean(firebaseUser.emailVerified),
    emailVerified: Boolean(firebaseUser.emailVerified),
    phoneVerified: false,
    mfaEnabled: false,
    antiFraudScore: 0,
    deviceFingerprint: 'web',
    role: 'user' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(userDocRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  return {
    ...payload,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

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

    // 1. Load History (bounded query)
    try {
      const histSnap = await getDocs(
        query(collection(db, 'readings'), where('uid', '==', uid), limit(50))
      );
      if (!histSnap.empty) {
        const list: ReadingHistory[] = histSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: uid,
            type: data.oracleType || 'tarot',
            title: ORACLE_TITLES[data.oracleType] || 'Consulta',
            date: data.createdAt || new Date().toISOString(),
            content: data.interpretationHtml,
            creditsUsed: data.creditCost || 1,
            readingRecord: data as any,
          };
        });
        setHistory(list);
      } else {
        setHistory([]);
      }
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, 'readings');
      } catch {
        setHistory([]);
      }
    }

    // 2. Load Diary (bounded query)
    try {
      const diarySnap = await getDocs(
        query(collection(db, 'diary'), where('userId', '==', uid), limit(50))
      );
      if (!diarySnap.empty) {
        const list: DiaryEntry[] = diarySnap.docs.map((d) =>
          formatFirestoreDiary(d.id, d.data())
        );
        setDiary(list);
      } else {
        setDiary([]);
      }
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, 'diary');
      } catch {
        setDiary([]);
      }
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

    const activeDb = db;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDocRef = doc(activeDb, 'users', firebaseUser.uid);
          const snap = await getDoc(userDocRef);
          if (snap.exists()) {
            const profile = formatFirestoreProfile(snap.data());
            setUser(profile);
            await loadUserData(profile.uid);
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

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Falha ao realizar cadastro.');
      }

      const newUser: UserProfile = result.user;

      if (auth) {
        try {
          await signInWithEmailAndPassword(auth, data.email.trim(), data.password);
        } catch (authErr) {
          console.warn('[AppContext] Client auto-login after register failed:', authErr);
        }
      }

      setUser(newUser);
      await loadUserData(newUser.uid);
      return newUser;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const login = async (email: string, password: string): Promise<UserProfile> => {
    if (!isFirebaseConfigured || !auth || !db) {
      throw new Error('Firebase de Zé Pelintra Carioca ainda não configurado neste ambiente.');
    }
    setIsAuthenticating(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const userPath = `users/${cred.user.uid}`;
      const userDocRef = doc(db, 'users', cred.user.uid);
      let snap;
      try {
        snap = await getDoc(userDocRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, userPath);
      }

      if (!snap.exists()) {
        throw new Error('Perfil de usuário não encontrado no Firestore. Contate o suporte.');
      }

      const loggedUser = formatFirestoreProfile(snap.data());

      if (loggedUser.isBlocked) {
        await signOut(auth);
        throw new Error('Esta conta foi bloqueada por razões de segurança.');
      }

      setUser(loggedUser);
      await loadUserData(loggedUser.uid);
      return loggedUser;
    } catch (err: any) {
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        throw new Error('E-mail ou senha incorretos.');
      }
      throw new Error(err.message || 'Falha ao autenticar.');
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
      const loggedUser = await ensureGoogleUserProfile(cred.user);

      if (loggedUser.isBlocked) {
        await signOut(auth);
        throw new Error('Esta conta foi bloqueada por razões de segurança.');
      }

      setUser(loggedUser);
      await loadUserData(loggedUser.uid);
      return loggedUser;
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') {
        throw new Error('Login com Google cancelado.');
      }
      if (err?.code === 'auth/popup-blocked') {
        throw new Error('O navegador bloqueou a janela do Google. Permita pop-ups para entrar.');
      }
      throw new Error(err?.message || 'Falha ao entrar com Google.');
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
    await sendPasswordResetEmail(auth, email.trim());
  };

  const setUserCredits = (credits: number) => {
    if (!user) return;
    setUser({ ...user, credits });
  };

  const addHistoryItem = (item: ReadingHistory) => {
    setHistory((prev) => [item, ...prev]);
  };

  const addDiaryEntry = async (title: string, content: string, category: DiaryEntry['category']) => {
    if (!user) return;
    const trimmedTitle = title.trim().slice(0, 200);
    const trimmedContent = content.trim().slice(0, 10000);
    if (!trimmedTitle || !trimmedContent) return;

    const entryId = `diary_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const nowIso = new Date().toISOString();
    const newEntry: DiaryEntry = {
      id: entryId,
      userId: user.uid,
      title: trimmedTitle,
      content: trimmedContent,
      category,
      date: nowIso,
      createdAt: nowIso,
    };

    setDiary((prev) => [newEntry, ...prev]);

    if (db && auth?.currentUser) {
      const entryPath = `diary/${entryId}`;
      try {
        await setDoc(doc(db, 'diary', entryId), {
          id: entryId,
          userId: user.uid,
          title: trimmedTitle,
          content: trimmedContent,
          category,
          date: nowIso,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, entryPath);
      }
    }
  };

  const deleteDiaryEntry = async (id: string) => {
    if (!user) return;
    setDiary((prev) => prev.filter((d) => d.id !== id));

    if (db && auth?.currentUser) {
      const entryPath = `diary/${id}`;
      try {
        await deleteDoc(doc(db, 'diary', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, entryPath);
      }
    }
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

import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { getAnalytics, isSupported, setAnalyticsCollectionEnabled } from 'firebase/analytics';
import { cookieChoice, onCookieChange, type CookieChoice } from '../utils/consent.js';
import appletConfig from '../../firebase-applet-config.json';

const rawProjectId =
  import.meta.env.VITE_FIREBASE_PROJECT_ID || appletConfig.projectId || '';
const rawDatabaseId =
  import.meta.env.VITE_FIREBASE_DATABASE_ID ||
  appletConfig.firestoreDatabaseId ||
  '';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || appletConfig.apiKey || '',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || appletConfig.authDomain || '',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || '',
  projectId: rawProjectId,
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    appletConfig.storageBucket ||
    '',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    appletConfig.messagingSenderId ||
    '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || appletConfig.appId || '',
  measurementId:
    import.meta.env.VITE_FIREBASE_MEASUREMENT_ID ||
    appletConfig.measurementId ||
    '',
};

export const firestoreDatabaseId = rawDatabaseId;

/**
 * Isolamento estrito de projeto:
 * Nunca reutilizar credenciais de fallback de outro projeto (ex.: Maria Padilha)
 * nem placeholders de remix.
 */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.projectId !== 'maria-padilha-rainha-das-7' &&
    firebaseConfig.projectId !== 'remixed-project-id'
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;
let analytics: any = null;

if (isFirebaseConfigured) {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  auth = getAuth(app);
  // CRITICAL: Always pass the provisioned firestoreDatabaseId explicitly when present
  db =
    firestoreDatabaseId &&
    firestoreDatabaseId !== '(default)' &&
    firestoreDatabaseId !== 'remixed-firestore-database-id'
      ? getFirestore(app, firestoreDatabaseId)
      : getFirestore(app);
  storage = getStorage(app);

  if (typeof window !== 'undefined') {
    // A contagem de visitas só liga com o aceite de cookies, e desliga se a pessoa voltar atrás.
    const applyChoice = (choice: CookieChoice | null) => {
      if (choice !== 'all') {
        if (analytics) setAnalyticsCollectionEnabled(analytics, false);
        return;
      }
      if (analytics) {
        setAnalyticsCollectionEnabled(analytics, true);
        return;
      }
      isSupported()
        .then((supported) => {
          if (supported && app && cookieChoice() !== 'needed') analytics = getAnalytics(app);
        })
        .catch(() => {
          // Ignore analytics init failure
        });
    };
    applyChoice(cookieChoice());
    onCookieChange(applyChoice);
  }
}

export { app, auth, db, storage, analytics };
export default app;
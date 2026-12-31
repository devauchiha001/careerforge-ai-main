import { setLogLevel } from "firebase/app";
import { initializeApp } from "firebase/app";
import { initializeAuth, browserSessionPersistence, browserPopupRedirectResolver } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getFunctions } from "firebase/functions";

// Firebase warnings may contain account paths. Surface sanitized UI errors instead.
setLogLevel("silent");
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = initializeAuth(firebaseApp, { persistence:browserSessionPersistence, popupRedirectResolver:browserPopupRedirectResolver });
export const database = getDatabase(firebaseApp);
export const functions = getFunctions(firebaseApp);

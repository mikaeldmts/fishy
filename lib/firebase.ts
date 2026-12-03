import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getDatabase, type Database } from "firebase/database";

/** Valores injetados pelo bloco `env` de next.config.js a partir das variáveis da Vercel. */
export const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY ?? "",
  authDomain: process.env.FIREBASE_AUTHDOMAIN ?? "",
  databaseURL: process.env.FIREBASE_DATABASEURL ?? "",
  projectId: process.env.FIREBASE_PROJECTID ?? "",
  storageBucket: process.env.FIREBASE_STORAGEBUCKET ?? "",
  messagingSenderId: process.env.FIREBASE_SENDERID ?? "",
  appId: process.env.FIREBASE_APPID ?? "",
};

export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.databaseURL && firebaseConfig.projectId,
);

let app: FirebaseApp | null = null;
let database: Database | null = null;

if (firebaseConfigured) {
  try {
    // Singleton: reaproveita a app já inicializada (inclusive no hot reload).
    app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    database = getDatabase(app);
  } catch (error) {
    console.error("Falha ao inicializar o Firebase:", error);
    app = null;
    database = null;
  }
}

/** `null` quando as chaves não estão configuradas (o jogo cai no modo solo). */
export const rtdb = database;
export const firebaseApp = app;

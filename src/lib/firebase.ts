import { initializeApp } from "firebase/app";

// Firebase web config identifies the project; it does not authorise anything,
// so it is safe in the client bundle. It is read from the environment so this
// deployment talks to its own project (and its own Realtime Database) instead
// of a config baked into the source.
//
// These variables are stored without a VITE_ prefix, so `vite.config.ts` adds
// FIREBASE_ to `envPrefix` — without that Vite never inlines them.
const env = import.meta.env;

const firebaseConfig = {
  apiKey: env.FIREBASE_API_KEY,
  authDomain: env.FIREBASE_AUTHDOMAIN,
  databaseURL: env.FIREBASE_DATABASEURL,
  projectId: env.FIREBASE_PROJECTID,
  storageBucket: env.FIREBASE_STORAGEBUCKET,
  messagingSenderId: env.FIREBASE_SENDERID,
  appId: env.FIREBASE_APPID,
  measurementId: env.FIREBASE_MEASUREMENTID,
};

export const app = initializeApp(firebaseConfig);

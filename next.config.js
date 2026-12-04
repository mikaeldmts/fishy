/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["*.vercel.run", "*.p1.mlaiworld.com", "127.0.0.1", "localhost"],
  reactStrictMode: true,
  // As 7 variáveis do Firebase Realtime Database cadastradas na Vercel.
  // São expostas ao cliente pelo bloco env (sem prefixo NEXT_PUBLIC_).
  env: {
    FIREBASE_API_KEY: process.env.FIREBASE_API_KEY,
    FIREBASE_AUTHDOMAIN: process.env.FIREBASE_AUTHDOMAIN,
    FIREBASE_DATABASEURL: process.env.FIREBASE_DATABASEURL,
    FIREBASE_PROJECTID: process.env.FIREBASE_PROJECTID,
    FIREBASE_STORAGEBUCKET: process.env.FIREBASE_STORAGEBUCKET,
    FIREBASE_SENDERID: process.env.FIREBASE_SENDERID,
    FIREBASE_APPID: process.env.FIREBASE_APPID,
  },
};

module.exports = nextConfig;

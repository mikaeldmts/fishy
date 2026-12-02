/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // mantém o RSC em cache por 30s: voltar/avançar e revisitar menus fica instantâneo
    staleTimes: { dynamic: 30, static: 180 },
  },
  serverExternalPackages: ["@prisma/client", "phaser"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.public.blob.vercel-storage.com" },
    ],
  },
};

module.exports = nextConfig;

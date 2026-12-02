import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Fishy — pesca idle social em pixel art",
    template: "%s · Fishy",
  },
  description:
    "Um lago, uma casinha, quatro personagens e mais de 60 itens para pescar. Jogo idle social em pixel art, sem pay-to-win.",
  applicationName: "Fishy",
  keywords: ["jogo de pesca", "idle game", "pixel art", "cozy game", "fishy"],
  icons: [{ url: "/sprites/favicon.svg", type: "image/svg+xml" }],
  openGraph: {
    title: "Fishy — pesca idle social",
    description: "Deixe a vara na água, volte depois e colete tesouros. Sem pay-to-win.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#102a36",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&family=Pixelify+Sans:wght@400..700&family=VT323&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-sand-100">{children}</body>
    </html>
  );
}

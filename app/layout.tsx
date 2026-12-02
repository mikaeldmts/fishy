import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Fishy — pesca idle com avatares fofos",
    template: "%s · Fishy",
  },
  description:
    "Um lago, uma casinha, avatares pixelados fofos e dezenas de skins para equipar. Jogo idle social, sem pay-to-win.",
  applicationName: "Fishy",
  keywords: ["jogo de pesca", "idle game", "pixel art", "cozy game", "fishy", "avatares"],
  icons: [{ url: "/sprites/favicon.svg", type: "image/svg+xml" }],
  openGraph: {
    title: "Fishy — pesca idle com avatares fofos",
    description: "Deixe a vara na água, volte depois e colete tesouros. Skins fofas, zero pay-to-win.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#050409",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-theme="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@400;500;600;700;800&family=Nunito:wght@400;500;600;700;800&family=VT323&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-sand-100 text-ink">{children}</body>
    </html>
  );
}

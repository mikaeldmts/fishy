import type { Metadata, Viewport } from "next";
import ZoomGuard from "@/components/ZoomGuard";
import "./globals.css";
import "./game.css";

export const metadata: Metadata = {
  title: "Fishy — pescaria no lago",
  description: "Entre no lago, jogue a linha e pesque em tempo real com outros jogadores.",
};

export const viewport: Viewport = {
  themeColor: "#08182a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <ZoomGuard />
        {children}
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fishy — pescaria no lago",
  description: "Entre no lago, jogue a linha e pesque em tempo real com outros jogadores.",
};

export const viewport: Viewport = {
  themeColor: "#08182a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

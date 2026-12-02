export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body style={{ background: '#0a1a2f', color: 'white', fontFamily: 'sans-serif' }}>{children}</body>
    </html>
  )
}

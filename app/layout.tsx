import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: '9Devs — Marketplace de Contas de Jogos',
  description: 'Compre e venda contas de jogos com segurança. Valorant, CS2, Free Fire, Fortnite e muito mais. Idealizado por devs, para gamers.',
  keywords: ['marketplace', 'contas de jogos', 'valorant', 'cs2', 'free fire', 'fortnite', '9devs'],
  openGraph: {
    title: '9Devs — Marketplace de Contas de Jogos',
    description: 'Compre e venda contas de jogos com segurança.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="font-sans antialiased bg-background text-foreground">
        {children}
      </body>
    </html>
  )
}

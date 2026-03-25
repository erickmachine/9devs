import Link from 'next/link'
import { Github, Twitter, Instagram } from 'lucide-react'

export function Footer() {
  return (
    <footer className="border-t border-border bg-card mt-20">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
                <span className="font-mono text-sm font-bold text-primary-foreground">9D</span>
              </div>
              <span className="font-bold text-foreground">9Devs</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Idealizado por devs, para gamers. O marketplace mais seguro para comprar e vender contas de jogos.
            </p>
            <div className="flex items-center gap-3 mt-4">
              <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                <Twitter className="h-4 w-4" />
              </a>
              <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                <Instagram className="h-4 w-4" />
              </a>
              <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                <Github className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3">Marketplace</h3>
            <ul className="space-y-2">
              {['Valorant', 'CS2', 'Free Fire', 'Fortnite', 'Clash Royale'].map((game) => (
                <li key={game}>
                  <Link href={`/marketplace?category=${game.toLowerCase().replace(/\s+/g, '-')}`} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {game}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3">Suporte</h3>
            <ul className="space-y-2">
              {[
                { label: 'Central de Ajuda', href: '/help' },
                { label: 'Chat de Suporte', href: '/chat?support=true' },
                { label: 'Solicitar Reembolso', href: '/refund' },
                { label: 'Reportar Problema', href: '/report' },
              ].map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3">Legal</h3>
            <ul className="space-y-2">
              {[
                { label: 'Termos de Uso', href: '/terms' },
                { label: 'Politica de Privacidade', href: '/privacy' },
                { label: 'Politica de Reembolso', href: '/refund-policy' },
              ].map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} 9Devs. Todos os direitos reservados.
          </p>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            <span className="text-xs text-muted-foreground">Plataforma operacional</span>
          </div>
        </div>
      </div>
    </footer>
  )
}

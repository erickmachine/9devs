import Link from 'next/link'
import { Shield, Star, CheckCircle, Clock, TrendingUp, Users, ShoppingBag, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Navbar } from '@/components/navbar'
import { Footer } from '@/components/footer'
import { getSession } from '@/lib/auth'
import { query } from '@/lib/db'

async function getStats() {
  try {
    const [usersResult, listingsResult, salesResult] = await Promise.all([
      query<{ count: string }>('SELECT COUNT(*) as count FROM users'),
      query<{ count: string }>('SELECT COUNT(*) as count FROM listings WHERE status = $1', ['active']),
      query<{ count: string }>('SELECT COUNT(*) as count FROM transactions WHERE status = $1', ['released']),
    ])
    return {
      users: parseInt(usersResult[0]?.count || '0'),
      listings: parseInt(listingsResult[0]?.count || '0'),
      sales: parseInt(salesResult[0]?.count || '0'),
    }
  } catch {
    return { users: 0, listings: 0, sales: 0 }
  }
}

async function getFeaturedListings() {
  try {
    return await query<{
      id: string
      title: string
      price: number
      images: string[]
      category_name: string
      seller_name: string
      seller_trust_seal: boolean
    }>(
      `SELECT l.id, l.title, l.price, l.images,
              c.name as category_name,
              u.display_name as seller_name,
              u.trust_seal as seller_trust_seal
       FROM listings l
       JOIN categories c ON c.id = l.category_id
       JOIN users u ON u.id = l.seller_id
       WHERE l.status = 'active' AND l.featured = true
       ORDER BY l.created_at DESC
       LIMIT 6`
    )
  } catch {
    return []
  }
}

const GAME_CATEGORIES = [
  { name: 'Valorant', slug: 'valorant', color: '#FF4654', icon: '🎯' },
  { name: 'CS2', slug: 'cs2', color: '#F0A500', icon: '💣' },
  { name: 'Free Fire', slug: 'free-fire', color: '#FF6B2B', icon: '🔥' },
  { name: 'Fortnite', slug: 'fortnite', color: '#00D1FF', icon: '⚡' },
  { name: 'Clash Royale', slug: 'clash-royale', color: '#7B68EE', icon: '👑' },
  { name: 'LoL', slug: 'league-of-legends', color: '#C69B3A', icon: '⚔️' },
  { name: 'Roblox', slug: 'roblox', color: '#E44040', icon: '🟥' },
  { name: 'Gift Cards', slug: 'gift-cards', color: '#4CAF50', icon: '🎁' },
]

export default async function HomePage() {
  const [user, stats, featured] = await Promise.all([
    getSession(),
    getStats(),
    getFeaturedListings(),
  ])

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      {/* Hero */}
      <section className="relative overflow-hidden px-4 pb-20 pt-20">
        {/* Background glow */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-1/2 left-1/2 -translate-x-1/2 h-[600px] w-[600px] rounded-full bg-primary/5 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-4xl text-center">
          <Badge variant="secondary" className="mb-6 border-primary/30 bg-primary/10 text-primary">
            <Zap className="mr-1.5 h-3 w-3" />
            Marketplace #1 de Contas de Jogos
          </Badge>

          <h1 className="text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Compre e venda contas
            <br />
            <span className="text-primary">com total seguranca</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground leading-relaxed">
            O marketplace mais confiavel para contas de jogos. Carteira virtual, chat protegido, sistema de avaliacao e suporte 24h.
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link href="/marketplace">
              <Button size="lg" className="min-w-40">
                <ShoppingBag className="mr-2 h-4 w-4" />
                Ver Anuncios
              </Button>
            </Link>
            <Link href="/listings/new">
              <Button size="lg" variant="outline" className="min-w-40">
                Vender Conta
              </Button>
            </Link>
          </div>

          {/* Stats */}
          <div className="mt-12 grid grid-cols-3 gap-4 sm:gap-8">
            {[
              { label: 'Usuarios', value: stats.users > 0 ? stats.users.toLocaleString('pt-BR') : '1.000+', icon: Users },
              { label: 'Anuncios Ativos', value: stats.listings > 0 ? stats.listings.toLocaleString('pt-BR') : '500+', icon: ShoppingBag },
              { label: 'Vendas Realizadas', value: stats.sales > 0 ? stats.sales.toLocaleString('pt-BR') : '2.000+', icon: TrendingUp },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-border bg-card p-4">
                <stat.icon className="mx-auto mb-2 h-5 w-5 text-primary" />
                <div className="text-2xl font-bold font-mono text-foreground">{stat.value}</div>
                <div className="text-xs text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Game Categories */}
      <section className="px-4 pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground">Jogos em Destaque</h2>
            <Link href="/marketplace" className="text-sm text-primary hover:underline">
              Ver todos
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {GAME_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/marketplace?category=${cat.slug}`}
                className="group flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-4 text-center transition-all hover:border-primary/50 hover:bg-secondary"
              >
                <span className="text-2xl" role="img" aria-label={cat.name}>{cat.icon}</span>
                <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground">{cat.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Listings */}
      {featured.length > 0 && (
        <section className="px-4 pb-16">
          <div className="mx-auto max-w-7xl">
            <div className="mb-8 flex items-center justify-between">
              <h2 className="text-xl font-bold text-foreground">Anuncios em Destaque</h2>
              <Link href="/marketplace" className="text-sm text-primary hover:underline">
                Ver marketplace
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trust Features */}
      <section className="px-4 pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="rounded-2xl border border-border bg-card p-8 lg:p-12">
            <div className="mx-auto max-w-2xl text-center mb-10">
              <h2 className="text-2xl font-bold text-foreground text-balance">
                Por que confiar na 9Devs?
              </h2>
              <p className="mt-3 text-muted-foreground">
                Construimos a plataforma mais segura para transacoes de contas de jogos.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: Shield,
                  title: 'Pagamento Seguro',
                  desc: 'Integracao com InfinitePay. Seu dinheiro fica retido por 3 dias apos a venda.',
                },
                {
                  icon: CheckCircle,
                  title: 'Vendedores Verificados',
                  desc: 'Verificamos documentos e residencia dos vendedores para sua seguranca.',
                },
                {
                  icon: Star,
                  title: 'Sistema de Avaliacao',
                  desc: 'Compradores avaliam vendedores. Selo de Confianca para quem tem 5+ positivas.',
                },
                {
                  icon: Clock,
                  title: 'Reembolso em 3 Dias',
                  desc: 'Pode solicitar reembolso em ate 3 dias apos a compra. Protecao garantida.',
                },
              ].map((feature) => (
                <div key={feature.title} className="flex flex-col gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <feature.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold text-foreground">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      {!user && (
        <section className="px-4 pb-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold text-foreground text-balance">
              Pronto para comecar?
            </h2>
            <p className="mt-3 text-muted-foreground">
              Crie sua conta gratuitamente e comece a comprar ou vender hoje mesmo.
            </p>
            <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Link href="/register">
                <Button size="lg">Criar Conta Gratis</Button>
              </Link>
              <Link href="/marketplace">
                <Button size="lg" variant="outline">Explorar Anuncios</Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      <Footer />
    </div>
  )
}

function ListingCard({ listing }: {
  listing: {
    id: string
    title: string
    price: number
    images: string[]
    category_name: string
    seller_name: string
    seller_trust_seal: boolean
  }
}) {
  return (
    <Link href={`/listings/${listing.id}`} className="group">
      <div className="rounded-xl border border-border bg-card overflow-hidden transition-all hover:border-primary/40 hover:bg-secondary/50">
        <div className="aspect-video bg-secondary flex items-center justify-center">
          {listing.images?.[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={listing.images[0]} alt={listing.title} className="h-full w-full object-cover" />
          ) : (
            <ShoppingBag className="h-12 w-12 text-muted-foreground/30" />
          )}
        </div>
        <div className="p-4">
          <Badge variant="secondary" className="mb-2 text-xs">{listing.category_name}</Badge>
          <h3 className="font-medium text-foreground line-clamp-1 text-sm">{listing.title}</h3>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-lg font-bold font-mono text-primary">
              R$ {Number(listing.price).toFixed(2)}
            </span>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              {listing.seller_trust_seal && (
                <Shield className="h-3 w-3 text-primary" />
              )}
              <span>{listing.seller_name}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}

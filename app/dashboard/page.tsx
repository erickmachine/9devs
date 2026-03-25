import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
  ShoppingBag, Wallet, MessageSquare, TrendingUp, Star,
  Shield, Plus, ArrowUpRight, ArrowDownLeft, Clock, CheckCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Navbar } from '@/components/navbar'
import { getSession } from '@/lib/auth'
import { query } from '@/lib/db'

async function getDashboardData(userId: string) {
  const [listings, transactions, reviews] = await Promise.all([
    query<{
      id: string
      title: string
      price: number
      status: string
      view_count: number
      created_at: string
    }>(
      `SELECT id, title, price, status, view_count, created_at
       FROM listings WHERE seller_id = $1 ORDER BY created_at DESC LIMIT 5`,
      [userId]
    ),
    query<{
      id: string
      amount: number
      status: string
      created_at: string
      listing_title: string
      other_name: string
      is_buyer: boolean
    }>(
      `SELECT t.id, t.amount, t.status, t.created_at,
              l.title as listing_title,
              CASE WHEN t.buyer_id = $1 THEN u_seller.display_name ELSE u_buyer.display_name END as other_name,
              t.buyer_id = $1 as is_buyer
       FROM transactions t
       JOIN listings l ON l.id = t.listing_id
       JOIN users u_buyer ON u_buyer.id = t.buyer_id
       JOIN users u_seller ON u_seller.id = t.seller_id
       WHERE t.buyer_id = $1 OR t.seller_id = $1
       ORDER BY t.created_at DESC LIMIT 5`,
      [userId]
    ),
    query<{ rating: number; comment: string; reviewer_name: string; created_at: string }>(
      `SELECT r.rating, r.comment, u.display_name as reviewer_name, r.created_at
       FROM reviews r
       JOIN users u ON u.id = r.reviewer_id
       WHERE r.reviewed_id = $1
       ORDER BY r.created_at DESC LIMIT 3`,
      [userId]
    ),
  ])
  return { listings, transactions, reviews }
}

export default async function DashboardPage() {
  const user = await getSession()
  if (!user) redirect('/login')

  const { listings, transactions, reviews } = await getDashboardData(user.id)

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="mx-auto max-w-7xl px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14 border-2 border-primary/30">
              <AvatarImage src={user.avatar_url || ''} alt={user.display_name} />
              <AvatarFallback className="bg-primary text-primary-foreground text-lg font-bold">
                {user.display_name?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-foreground">{user.display_name}</h1>
                {user.trust_seal && (
                  <Badge className="bg-primary/20 text-primary border-primary/30 text-xs">
                    <Shield className="mr-1 h-3 w-3" />
                    Confiavel
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">@{user.username}</p>
            </div>
          </div>
          <Link href="/listings/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Novo Anuncio
            </Button>
          </Link>
        </div>

        {/* Stats cards */}
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              label: 'Saldo Disponivel',
              value: `R$ ${Number(user.balance).toFixed(2)}`,
              icon: Wallet,
              href: '/wallet',
              accent: true,
            },
            {
              label: 'Total de Vendas',
              value: user.total_sales.toString(),
              icon: TrendingUp,
              href: '/transactions',
              accent: false,
            },
            {
              label: 'Compras Realizadas',
              value: user.total_purchases.toString(),
              icon: ShoppingBag,
              href: '/transactions',
              accent: false,
            },
            {
              label: 'Avaliacoes Positivas',
              value: user.positive_ratings.toString(),
              icon: Star,
              href: '/profile',
              accent: false,
            },
          ].map((stat) => (
            <Link key={stat.label} href={stat.href}>
              <div className={`rounded-xl border p-5 transition-colors hover:bg-secondary/50 ${stat.accent ? 'border-primary/40 bg-primary/5' : 'border-border bg-card'}`}>
                <div className="flex items-center justify-between mb-3">
                  <stat.icon className={`h-5 w-5 ${stat.accent ? 'text-primary' : 'text-muted-foreground'}`} />
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground/40" />
                </div>
                <div className={`text-2xl font-bold font-mono ${stat.accent ? 'text-primary' : 'text-foreground'}`}>
                  {stat.value}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">{stat.label}</div>
              </div>
            </Link>
          ))}
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* My Listings */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-foreground">Meus Anuncios</h2>
              <Link href="/my-listings" className="text-sm text-primary hover:underline">Ver todos</Link>
            </div>
            {listings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center">
                <ShoppingBag className="mx-auto mb-3 h-8 w-8 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">Voce nao tem anuncios ainda.</p>
                <Link href="/listings/new" className="mt-2 inline-block text-sm text-primary hover:underline">
                  Criar primeiro anuncio
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {listings.map((listing) => (
                  <div key={listing.id} className="flex items-center justify-between rounded-lg border border-border bg-card p-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{listing.title}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="text-xs font-mono text-primary">R$ {Number(listing.price).toFixed(2)}</span>
                        <span className="text-xs text-muted-foreground">{listing.view_count} views</span>
                      </div>
                    </div>
                    <Badge
                      variant={listing.status === 'active' ? 'default' : 'secondary'}
                      className="ml-3 text-xs shrink-0"
                    >
                      {listing.status === 'active' ? 'Ativo' : listing.status === 'sold' ? 'Vendido' : 'Pausado'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent Transactions */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-foreground">Ultimas Transacoes</h2>
              <Link href="/transactions" className="text-sm text-primary hover:underline">Ver todas</Link>
            </div>
            {transactions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center">
                <TrendingUp className="mx-auto mb-3 h-8 w-8 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">Nenhuma transacao ainda.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {transactions.map((tx) => (
                  <div key={tx.id} className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${tx.is_buyer ? 'bg-destructive/10' : 'bg-primary/10'}`}>
                      {tx.is_buyer
                        ? <ArrowDownLeft className="h-4 w-4 text-destructive" />
                        : <ArrowUpRight className="h-4 w-4 text-primary" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{tx.listing_title}</p>
                      <p className="text-xs text-muted-foreground">{tx.is_buyer ? 'Comprado de' : 'Vendido para'} {tx.other_name}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-sm font-mono font-bold ${tx.is_buyer ? 'text-destructive' : 'text-primary'}`}>
                        {tx.is_buyer ? '-' : '+'}R$ {Number(tx.amount).toFixed(2)}
                      </p>
                      <Badge variant="secondary" className="text-xs">
                        {tx.status === 'released' ? <><CheckCircle className="mr-1 h-2.5 w-2.5" />Concluido</> : tx.status === 'held' ? <><Clock className="mr-1 h-2.5 w-2.5" />Em analise</> : tx.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Reviews */}
        {reviews.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-4 font-semibold text-foreground">Avaliacoes Recebidas</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {reviews.map((review, i) => (
                <div key={i} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-1 mb-2">
                    {Array.from({ length: 5 }).map((_, j) => (
                      <Star key={j} className={`h-4 w-4 ${j < review.rating ? 'fill-primary text-primary' : 'text-muted-foreground/30'}`} />
                    ))}
                  </div>
                  {review.comment && (
                    <p className="text-sm text-foreground mb-2 leading-relaxed">&quot;{review.comment}&quot;</p>
                  )}
                  <p className="text-xs text-muted-foreground">— {review.reviewer_name}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

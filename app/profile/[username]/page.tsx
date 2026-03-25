import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  Star, Shield, CheckCircle, ShoppingBag, Clock, MessageSquare,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Navbar } from '@/components/navbar'
import { getSession } from '@/lib/auth'
import { query, queryOne } from '@/lib/db'

async function getProfile(username: string) {
  const user = await queryOne<{
    id: string
    username: string
    display_name: string
    avatar_url: string | null
    bio: string | null
    is_verified: boolean
    doc_verified: boolean
    address_verified: boolean
    trust_seal: boolean
    positive_ratings: number
    total_sales: number
    total_purchases: number
    created_at: string
  }>(
    `SELECT id, username, display_name, avatar_url, bio,
            is_verified, doc_verified, address_verified, trust_seal,
            positive_ratings, total_sales, total_purchases, created_at
     FROM users WHERE username = $1`,
    [username]
  )
  return user
}

async function getProfileListings(userId: string) {
  return query<{
    id: string
    title: string
    price: number
    images: string[]
    category_name: string
    created_at: string
  }>(
    `SELECT l.id, l.title, l.price, l.images, c.name as category_name, l.created_at
     FROM listings l
     JOIN categories c ON c.id = l.category_id
     WHERE l.seller_id = $1 AND l.status = 'active'
     ORDER BY l.created_at DESC
     LIMIT 12`,
    [userId]
  )
}

async function getProfileReviews(userId: string) {
  return query<{
    rating: number
    comment: string | null
    reviewer_name: string
    reviewer_avatar: string | null
    created_at: string
  }>(
    `SELECT r.rating, r.comment,
            u.display_name as reviewer_name, u.avatar_url as reviewer_avatar,
            r.created_at
     FROM reviews r
     JOIN users u ON u.id = r.reviewer_id
     WHERE r.reviewed_id = $1
     ORDER BY r.created_at DESC
     LIMIT 20`,
    [userId]
  )
}

export default async function SellerProfilePage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params
  const [currentUser, profile] = await Promise.all([getSession(), getProfile(username)])

  if (!profile) notFound()

  const [listings, reviews] = await Promise.all([
    getProfileListings(profile.id),
    getProfileReviews(profile.id),
  ])

  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null

  const memberSince = new Date(profile.created_at).toLocaleDateString('pt-BR', {
    month: 'long', year: 'numeric',
  })

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={currentUser} />

      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* Profile header */}
        <div className="mb-8 rounded-2xl border border-border bg-card p-6 lg:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <Avatar className="h-20 w-20 border-2 border-primary/20 shrink-0">
              <AvatarImage src={profile.avatar_url || ''} alt={profile.display_name} />
              <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-bold">
                {profile.display_name?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="text-2xl font-bold text-foreground">{profile.display_name}</h1>
                {profile.trust_seal && (
                  <Badge className="bg-primary/20 text-primary border-primary/30">
                    <Shield className="mr-1 h-3 w-3" />
                    Vendedor Confiavel
                  </Badge>
                )}
              </div>
              <p className="text-muted-foreground text-sm mb-3">@{profile.username}</p>

              {profile.bio && (
                <p className="text-sm text-foreground leading-relaxed mb-4 max-w-2xl">{profile.bio}</p>
              )}

              {/* Verification badges */}
              <div className="flex flex-wrap gap-2 mb-4">
                {profile.is_verified && (
                  <span className="inline-flex items-center gap-1 text-xs text-primary bg-primary/10 rounded-full px-2.5 py-1">
                    <CheckCircle className="h-3 w-3" />
                    Email verificado
                  </span>
                )}
                {profile.doc_verified && (
                  <span className="inline-flex items-center gap-1 text-xs text-blue-400 bg-blue-400/10 rounded-full px-2.5 py-1">
                    <CheckCircle className="h-3 w-3" />
                    Documento verificado
                  </span>
                )}
                {profile.address_verified && (
                  <span className="inline-flex items-center gap-1 text-xs text-green-400 bg-green-400/10 rounded-full px-2.5 py-1">
                    <CheckCircle className="h-3 w-3" />
                    Endereco verificado
                  </span>
                )}
              </div>

              {/* Stats */}
              <div className="flex flex-wrap gap-6">
                <div className="text-center">
                  <div className="font-bold font-mono text-foreground text-xl">{profile.total_sales}</div>
                  <div className="text-xs text-muted-foreground">Vendas</div>
                </div>
                <div className="text-center">
                  <div className="font-bold font-mono text-foreground text-xl">{profile.positive_ratings}</div>
                  <div className="text-xs text-muted-foreground">Positivas</div>
                </div>
                {avgRating && (
                  <div className="text-center">
                    <div className="font-bold font-mono text-primary text-xl flex items-center gap-1">
                      <Star className="h-4 w-4 fill-primary" />
                      {avgRating}
                    </div>
                    <div className="text-xs text-muted-foreground">Media</div>
                  </div>
                )}
                <div className="text-center">
                  <div className="font-bold text-foreground text-sm">{memberSince}</div>
                  <div className="text-xs text-muted-foreground">Membro desde</div>
                </div>
              </div>
            </div>

            {currentUser && currentUser.id !== profile.id && (
              <div className="shrink-0">
                <Button asChild variant="outline">
                  <Link href={`/chat?user=${profile.id}`}>
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Enviar mensagem
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Active listings */}
          <section className="lg:col-span-2">
            <h2 className="mb-4 font-semibold text-foreground">
              Anuncios Ativos ({listings.length})
            </h2>
            {listings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-12 text-center">
                <ShoppingBag className="mx-auto mb-3 h-8 w-8 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">Nenhum anuncio ativo.</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {listings.map((l) => (
                  <Link key={l.id} href={`/listings/${l.id}`} className="group">
                    <div className="rounded-xl border border-border bg-card overflow-hidden transition-all hover:border-primary/40 hover:bg-secondary/50">
                      <div className="aspect-video bg-secondary flex items-center justify-center">
                        {l.images?.[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={l.images[0]} alt={l.title} className="h-full w-full object-cover" />
                        ) : (
                          <ShoppingBag className="h-8 w-8 text-muted-foreground/30" />
                        )}
                      </div>
                      <div className="p-4">
                        <Badge variant="secondary" className="mb-1.5 text-xs">{l.category_name}</Badge>
                        <p className="text-sm font-medium text-foreground line-clamp-1">{l.title}</p>
                        <p className="mt-2 text-lg font-bold font-mono text-primary">
                          R$ {Number(l.price).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Reviews */}
          <section>
            <h2 className="mb-4 font-semibold text-foreground">
              Avaliacoes ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center">
                <Star className="mx-auto mb-3 h-8 w-8 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">Nenhuma avaliacao ainda.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((r, i) => (
                  <div key={i} className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Avatar className="h-7 w-7">
                        <AvatarImage src={r.reviewer_avatar || ''} />
                        <AvatarFallback className="bg-secondary text-foreground text-xs font-bold">
                          {r.reviewer_name?.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium text-foreground">{r.reviewer_name}</span>
                    </div>
                    <div className="flex items-center gap-0.5 mb-2">
                      {Array.from({ length: 5 }).map((_, j) => (
                        <Star
                          key={j}
                          className={`h-3.5 w-3.5 ${j < r.rating ? 'fill-primary text-primary' : 'text-muted-foreground/20'}`}
                        />
                      ))}
                    </div>
                    {r.comment && (
                      <p className="text-sm text-foreground leading-relaxed">&quot;{r.comment}&quot;</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-2">
                      {new Date(r.created_at).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}

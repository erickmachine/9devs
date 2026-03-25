import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Shield, Star, Clock, CheckCircle, MessageSquare, Flag, Mail, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Navbar } from '@/components/navbar'
import { Footer } from '@/components/footer'
import { BuyButton } from '@/components/buy-button'
import { getSession } from '@/lib/auth'
import { queryOne, query } from '@/lib/db'

interface ListingDetail {
  id: string
  title: string
  description: string
  price: number
  images: string[] | null
  original_email_included: boolean
  is_original_owner: boolean
  status: string
  view_count: number
  created_at: string
  category_name: string
  category_slug: string
  seller_id: string
  seller_name: string
  seller_username: string
  seller_avatar: string | null
  seller_trust_seal: boolean
  seller_positive_ratings: number
  seller_total_sales: number
  seller_doc_verified: boolean
  seller_address_verified: boolean
  seller_created_at: string
}

async function getListingDetail(id: string): Promise<ListingDetail | null> {
  await query('UPDATE listings SET view_count = view_count + 1 WHERE id = $1', [id]).catch(() => null)
  return queryOne<ListingDetail>(
    `SELECT l.id, l.title, l.description, l.price, l.images,
            l.original_email_included, l.is_original_owner, l.status,
            l.view_count, l.created_at,
            c.name as category_name, c.slug as category_slug,
            u.id as seller_id, u.display_name as seller_name,
            u.username as seller_username, u.avatar_url as seller_avatar,
            u.trust_seal as seller_trust_seal,
            u.positive_ratings as seller_positive_ratings,
            u.total_sales as seller_total_sales,
            u.doc_verified as seller_doc_verified,
            u.address_verified as seller_address_verified,
            u.created_at as seller_created_at
     FROM listings l
     JOIN categories c ON c.id = l.category_id
     JOIN users u ON u.id = l.seller_id
     WHERE l.id = $1`,
    [id]
  )
}

async function getSellerReviews(sellerId: string) {
  return query<{ rating: number; comment: string; reviewer_name: string; created_at: string }>(
    `SELECT r.rating, r.comment, u.display_name as reviewer_name, r.created_at
     FROM reviews r
     JOIN users u ON u.id = r.reviewer_id
     WHERE r.reviewed_id = $1
     ORDER BY r.created_at DESC LIMIT 5`,
    [sellerId]
  )
}

export default async function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [user, listing] = await Promise.all([getSession(), getListingDetail(id)])

  if (!listing) notFound()

  const reviews = await getSellerReviews(listing.seller_id)

  const sellerSince = new Date(listing.seller_created_at)
  const monthsOnPlatform = Math.floor((Date.now() - sellerSince.getTime()) / (1000 * 60 * 60 * 24 * 30))

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* Breadcrumb */}
        <nav className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
          <Link href="/marketplace" className="hover:text-foreground">Marketplace</Link>
          <span>/</span>
          <Link href={`/marketplace?category=${listing.category_slug}`} className="hover:text-foreground">{listing.category_name}</Link>
          <span>/</span>
          <span className="text-foreground truncate max-w-48">{listing.title}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Images */}
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="aspect-video bg-secondary flex items-center justify-center">
                {listing.images?.[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={listing.images[0]} alt={listing.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="text-6xl opacity-20">🎮</div>
                )}
              </div>
              {listing.images && listing.images.length > 1 && (
                <div className="flex gap-2 p-3">
                  {listing.images.slice(1).map((img, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={img} alt="" className="h-16 w-24 rounded object-cover border border-border" />
                  ))}
                </div>
              )}
            </div>

            {/* Title & Details */}
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                <div>
                  <Badge variant="secondary" className="mb-2">{listing.category_name}</Badge>
                  <h1 className="text-xl font-bold text-foreground text-balance">{listing.title}</h1>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold font-mono text-primary">
                    R$ {Number(listing.price).toFixed(2)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{listing.view_count} visualizacoes</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                {listing.original_email_included && (
                  <Badge className="bg-primary/10 text-primary border-primary/30">
                    <Mail className="mr-1 h-3 w-3" />
                    Email de criacao incluso
                  </Badge>
                )}
                {listing.is_original_owner && (
                  <Badge className="bg-primary/10 text-primary border-primary/30">
                    <User className="mr-1 h-3 w-3" />
                    Dono original
                  </Badge>
                )}
              </div>

              <Separator className="mb-4" />

              <div>
                <h2 className="text-sm font-semibold text-foreground mb-2">Descricao</h2>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {listing.description || 'Sem descricao adicional.'}
                </p>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Buy button */}
            {listing.status === 'active' && (
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="text-2xl font-bold font-mono text-primary mb-4">
                  R$ {Number(listing.price).toFixed(2)}
                </div>
                {user ? (
                  user.id !== listing.seller_id ? (
                    <div className="space-y-3">
                      <BuyButton
                        listingId={listing.id}
                        price={listing.price}
                        title={listing.title}
                      />
                      <Link href={`/chat?listing=${listing.id}&seller=${listing.seller_id}`} className="block">
                        <Button variant="outline" className="w-full" size="lg">
                          <MessageSquare className="mr-2 h-4 w-4" />
                          Falar com Vendedor
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <Link href={`/listings/${listing.id}/edit`}>
                      <Button variant="outline" className="w-full">Editar Anuncio</Button>
                    </Link>
                  )
                ) : (
                  <div className="space-y-3">
                    <Link href="/login">
                      <Button className="w-full" size="lg">Entrar para Comprar</Button>
                    </Link>
                    <p className="text-xs text-center text-muted-foreground">
                      <Link href="/register" className="text-primary hover:underline">Criar conta gratis</Link>
                    </p>
                  </div>
                )}

                <div className="mt-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Shield className="h-3.5 w-3.5 text-primary" />
                    <span>Pagamento via <strong className="text-foreground">InfinitePay</strong></span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    <span>Reembolso em ate 3 dias</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CheckCircle className="h-3.5 w-3.5 text-primary" />
                    <span>Entrega pelo chat da plataforma</span>
                  </div>
                </div>
              </div>
            )}

            {/* Seller profile */}
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Sobre o Vendedor</h3>
              <Link href={`/seller/${listing.seller_username}`} className="flex items-center gap-3 mb-4">
                <Avatar className="h-12 w-12 border border-border">
                  <AvatarImage src={listing.seller_avatar || ''} />
                  <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                    {listing.seller_name?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-foreground text-sm">{listing.seller_name}</span>
                    {listing.seller_trust_seal && (
                      <Shield className="h-3.5 w-3.5 text-primary" />
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">@{listing.seller_username}</span>
                </div>
              </Link>

              <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Na plataforma</span>
                  <span className="text-foreground">{monthsOnPlatform > 0 ? `${monthsOnPlatform} mes${monthsOnPlatform !== 1 ? 'es' : ''}` : 'Novo'}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Vendas realizadas</span>
                  <span className="text-foreground">{listing.seller_total_sales}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Avaliacoes positivas</span>
                  <div className="flex items-center gap-1">
                    <Star className="h-3 w-3 fill-primary text-primary" />
                    <span className="text-foreground">{listing.seller_positive_ratings}</span>
                  </div>
                </div>
              </div>

              {/* Verification badges */}
              <div className="space-y-1.5">
                <div className={`flex items-center gap-2 text-xs ${listing.seller_doc_verified ? 'text-primary' : 'text-muted-foreground/50'}`}>
                  <CheckCircle className="h-3.5 w-3.5" />
                  <span>Documento verificado</span>
                </div>
                <div className={`flex items-center gap-2 text-xs ${listing.seller_address_verified ? 'text-primary' : 'text-muted-foreground/50'}`}>
                  <CheckCircle className="h-3.5 w-3.5" />
                  <span>Residencia verificada</span>
                </div>
                {listing.seller_trust_seal && (
                  <div className="flex items-center gap-2 text-xs text-primary">
                    <Shield className="h-3.5 w-3.5" />
                    <span>Selo de Confianca</span>
                  </div>
                )}
              </div>
            </div>

            {/* Report */}
            {user && user.id !== listing.seller_id && (
              <button className="flex items-center gap-2 text-xs text-muted-foreground hover:text-destructive transition-colors w-full justify-center py-2">
                <Flag className="h-3.5 w-3.5" />
                Reportar anuncio
              </button>
            )}
          </div>
        </div>

        {/* Reviews */}
        {reviews.length > 0 && (
          <section className="mt-10">
            <h2 className="text-lg font-bold text-foreground mb-4">
              Avaliacoes do Vendedor ({reviews.length})
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {reviews.map((review, i) => (
                <div key={i} className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center gap-1 mb-3">
                    {Array.from({ length: 5 }).map((_, j) => (
                      <Star key={j} className={`h-4 w-4 ${j < review.rating ? 'fill-primary text-primary' : 'text-muted-foreground/20'}`} />
                    ))}
                  </div>
                  {review.comment && (
                    <p className="text-sm text-foreground leading-relaxed mb-3">&quot;{review.comment}&quot;</p>
                  )}
                  <p className="text-xs text-muted-foreground">— {review.reviewer_name}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  )
}

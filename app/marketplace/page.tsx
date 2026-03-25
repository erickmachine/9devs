import { Suspense } from 'react'
import Link from 'next/link'
import { Search, SlidersHorizontal, Shield, Star } from 'lucide-react'
import { Navbar } from '@/components/navbar'
import { Footer } from '@/components/footer'
import { getSession } from '@/lib/auth'
import { query } from '@/lib/db'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface SearchParams {
  category?: string
  type?: string
  q?: string
  min?: string
  max?: string
  page?: string
}

interface Listing {
  id: string
  title: string
  price: number
  images: string[] | null
  category_name: string
  category_slug: string
  seller_name: string
  seller_trust_seal: boolean
  seller_positive_ratings: number
  view_count: number
  original_email_included: boolean
  is_original_owner: boolean
  created_at: string
}

interface Category {
  id: number
  name: string
  slug: string
  type: string
}

async function getListings(params: SearchParams): Promise<{ listings: Listing[]; total: number }> {
  const page = parseInt(params.page || '1')
  const limit = 20
  const offset = (page - 1) * limit

  const conditions: string[] = ["l.status = 'active'"]
  const values: unknown[] = []
  let idx = 1

  if (params.q) {
    conditions.push(`(l.title ILIKE $${idx} OR l.description ILIKE $${idx})`)
    values.push(`%${params.q}%`)
    idx++
  }
  if (params.category) {
    conditions.push(`c.slug = $${idx}`)
    values.push(params.category)
    idx++
  }
  if (params.type) {
    conditions.push(`c.type = $${idx}`)
    values.push(params.type)
    idx++
  }
  if (params.min) {
    conditions.push(`l.price >= $${idx}`)
    values.push(parseFloat(params.min))
    idx++
  }
  if (params.max) {
    conditions.push(`l.price <= $${idx}`)
    values.push(parseFloat(params.max))
    idx++
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

  const [listings, countResult] = await Promise.all([
    query<Listing>(
      `SELECT l.id, l.title, l.price, l.images, l.view_count,
              l.original_email_included, l.is_original_owner, l.created_at,
              c.name as category_name, c.slug as category_slug,
              u.display_name as seller_name,
              u.trust_seal as seller_trust_seal,
              u.positive_ratings as seller_positive_ratings
       FROM listings l
       JOIN categories c ON c.id = l.category_id
       JOIN users u ON u.id = l.seller_id
       ${where}
       ORDER BY l.featured DESC, l.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    ),
    query<{ count: string }>(
      `SELECT COUNT(*) as count FROM listings l JOIN categories c ON c.id = l.category_id ${where}`,
      values
    ),
  ])

  return { listings, total: parseInt(countResult[0]?.count || '0') }
}

async function getCategories(): Promise<Category[]> {
  return query<Category>('SELECT id, name, slug, type FROM categories ORDER BY sort_order')
}

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const [user, { listings, total }, categories] = await Promise.all([
    getSession(),
    getListings(params).catch(() => ({ listings: [], total: 0 })),
    getCategories().catch(() => []),
  ])

  const currentPage = parseInt(params.page || '1')
  const totalPages = Math.ceil(total / 20)

  const gameCategories = categories.filter((c) => c.type === 'game')
  const giftCategories = categories.filter((c) => c.type === 'giftcard')
  const courseCategories = categories.filter((c) => c.type === 'course')

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="mx-auto max-w-7xl px-4 py-8">
        {/* Header + Search */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground mb-4">
            {params.q ? `Resultados para "${params.q}"` : params.category ? `${categories.find((c) => c.slug === params.category)?.name || 'Categoria'}` : 'Marketplace'}
          </h1>
          <form method="GET" className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                name="q"
                defaultValue={params.q}
                placeholder="Buscar anuncios..."
                className="pl-10"
              />
            </div>
            {params.category && <input type="hidden" name="category" value={params.category} />}
            {params.type && <input type="hidden" name="type" value={params.type} />}
            <Button type="submit" variant="secondary">Buscar</Button>
          </form>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row">
          {/* Sidebar */}
          <aside className="w-full shrink-0 lg:w-56">
            <div className="sticky top-24 space-y-6">
              <div>
                <h3 className="mb-3 text-sm font-semibold text-foreground">Jogos</h3>
                <ul className="space-y-1">
                  <li>
                    <Link
                      href="/marketplace"
                      className={`block rounded-md px-3 py-2 text-sm transition-colors ${!params.category && !params.type ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
                    >
                      Todos
                    </Link>
                  </li>
                  {gameCategories.map((cat) => (
                    <li key={cat.slug}>
                      <Link
                        href={`/marketplace?category=${cat.slug}`}
                        className={`block rounded-md px-3 py-2 text-sm transition-colors ${params.category === cat.slug ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-foreground">Gift Cards</h3>
                <ul className="space-y-1">
                  {giftCategories.map((cat) => (
                    <li key={cat.slug}>
                      <Link
                        href={`/marketplace?category=${cat.slug}`}
                        className={`block rounded-md px-3 py-2 text-sm transition-colors ${params.category === cat.slug ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-foreground">Cursos</h3>
                <ul className="space-y-1">
                  {courseCategories.map((cat) => (
                    <li key={cat.slug}>
                      <Link
                        href={`/marketplace?category=${cat.slug}`}
                        className={`block rounded-md px-3 py-2 text-sm transition-colors ${params.category === cat.slug ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Price filter */}
              <form method="GET">
                <h3 className="mb-3 text-sm font-semibold text-foreground">Preco</h3>
                <div className="flex items-center gap-2">
                  <Input name="min" defaultValue={params.min} placeholder="Min" type="number" className="h-8 text-sm" />
                  <span className="text-muted-foreground text-sm">—</span>
                  <Input name="max" defaultValue={params.max} placeholder="Max" type="number" className="h-8 text-sm" />
                </div>
                {params.category && <input type="hidden" name="category" value={params.category} />}
                {params.q && <input type="hidden" name="q" value={params.q} />}
                <Button type="submit" size="sm" variant="secondary" className="mt-2 w-full">
                  Filtrar
                </Button>
              </form>
            </div>
          </aside>

          {/* Listings Grid */}
          <div className="flex-1">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {total} {total === 1 ? 'anuncio' : 'anuncios'} encontrado{total !== 1 ? 's' : ''}
              </p>
            </div>

            {listings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-16 text-center">
                <Search className="mx-auto mb-4 h-10 w-10 text-muted-foreground/30" />
                <h3 className="font-semibold text-foreground mb-1">Nenhum anuncio encontrado</h3>
                <p className="text-sm text-muted-foreground">Tente outros filtros ou seja o primeiro a anunciar!</p>
                <Link href="/listings/new" className="mt-4 inline-block">
                  <Button size="sm">Criar Anuncio</Button>
                </Link>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {listings.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                {currentPage > 1 && (
                  <Link href={`/marketplace?page=${currentPage - 1}${params.category ? `&category=${params.category}` : ''}${params.q ? `&q=${params.q}` : ''}`}>
                    <Button variant="outline" size="sm">Anterior</Button>
                  </Link>
                )}
                <span className="text-sm text-muted-foreground">Pagina {currentPage} de {totalPages}</span>
                {currentPage < totalPages && (
                  <Link href={`/marketplace?page=${currentPage + 1}${params.category ? `&category=${params.category}` : ''}${params.q ? `&q=${params.q}` : ''}`}>
                    <Button variant="outline" size="sm">Proxima</Button>
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

function ListingCard({ listing }: { listing: Listing }) {
  return (
    <Link href={`/listings/${listing.id}`} className="group">
      <div className="rounded-xl border border-border bg-card overflow-hidden transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5">
        <div className="aspect-video bg-secondary relative flex items-center justify-center overflow-hidden">
          {listing.images?.[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={listing.images[0]} alt={listing.title} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
          ) : (
            <div className="text-4xl opacity-20">🎮</div>
          )}
          <Badge className="absolute top-2 left-2 text-xs bg-background/80 text-foreground border-border">
            {listing.category_name}
          </Badge>
        </div>
        <div className="p-4">
          <h3 className="font-medium text-foreground line-clamp-2 text-sm leading-relaxed mb-3">
            {listing.title}
          </h3>
          <div className="flex flex-wrap gap-1 mb-3">
            {listing.original_email_included && (
              <Badge variant="secondary" className="text-xs">Email incluso</Badge>
            )}
            {listing.is_original_owner && (
              <Badge variant="secondary" className="text-xs">Dono original</Badge>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xl font-bold font-mono text-primary">
              R$ {Number(listing.price).toFixed(2)}
            </span>
            <div className="flex items-center gap-1">
              {listing.seller_trust_seal && (
                <Shield className="h-3.5 w-3.5 text-primary" />
              )}
              {listing.seller_positive_ratings > 0 && (
                <div className="flex items-center gap-0.5">
                  <Star className="h-3 w-3 fill-primary text-primary" />
                  <span className="text-xs text-muted-foreground">{listing.seller_positive_ratings}</span>
                </div>
              )}
              <span className="text-xs text-muted-foreground">{listing.seller_name}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}

// app/api/payments/checkout/route.ts
// Cria um checkout InfinitePay para compra de listing

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { queryOne } from '@/lib/db'
import { createInfinitePayCheckout, toCents } from '@/lib/infinitepay'

export async function POST(req: NextRequest) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Nao autenticado' }, { status: 401 })

  const { listing_id } = await req.json()

  if (!listing_id) {
    return NextResponse.json({ error: 'listing_id obrigatorio' }, { status: 400 })
  }

  // Busca o anuncio
  const listing = await queryOne<{
    id: string
    title: string
    price: number
    status: string
    seller_id: string
  }>(
    `SELECT id, title, price, status, seller_id FROM listings WHERE id = $1`,
    [listing_id]
  )

  if (!listing) return NextResponse.json({ error: 'Anuncio nao encontrado' }, { status: 404 })
  if (listing.status !== 'active') return NextResponse.json({ error: 'Anuncio indisponivel' }, { status: 400 })
  if (listing.seller_id === user.id) return NextResponse.json({ error: 'Voce nao pode comprar seu proprio anuncio' }, { status: 400 })

  const handle = process.env.INFINITEPAY_HANDLE
  const apiKey = process.env.INFINITEPAY_API_KEY

  if (!handle || !apiKey) {
    return NextResponse.json({ error: 'Pagamentos nao configurados no servidor. Adicione INFINITEPAY_HANDLE e INFINITEPAY_API_KEY.' }, { status: 500 })
  }

  const externalRef = `${listing_id}:${user.id}`
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || `https://${process.env.VERCEL_URL}` || 'http://localhost:3000'

  try {
    const checkout = await createInfinitePayCheckout({
      items: [
        {
          quantity: 1,
          price: toCents(Number(listing.price)),
          description: listing.title.slice(0, 100),
        },
      ],
      external_reference: externalRef,
      redirect_url: `${baseUrl}/payment/success?ref=${externalRef}`,
    })

    return NextResponse.json({ checkout_url: checkout.checkout_url })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido'
    console.error('[InfinitePay] Checkout error:', message)
    return NextResponse.json({ error: 'Erro ao criar pagamento: ' + message }, { status: 500 })
  }
}

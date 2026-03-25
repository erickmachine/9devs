// app/api/payments/webhook/route.ts
// Recebe notificacoes de pagamento da InfinitePay

import { NextRequest, NextResponse } from 'next/server'
import { verifyWebhookSignature } from '@/lib/infinitepay'
import { query, queryOne } from '@/lib/db'

const PLATFORM_FEE_RATE = 0.05
const RETENTION_DAYS = 3

export async function POST(req: NextRequest) {
  const rawBody = await req.text()
  const signature = req.headers.get('x-infinitepay-signature')

  // Valida assinatura do webhook
  if (!verifyWebhookSignature(rawBody, signature)) {
    console.error('[Webhook] Assinatura invalida')
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let event: {
    event: string
    payment_id: string
    external_reference?: string
    amount: number
    status: string
    paid_at?: string
  }

  try {
    event = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  console.log('[Webhook] Evento recebido:', event.event, event.payment_id)

  // Processa apenas pagamentos aprovados
  if (event.event === 'payment.approved') {
    await handlePaymentApproved(event)
  } else if (event.event === 'payment.refunded' || event.event === 'payment.chargeback') {
    await handlePaymentRefunded(event)
  }

  return NextResponse.json({ received: true })
}

async function handlePaymentApproved(event: {
  payment_id: string
  external_reference?: string
  amount: number
}) {
  if (!event.external_reference) {
    console.error('[Webhook] external_reference ausente')
    return
  }

  // external_reference = "listing_id:buyer_id"
  const [listing_id, buyer_id] = event.external_reference.split(':')
  if (!listing_id || !buyer_id) {
    console.error('[Webhook] external_reference invalida:', event.external_reference)
    return
  }

  // Evita processar pagamento duplicado
  const existing = await queryOne<{ id: string }>(
    `SELECT id FROM transactions WHERE payment_reference = $1`,
    [event.payment_id]
  )
  if (existing) {
    console.log('[Webhook] Pagamento ja processado:', event.payment_id)
    return
  }

  // Busca o anuncio
  const listing = await queryOne<{
    id: string
    seller_id: string
    price: number
    title: string
    status: string
  }>(
    `SELECT id, seller_id, price, title, status FROM listings WHERE id = $1`,
    [listing_id]
  )

  if (!listing || listing.status !== 'active') {
    console.error('[Webhook] Anuncio nao encontrado ou indisponivel:', listing_id)
    return
  }

  const amount = Number(listing.price)
  const platformFee = parseFloat((amount * PLATFORM_FEE_RATE).toFixed(2))
  const sellerReceives = parseFloat((amount - platformFee).toFixed(2))
  const fundsHeldUntil = new Date(Date.now() + RETENTION_DAYS * 24 * 60 * 60 * 1000)

  // Cria transacao
  const transaction = await queryOne<{ id: string }>(
    `INSERT INTO transactions
       (listing_id, buyer_id, seller_id, amount, platform_fee, seller_receives,
        status, payment_provider, payment_reference, funds_held_until)
     VALUES ($1, $2, $3, $4, $5, $6, 'held', 'infinitepay', $7, $8)
     RETURNING id`,
    [
      listing_id, buyer_id, listing.seller_id,
      amount, platformFee, sellerReceives,
      event.payment_id, fundsHeldUntil,
    ]
  )

  if (!transaction) {
    console.error('[Webhook] Falha ao criar transacao')
    return
  }

  // Marca anuncio como vendido
  await query(`UPDATE listings SET status = 'sold' WHERE id = $1`, [listing_id])

  // Atualiza estatisticas do comprador
  await query(
    `UPDATE users SET total_purchases = total_purchases + 1 WHERE id = $1`,
    [buyer_id]
  )

  // Movimento de retencao na carteira do vendedor
  const seller = await queryOne<{ balance: number }>(
    `SELECT balance FROM users WHERE id = $1`,
    [listing.seller_id]
  )
  await query(
    `INSERT INTO wallet_movements (user_id, transaction_id, type, amount, balance_after, description)
     VALUES ($1, $2, 'hold', $3, $4, $5)`,
    [
      listing.seller_id,
      transaction.id,
      sellerReceives,
      Number(seller?.balance || 0),
      `Retencao por venda: ${listing.title}`,
    ]
  )

  // Abre conversa no chat
  const conversation = await queryOne<{ id: string }>(
    `INSERT INTO conversations (type, listing_id, transaction_id, buyer_id, seller_id)
     VALUES ('trade', $1, $2, $3, $4)
     RETURNING id`,
    [listing_id, transaction.id, buyer_id, listing.seller_id]
  )

  if (conversation) {
    // Mensagem de sistema no chat
    await query(
      `INSERT INTO messages (conversation_id, sender_id, content, type)
       VALUES ($1, $2, $3, 'system')`,
      [
        conversation.id,
        buyer_id,
        `Pagamento confirmado! O comprador pagou R$ ${amount.toFixed(2)} via InfinitePay. Vendedor: entregue os dados da conta pelo chat. O valor de R$ ${sellerReceives.toFixed(2)} sera liberado em ${RETENTION_DAYS} dias.`,
      ]
    )

    // Notifica vendedor
    await query(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES ($1, 'sale', 'Nova venda confirmada!', $2, $3)`,
      [
        listing.seller_id,
        `Sua conta "${listing.title}" foi vendida por R$ ${amount.toFixed(2)}. Pagamento confirmado via InfinitePay.`,
        `/chat?conv=${conversation.id}`,
      ]
    )

    // Notifica comprador
    await query(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES ($1, 'purchase', 'Compra confirmada!', $2, $3)`,
      [
        buyer_id,
        `Sua compra de "${listing.title}" foi confirmada. Entre no chat para receber os dados da conta.`,
        `/chat?conv=${conversation.id}`,
      ]
    )
  }

  console.log('[Webhook] Transacao criada com sucesso:', transaction.id)
}

async function handlePaymentRefunded(event: {
  payment_id: string
  external_reference?: string
}) {
  // Atualiza status da transacao para refunded
  await query(
    `UPDATE transactions SET status = 'refunded', updated_at = NOW()
     WHERE payment_reference = $1`,
    [event.payment_id]
  )
  console.log('[Webhook] Pagamento reembolsado:', event.payment_id)
}

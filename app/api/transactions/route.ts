import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { query, queryOne } from '@/lib/db'

const PLATFORM_FEE_RATE = 0.05 // 5%
const RETENTION_DAYS = 3

// POST /api/transactions — create a new purchase
export async function POST(req: NextRequest) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { listing_id, payment_provider, payment_reference } = await req.json()

  // Load listing
  const listing = await queryOne<{
    id: string
    seller_id: string
    price: number
    status: string
    title: string
  }>(
    `SELECT id, seller_id, price, status, title FROM listings WHERE id = $1`,
    [listing_id]
  )

  if (!listing) return NextResponse.json({ error: 'Listing not found' }, { status: 404 })
  if (listing.status !== 'active') return NextResponse.json({ error: 'Listing unavailable' }, { status: 400 })
  if (listing.seller_id === user.id) return NextResponse.json({ error: 'Cannot buy your own listing' }, { status: 400 })

  const amount = Number(listing.price)
  const platformFee = parseFloat((amount * PLATFORM_FEE_RATE).toFixed(2))
  const sellerReceives = parseFloat((amount - platformFee).toFixed(2))
  const fundsHeldUntil = new Date(Date.now() + RETENTION_DAYS * 24 * 60 * 60 * 1000)

  // Create transaction
  const transaction = await queryOne<{ id: string }>(
    `INSERT INTO transactions
       (listing_id, buyer_id, seller_id, amount, platform_fee, seller_receives,
        status, payment_provider, payment_reference, funds_held_until)
     VALUES ($1, $2, $3, $4, $5, $6, 'held', $7, $8, $9)
     RETURNING id`,
    [
      listing_id, user.id, listing.seller_id,
      amount, platformFee, sellerReceives,
      payment_provider || 'infinitepay', payment_reference || null,
      fundsHeldUntil,
    ]
  )

  if (!transaction) return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 })

  // Mark listing as sold
  await query(`UPDATE listings SET status = 'sold' WHERE id = $1`, [listing_id])

  // Update buyer stats
  await query(
    `UPDATE users SET total_purchases = total_purchases + 1 WHERE id = $1`,
    [user.id]
  )

  // Record seller's wallet hold movement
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

  // Open chat conversation between buyer and seller
  const conversation = await queryOne<{ id: string }>(
    `INSERT INTO conversations (type, listing_id, transaction_id, buyer_id, seller_id)
     VALUES ('trade', $1, $2, $3, $4)
     RETURNING id`,
    [listing_id, transaction.id, user.id, listing.seller_id]
  )

  // System message in chat
  await query(
    `INSERT INTO messages (conversation_id, sender_id, content, type)
     VALUES ($1, $2, $3, 'system')`,
    [
      conversation!.id,
      user.id,
      `Transacao iniciada! O comprador pagou R$ ${amount.toFixed(2)}. O vendedor deve entregar os dados da conta pelo chat. O valor sera liberado apos 3 dias.`,
    ]
  )

  // Notify seller
  await query(
    `INSERT INTO notifications (user_id, type, title, message, link)
     VALUES ($1, 'sale', 'Nova venda!', $2, $3)`,
    [
      listing.seller_id,
      `Sua conta "${listing.title}" foi vendida por R$ ${amount.toFixed(2)}.`,
      `/chat?conv=${conversation!.id}`,
    ]
  )

  return NextResponse.json({ transaction: transaction.id, conversation: conversation!.id })
}

// GET /api/transactions — list user's transactions
export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rows = await query<{
    id: string
    amount: number
    platform_fee: number
    seller_receives: number
    status: string
    payment_provider: string | null
    funds_held_until: string | null
    created_at: string
    listing_title: string
    other_name: string
    is_buyer: boolean
    conversation_id: string | null
  }>(
    `SELECT t.id, t.amount, t.platform_fee, t.seller_receives, t.status,
            t.payment_provider, t.funds_held_until, t.created_at,
            l.title as listing_title,
            CASE WHEN t.buyer_id = $1 THEN u_seller.display_name ELSE u_buyer.display_name END as other_name,
            (t.buyer_id = $1) as is_buyer,
            c.id as conversation_id
     FROM transactions t
     JOIN listings l ON l.id = t.listing_id
     JOIN users u_buyer ON u_buyer.id = t.buyer_id
     JOIN users u_seller ON u_seller.id = t.seller_id
     LEFT JOIN conversations c ON c.transaction_id = t.id
     WHERE t.buyer_id = $1 OR t.seller_id = $1
     ORDER BY t.created_at DESC`,
    [user.id]
  )

  return NextResponse.json({ transactions: rows })
}

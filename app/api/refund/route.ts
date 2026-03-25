import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { query, queryOne } from '@/lib/db'

// POST /api/refund — request a refund
export async function POST(req: NextRequest) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { transaction_id, reason } = await req.json()
  if (!reason?.trim()) return NextResponse.json({ error: 'Reason required' }, { status: 400 })

  const tx = await queryOne<{
    id: string
    buyer_id: string
    seller_id: string
    amount: number
    status: string
    funds_held_until: string
    listing_title: string
  }>(
    `SELECT t.id, t.buyer_id, t.seller_id, t.amount, t.status, t.funds_held_until,
            l.title as listing_title
     FROM transactions t
     JOIN listings l ON l.id = t.listing_id
     WHERE t.id = $1`,
    [transaction_id]
  )

  if (!tx) return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
  if (tx.buyer_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  if (tx.status !== 'held') return NextResponse.json({ error: 'Cannot refund this transaction' }, { status: 400 })

  // Check within 3-day window
  const heldUntil = new Date(tx.funds_held_until)
  if (new Date() > heldUntil) {
    return NextResponse.json({ error: 'Refund window expired' }, { status: 400 })
  }

  // Check no existing pending request
  const existing = await queryOne<{ id: string }>(
    `SELECT id FROM refund_requests WHERE transaction_id = $1 AND status = 'pending'`,
    [transaction_id]
  )
  if (existing) return NextResponse.json({ error: 'Refund already requested' }, { status: 400 })

  await query(
    `INSERT INTO refund_requests (transaction_id, requester_id, reason)
     VALUES ($1, $2, $3)`,
    [transaction_id, user.id, reason.trim()]
  )

  // Update transaction status
  await query(`UPDATE transactions SET status = 'disputed' WHERE id = $1`, [transaction_id])

  // Notify admins
  const admins = await query<{ id: string }>(
    `SELECT id FROM users WHERE role IN ('admin', 'moderator')`
  )
  for (const admin of admins) {
    await query(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES ($1, 'refund_request', 'Solicitacao de reembolso', $2, $3)`,
      [admin.id, `${user.display_name} solicitou reembolso para "${tx.listing_title}".`, `/admin/refunds`]
    )
  }

  return NextResponse.json({ success: true })
}

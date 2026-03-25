import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { query, queryOne } from '@/lib/db'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSession()
  if (!user || (user.role !== 'admin' && user.role !== 'moderator')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const { action, admin_note } = await req.json()

  if (!['approve', 'deny'].includes(action)) {
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  }

  const refund = await queryOne<{
    id: string
    transaction_id: string
    requester_id: string
    status: string
  }>(
    `SELECT id, transaction_id, requester_id, status FROM refund_requests WHERE id = $1`,
    [id]
  )

  if (!refund) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (refund.status !== 'pending') return NextResponse.json({ error: 'Already processed' }, { status: 400 })

  // Update refund request
  await query(
    `UPDATE refund_requests SET status = $1, admin_note = $2, resolved_at = NOW() WHERE id = $3`,
    [action === 'approve' ? 'approved' : 'denied', admin_note || null, id]
  )

  if (action === 'approve') {
    // Get transaction details
    const tx = await queryOne<{
      id: string
      buyer_id: string
      seller_id: string
      amount: number
      listing_id: string
    }>(
      `SELECT id, buyer_id, seller_id, amount, listing_id FROM transactions WHERE id = $1`,
      [refund.transaction_id]
    )

    if (tx) {
      // Refund buyer (add balance)
      const buyer = await queryOne<{ balance: number }>(
        `SELECT balance FROM users WHERE id = $1`, [tx.buyer_id]
      )
      const newBuyerBalance = Number(buyer?.balance || 0) + Number(tx.amount)
      await query(`UPDATE users SET balance = $1 WHERE id = $2`, [newBuyerBalance, tx.buyer_id])
      await query(
        `INSERT INTO wallet_movements (user_id, transaction_id, type, amount, balance_after, description)
         VALUES ($1, $2, 'refund', $3, $4, 'Reembolso aprovado')`,
        [tx.buyer_id, tx.id, tx.amount, newBuyerBalance]
      )

      // Update transaction
      await query(`UPDATE transactions SET status = 'refunded' WHERE id = $1`, [tx.id])

      // Reactivate listing
      await query(`UPDATE listings SET status = 'active' WHERE id = $1`, [tx.listing_id])

      // Notify buyer
      await query(
        `INSERT INTO notifications (user_id, type, title, message)
         VALUES ($1, 'refund_approved', 'Reembolso aprovado!', 'Seu reembolso foi aprovado e o valor foi creditado na sua carteira.')`,
        [tx.buyer_id]
      )
    }
  } else {
    // Update transaction back to held
    await query(`UPDATE transactions SET status = 'held' WHERE id = $1`, [refund.transaction_id])

    // Notify buyer
    await query(
      `INSERT INTO notifications (user_id, type, title, message)
       VALUES ($1, 'refund_denied', 'Reembolso negado', $2)`,
      [
        refund.requester_id,
        `Sua solicitacao de reembolso foi analisada e negada.${admin_note ? ` Motivo: ${admin_note}` : ''}`,
      ]
    )
  }

  return NextResponse.json({ success: true })
}

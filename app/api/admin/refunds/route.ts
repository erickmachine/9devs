import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { query } from '@/lib/db'

export async function GET(req: NextRequest) {
  const user = await getSession()
  if (!user || (user.role !== 'admin' && user.role !== 'moderator')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const limit = 20
  const offset = (page - 1) * limit

  const [refunds, countResult] = await Promise.all([
    query<{
      id: string
      transaction_id: string
      reason: string
      requester_name: string
      requester_email: string
      listing_title: string
      amount: number
      seller_name: string
      status: string
      admin_note: string | null
      created_at: string
    }>(
      `SELECT rr.id, rr.transaction_id, rr.reason,
              u_req.display_name as requester_name,
              u_req.email as requester_email,
              l.title as listing_title,
              t.amount,
              u_sel.display_name as seller_name,
              rr.status,
              rr.admin_note,
              rr.created_at
       FROM refund_requests rr
       JOIN users u_req ON u_req.id = rr.requester_id
       JOIN transactions t ON t.id = rr.transaction_id
       JOIN listings l ON l.id = t.listing_id
       JOIN users u_sel ON u_sel.id = t.seller_id
       ORDER BY rr.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    ),
    query<{ count: string }>(`SELECT COUNT(*) as count FROM refund_requests`),
  ])

  return NextResponse.json({ refunds, total: parseInt(countResult[0]?.count || '0') })
}

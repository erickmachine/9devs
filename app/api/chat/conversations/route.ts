import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { query } from '@/lib/db'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rows = await query<{
    id: string
    type: string
    status: string
    listing_title: string | null
    other_id: string | null
    other_name: string | null
    other_username: string | null
    other_avatar: string | null
    last_message: string | null
    last_message_at: string | null
    unread_count: number
  }>(
    `SELECT
       c.id,
       c.type,
       c.status,
       l.title as listing_title,
       CASE
         WHEN c.type = 'support' THEN NULL
         WHEN c.buyer_id = $1 THEN u_seller.id
         ELSE u_buyer.id
       END as other_id,
       CASE
         WHEN c.type = 'support' THEN 'Suporte 9Devs'
         WHEN c.buyer_id = $1 THEN u_seller.display_name
         ELSE u_buyer.display_name
       END as other_name,
       CASE
         WHEN c.type = 'support' THEN 'suporte'
         WHEN c.buyer_id = $1 THEN u_seller.username
         ELSE u_buyer.username
       END as other_username,
       CASE
         WHEN c.buyer_id = $1 THEN u_seller.avatar_url
         ELSE u_buyer.avatar_url
       END as other_avatar,
       (SELECT content FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) as last_message,
       (SELECT created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) as last_message_at,
       (SELECT COUNT(*)::int FROM messages m WHERE m.conversation_id = c.id AND m.sender_id != $1 AND m.is_read = false) as unread_count
     FROM conversations c
     LEFT JOIN listings l ON l.id = c.listing_id
     LEFT JOIN users u_buyer ON u_buyer.id = c.buyer_id
     LEFT JOIN users u_seller ON u_seller.id = c.seller_id
     WHERE c.buyer_id = $1 OR c.seller_id = $1 OR c.support_user_id = $1
     ORDER BY last_message_at DESC NULLS LAST`,
    [user.id]
  )

  return NextResponse.json({ conversations: rows })
}

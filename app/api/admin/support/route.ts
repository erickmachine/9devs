import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { query } from '@/lib/db'

export async function GET() {
  const user = await getSession()
  if (!user || (user.role !== 'admin' && user.role !== 'moderator')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const conversations = await query<{
    id: string
    status: string
    user_name: string
    user_email: string
    last_message: string | null
    last_message_at: string | null
    unread_count: number
    created_at: string
  }>(
    `SELECT
       c.id,
       c.status,
       u.display_name as user_name,
       u.email as user_email,
       (SELECT content FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) as last_message,
       (SELECT created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) as last_message_at,
       (SELECT COUNT(*)::int FROM messages m WHERE m.conversation_id = c.id AND m.sender_id = c.support_user_id AND m.is_read = false) as unread_count,
       c.created_at
     FROM conversations c
     JOIN users u ON u.id = c.support_user_id
     WHERE c.type = 'support'
     ORDER BY last_message_at DESC NULLS LAST`,
    []
  )

  return NextResponse.json({ conversations })
}

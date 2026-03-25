import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { query, queryOne } from '@/lib/db'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  // Verify access
  const conv = await queryOne<{ id: string; buyer_id: string; seller_id: string; support_user_id: string }>(
    `SELECT id, buyer_id, seller_id, support_user_id FROM conversations WHERE id = $1`,
    [id]
  )
  if (!conv) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const hasAccess =
    conv.buyer_id === user.id ||
    conv.seller_id === user.id ||
    conv.support_user_id === user.id ||
    user.role === 'admin' ||
    user.role === 'moderator'
  if (!hasAccess) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  // Mark as read
  await query(
    `UPDATE messages SET is_read = true
     WHERE conversation_id = $1 AND sender_id != $2 AND is_read = false`,
    [id, user.id]
  )

  const messages = await query<{
    id: string
    sender_id: string
    content: string
    type: string
    is_read: boolean
    created_at: string
    sender_name: string
    sender_avatar: string | null
  }>(
    `SELECT m.id, m.sender_id, m.content, m.type, m.is_read, m.created_at,
            u.display_name as sender_name, u.avatar_url as sender_avatar
     FROM messages m
     JOIN users u ON u.id = m.sender_id
     WHERE m.conversation_id = $1
     ORDER BY m.created_at ASC`,
    [id]
  )

  return NextResponse.json({ messages })
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const { content } = await req.json()

  if (!content?.trim()) return NextResponse.json({ error: 'Empty message' }, { status: 400 })
  if (content.length > 2000) return NextResponse.json({ error: 'Message too long' }, { status: 400 })

  // Verify access
  const conv = await queryOne<{ id: string; buyer_id: string; seller_id: string; support_user_id: string; status: string }>(
    `SELECT id, buyer_id, seller_id, support_user_id, status FROM conversations WHERE id = $1`,
    [id]
  )
  if (!conv) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (conv.status === 'closed') return NextResponse.json({ error: 'Conversation is closed' }, { status: 400 })

  const hasAccess =
    conv.buyer_id === user.id ||
    conv.seller_id === user.id ||
    conv.support_user_id === user.id ||
    user.role === 'admin' ||
    user.role === 'moderator'
  if (!hasAccess) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  // Block external contacts
  const blockedPattern = /(whatsapp|telegram|instagram|discord|@gmail\.com|@hotmail\.com|@yahoo\.com|\+55\s*\d{2}\s*\d{8,9})/i
  const flagged = blockedPattern.test(content)

  const message = await queryOne<{ id: string }>(
    `INSERT INTO messages (conversation_id, sender_id, content, flagged)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [id, user.id, content.trim(), flagged]
  )

  // Update conversation timestamp
  await query(`UPDATE conversations SET updated_at = NOW() WHERE id = $1`, [id])

  // Notify the other participant
  const otherId = conv.buyer_id === user.id ? conv.seller_id : conv.buyer_id
  if (otherId) {
    await query(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES ($1, 'new_message', 'Nova mensagem', $2, $3)`,
      [otherId, `${user.display_name} enviou uma mensagem.`, `/chat?conv=${id}`]
    )
  }

  return NextResponse.json({ message, flagged })
}

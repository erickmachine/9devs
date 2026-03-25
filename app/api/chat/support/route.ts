import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { query, queryOne } from '@/lib/db'

// POST /api/chat/support — open or reuse support conversation
export async function POST() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Check if open support conversation already exists
  const existing = await queryOne<{ id: string }>(
    `SELECT id FROM conversations
     WHERE support_user_id = $1 AND type = 'support' AND status = 'open'
     ORDER BY created_at DESC LIMIT 1`,
    [user.id]
  )

  if (existing) return NextResponse.json({ conversation: existing })

  // Create new support conversation
  const conversation = await queryOne<{ id: string }>(
    `INSERT INTO conversations (type, support_user_id) VALUES ('support', $1) RETURNING id`,
    [user.id]
  )

  // Add system message
  await query(
    `INSERT INTO messages (conversation_id, sender_id, content, type)
     VALUES ($1, $2, 'Bem-vindo ao suporte 9Devs! Como podemos ajudar?', 'system')`,
    [conversation!.id, user.id]
  )

  // Notify admins/moderators
  const admins = await query<{ id: string }>(
    `SELECT id FROM users WHERE role IN ('admin', 'moderator')`
  )
  for (const admin of admins) {
    await query(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES ($1, 'support_opened', 'Novo chamado de suporte', $2, $3)`,
      [admin.id, `${user.display_name} abriu um chamado de suporte.`, `/admin/support?conv=${conversation!.id}`]
    )
  }

  return NextResponse.json({ conversation })
}

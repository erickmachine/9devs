import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { query } from '@/lib/db'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const notifications = await query<{
    id: string
    type: string
    title: string
    message: string | null
    is_read: boolean
    link: string | null
    created_at: string
  }>(
    `SELECT id, type, title, message, is_read, link, created_at
     FROM notifications
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 30`,
    [user.id]
  )

  return NextResponse.json({ notifications })
}

export async function PATCH(req: NextRequest) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // body may be empty (mark all) or contain { id }
  let id: string | undefined
  try {
    const body = await req.json()
    id = body?.id
  } catch {
    // no body — treat as mark all
  }

  if (!id || id === 'all') {
    await query(`UPDATE notifications SET is_read = true WHERE user_id = $1`, [user.id])
  } else {
    await query(
      `UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2`,
      [id, user.id]
    )
  }

  return NextResponse.json({ success: true })
}

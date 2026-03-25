import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { query } from '@/lib/db'

export async function PATCH(req: NextRequest) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { display_name, bio, avatar_url } = body

  if (!display_name || display_name.trim().length < 2) {
    return NextResponse.json({ error: 'Nome de exibicao invalido.' }, { status: 400 })
  }

  await query(
    `UPDATE users SET
       display_name = $1,
       bio = $2,
       avatar_url = $3,
       updated_at = NOW()
     WHERE id = $4`,
    [display_name.trim(), bio?.trim() || null, avatar_url?.trim() || null, user.id]
  )

  return NextResponse.json({ success: true })
}

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { query } from '@/lib/db'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSession()
  if (!user || (user.role !== 'admin' && user.role !== 'moderator')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()
  const updates: string[] = []
  const values: unknown[] = []
  let idx = 1

  const allowed = ['role', 'trust_seal', 'doc_verified', 'address_verified', 'is_verified']
  for (const key of allowed) {
    if (key in body) {
      updates.push(`${key} = $${idx}`)
      values.push(body[key])
      idx++
    }
  }

  if (updates.length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })
  }

  values.push(id)
  await query(
    `UPDATE users SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${idx}`,
    values
  )

  // If trust_seal was granted, add notification
  if ('trust_seal' in body && body.trust_seal === true) {
    await query(
      `INSERT INTO notifications (user_id, type, title, message)
       VALUES ($1, 'trust_seal', 'Selo Confiavel concedido!', 'Parabens! Voce recebeu o Selo de Vendedor Confiavel na 9Devs.')`,
      [id]
    )
  }

  return NextResponse.json({ success: true })
}

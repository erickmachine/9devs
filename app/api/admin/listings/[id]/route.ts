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

  const allowed = ['status', 'featured']
  const sets: string[] = []
  const values: unknown[] = []
  let idx = 1

  for (const key of allowed) {
    if (key in body) {
      sets.push(`${key} = $${idx}`)
      values.push(body[key])
      idx++
    }
  }

  if (sets.length === 0) {
    return NextResponse.json({ error: 'No valid fields' }, { status: 400 })
  }

  values.push(id)
  await query(
    `UPDATE listings SET ${sets.join(', ')}, updated_at = NOW() WHERE id = $${idx}`,
    values
  )

  return NextResponse.json({ success: true })
}

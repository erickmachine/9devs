import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { query } from '@/lib/db'

export async function GET(req: NextRequest) {
  const user = await getSession()
  if (!user || (user.role !== 'admin' && user.role !== 'moderator')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const page = parseInt(searchParams.get('page') || '1')
  const limit = 20
  const offset = (page - 1) * limit

  const conditions: string[] = []
  const values: unknown[] = []
  let idx = 1

  if (search) {
    conditions.push(`(l.title ILIKE $${idx} OR u.display_name ILIKE $${idx})`)
    values.push(`%${search}%`)
    idx++
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

  const [listings, countResult] = await Promise.all([
    query<{
      id: string; title: string; price: number; status: string; featured: boolean
      view_count: number; seller_name: string; category_name: string; created_at: string
    }>(
      `SELECT l.id, l.title, l.price, l.status, l.featured, l.view_count, l.created_at,
              u.display_name as seller_name,
              c.name as category_name
       FROM listings l
       JOIN users u ON u.id = l.seller_id
       LEFT JOIN categories c ON c.id = l.category_id
       ${where}
       ORDER BY l.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    ),
    query<{ count: string }>(
      `SELECT COUNT(*) as count FROM listings l
       JOIN users u ON u.id = l.seller_id
       ${where}`,
      values
    ),
  ])

  return NextResponse.json({ listings, total: parseInt(countResult[0]?.count || '0') })
}

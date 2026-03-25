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

  const [users, countResult] = await Promise.all([
    query<{
      id: string
      username: string
      display_name: string
      email: string
      role: string
      is_verified: boolean
      doc_verified: boolean
      trust_seal: boolean
      total_sales: number
      total_purchases: number
      balance: number
      created_at: string
    }>(
      `SELECT id, username, display_name, email, role, is_verified,
              doc_verified, trust_seal, total_sales, total_purchases, balance, created_at
       FROM users
       WHERE ($1 = '' OR username ILIKE $1 OR display_name ILIKE $1 OR email ILIKE $1)
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [`%${search}%`, limit, offset]
    ),
    query<{ count: string }>(
      `SELECT COUNT(*) as count FROM users
       WHERE ($1 = '' OR username ILIKE $1 OR display_name ILIKE $1 OR email ILIKE $1)`,
      [`%${search}%`]
    ),
  ])

  return NextResponse.json({ users, total: parseInt(countResult[0]?.count || '0') })
}

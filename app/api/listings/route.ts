import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { query, queryOne } from '@/lib/db'
import { z } from 'zod'

const schema = z.object({
  title: z.string().min(10).max(200),
  description: z.string().min(20),
  price: z.string(),
  category_id: z.string(),
  original_email_included: z.boolean().default(false),
  is_original_owner: z.boolean().default(false),
  images: z.array(z.string()).max(5).default([]),
})

export async function POST(req: NextRequest) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Nao autorizado' }, { status: 401 })

  try {
    const body = await req.json()
    const data = schema.parse(body)

    const listing = await queryOne(
      `INSERT INTO listings (seller_id, category_id, title, description, price, original_email_included, is_original_owner, images)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        user.id,
        parseInt(data.category_id),
        data.title,
        data.description,
        parseFloat(data.price),
        data.original_email_included,
        data.is_original_owner,
        data.images,
      ]
    )
    return NextResponse.json({ listing })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'Dados invalidos' }, { status: 400 })
    }
    console.error('[Listings POST]', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const category = searchParams.get('category')
  const q = searchParams.get('q')

  const conditions = ["l.status = 'active'"]
  const values: unknown[] = []
  let idx = 1

  if (category) {
    conditions.push(`c.slug = $${idx++}`)
    values.push(category)
  }
  if (q) {
    conditions.push(`l.title ILIKE $${idx++}`)
    values.push(`%${q}%`)
  }

  const where = `WHERE ${conditions.join(' AND ')}`

  const listings = await query(
    `SELECT l.id, l.title, l.price, l.images, l.view_count,
            c.name as category_name, c.slug as category_slug,
            u.display_name as seller_name, u.trust_seal as seller_trust_seal
     FROM listings l
     JOIN categories c ON c.id = l.category_id
     JOIN users u ON u.id = l.seller_id
     ${where}
     ORDER BY l.featured DESC, l.created_at DESC
     LIMIT 50`,
    values
  )

  return NextResponse.json({ listings })
}

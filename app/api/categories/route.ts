import { NextResponse } from 'next/server'
import { query } from '@/lib/db'

export async function GET() {
  const categories = await query('SELECT id, name, slug, type FROM categories ORDER BY sort_order')
  return NextResponse.json({ categories })
}

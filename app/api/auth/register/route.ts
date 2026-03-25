import { NextRequest, NextResponse } from 'next/server'
import { createUser, createSession } from '@/lib/auth'
import { queryOne } from '@/lib/db'
import { z } from 'zod'

const schema = z.object({
  display_name: z.string().min(2).max(100),
  username: z.string().min(3).max(50).regex(/^[a-zA-Z0-9_]+$/),
  email: z.string().email(),
  password: z.string().min(8),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const data = schema.parse(body)

    // Check if email or username already exists
    const existing = await queryOne(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [data.email, data.username]
    )
    if (existing) {
      return NextResponse.json({ error: 'Email ou nome de usuario ja em uso' }, { status: 409 })
    }

    const user = await createUser(data)
    const token = await createSession(user.id)

    const response = NextResponse.json({ success: true, user })
    response.cookies.set('session_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60,
      path: '/',
    })

    return response
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'Dados invalidos' }, { status: 400 })
    }
    console.error('[Auth Register]', err)
    return NextResponse.json({ error: 'Erro interno ao criar conta' }, { status: 500 })
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { loginUser, createSession } from '@/lib/auth'
import { z } from 'zod'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const data = schema.parse(body)

    const user = await loginUser(data.email, data.password)
    if (!user) {
      return NextResponse.json({ error: 'Email ou senha incorretos' }, { status: 401 })
    }

    const token = await createSession(user.id)

    const response = NextResponse.json({ success: true, user })
    response.cookies.set('session_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: '/',
    })

    return response
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'Dados invalidos' }, { status: 400 })
    }
    console.error('[Auth Login]', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

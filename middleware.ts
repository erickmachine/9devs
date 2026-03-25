import { type NextRequest, NextResponse } from 'next/server'

export function middleware(request: NextRequest) {
  const token = request.cookies.get('session_token')?.value
  const { pathname } = request.nextUrl

  const protectedPaths = ['/dashboard', '/wallet', '/chat', '/listings/new', '/profile/edit', '/transactions', '/refund', '/notifications']
  const adminPaths = ['/admin']
  const authPaths = ['/login', '/register']

  const isProtected = protectedPaths.some((p) => pathname.startsWith(p))
  const isAdmin = adminPaths.some((p) => pathname.startsWith(p))
  const isAuth = authPaths.some((p) => pathname.startsWith(p))

  if ((isProtected || isAdmin) && !token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (isAuth && token) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|public).*)'],
}

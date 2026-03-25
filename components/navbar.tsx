'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Menu, X, ShoppingBag, Bell, Wallet, MessageSquare, User, LogOut, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'

interface NavUser {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  role: string
  balance: number
}

interface NavbarProps {
  user?: NavUser | null
}

export function Navbar({ user }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
              <span className="font-mono text-sm font-bold text-primary-foreground">9D</span>
            </div>
            <span className="font-sans text-lg font-bold text-foreground">
              9Devs
            </span>
          </Link>

          {/* Nav links — desktop */}
          <nav className="hidden items-center gap-6 md:flex">
            <Link href="/marketplace" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              Marketplace
            </Link>
            <Link href="/marketplace?type=giftcard" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              Gift Cards
            </Link>
            <Link href="/marketplace?type=course" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              Cursos
            </Link>
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <Link href="/listings/new">
                  <Button size="sm" className="hidden sm:flex">
                    + Anunciar
                  </Button>
                </Link>

                <Link href="/chat" className="relative hidden sm:flex">
                  <Button variant="ghost" size="icon" className="h-9 w-9">
                    <MessageSquare className="h-4 w-4" />
                    <span className="sr-only">Chat</span>
                  </Button>
                </Link>

                <Link href="/notifications" className="relative hidden sm:flex">
                  <Button variant="ghost" size="icon" className="h-9 w-9">
                    <Bell className="h-4 w-4" />
                    <span className="sr-only">Notificacoes</span>
                  </Button>
                </Link>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2 rounded-lg border border-border p-1.5 pr-3 transition-colors hover:bg-secondary">
                      <Avatar className="h-7 w-7">
                        <AvatarImage src={user.avatar_url || ''} alt={user.display_name} />
                        <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                          {user.display_name?.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="hidden flex-col text-left sm:flex">
                        <span className="text-xs font-medium text-foreground leading-none">
                          {user.display_name}
                        </span>
                        <span className="text-xs text-primary font-mono leading-none mt-0.5">
                          R$ {Number(user.balance).toFixed(2)}
                        </span>
                      </div>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard" className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Dashboard
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/wallet" className="flex items-center gap-2">
                        <Wallet className="h-4 w-4" />
                        Carteira
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/chat" className="flex items-center gap-2">
                        <MessageSquare className="h-4 w-4" />
                        Chat
                      </Link>
                    </DropdownMenuItem>
                    {user.role === 'admin' && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                          <Link href="/admin" className="flex items-center gap-2 text-primary">
                            <Shield className="h-4 w-4" />
                            Admin Panel
                          </Link>
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <form action="/api/auth/logout" method="POST">
                        <button type="submit" className="flex w-full items-center gap-2 text-destructive">
                          <LogOut className="h-4 w-4" />
                          Sair
                        </button>
                      </form>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm">Entrar</Button>
                </Link>
                <Link href="/register">
                  <Button size="sm">Cadastrar</Button>
                </Link>
              </>
            )}

            {/* Mobile menu toggle */}
            <button
              className="ml-1 rounded-md p-1.5 text-muted-foreground hover:text-foreground md:hidden"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <nav className="border-t border-border pb-4 pt-3 md:hidden">
            <div className="flex flex-col gap-1">
              <Link href="/marketplace" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground" onClick={() => setMobileOpen(false)}>
                Marketplace
              </Link>
              <Link href="/marketplace?type=giftcard" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground" onClick={() => setMobileOpen(false)}>
                Gift Cards
              </Link>
              <Link href="/marketplace?type=course" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground" onClick={() => setMobileOpen(false)}>
                Cursos
              </Link>
              {user && (
                <>
                  <Link href="/listings/new" className="rounded-md px-3 py-2 text-sm text-primary hover:bg-secondary" onClick={() => setMobileOpen(false)}>
                    + Anunciar
                  </Link>
                  <Link href="/chat" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground" onClick={() => setMobileOpen(false)}>
                    Chat
                  </Link>
                  <Link href="/wallet" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground" onClick={() => setMobileOpen(false)}>
                    Carteira
                  </Link>
                </>
              )}
            </div>
          </nav>
        )}
      </div>
    </header>
  )
}

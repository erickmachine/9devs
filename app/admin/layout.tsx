import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Shield, Users, ShoppingBag, MessageSquare, AlertCircle, TrendingUp } from 'lucide-react'
import { getSession } from '@/lib/auth'
import { Navbar } from '@/components/navbar'

const adminNav = [
  { href: '/admin', label: 'Dashboard', icon: TrendingUp },
  { href: '/admin/users', label: 'Usuarios', icon: Users },
  { href: '/admin/listings', label: 'Anuncios', icon: ShoppingBag },
  { href: '/admin/support', label: 'Suporte', icon: MessageSquare },
  { href: '/admin/refunds', label: 'Reembolsos', icon: AlertCircle },
]

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getSession()
  if (!user) redirect('/login')
  if (user.role !== 'admin' && user.role !== 'moderator') redirect('/')

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="flex flex-col gap-6 lg:flex-row">
          {/* Sidebar nav */}
          <aside className="lg:w-56 shrink-0">
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="border-b border-border px-4 py-3 flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">Admin</span>
              </div>
              <nav className="p-2">
                {adminNav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
          </aside>

          {/* Content */}
          <main className="flex-1 min-w-0">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}

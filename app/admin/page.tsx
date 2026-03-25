import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
  Users, ShoppingBag, TrendingUp, AlertCircle,
  Shield, MessageSquare, CheckCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { getSession } from '@/lib/auth'
import { query } from '@/lib/db'

async function getAdminStats() {
  const [users, listings, transactions, refunds, openSupport] = await Promise.all([
    query<{ count: string; new_today: string }>(
      `SELECT COUNT(*) as count,
              COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '1 day') as new_today
       FROM users`
    ),
    query<{ active: string; sold: string }>(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'active') as active,
         COUNT(*) FILTER (WHERE status = 'sold') as sold
       FROM listings`
    ),
    query<{ total: string; held: string; released: string }>(
      `SELECT
         COUNT(*) as total,
         COUNT(*) FILTER (WHERE status = 'held') as held,
         COUNT(*) FILTER (WHERE status = 'released') as released
       FROM transactions`
    ),
    query<{ count: string }>(
      `SELECT COUNT(*) as count FROM refund_requests WHERE status = 'pending'`
    ),
    query<{ count: string }>(
      `SELECT COUNT(*) as count FROM conversations
       WHERE type = 'support' AND status = 'open'`
    ),
  ])
  return {
    users: users[0],
    listings: listings[0],
    transactions: transactions[0],
    pendingRefunds: parseInt(refunds[0]?.count || '0'),
    openSupport: parseInt(openSupport[0]?.count || '0'),
  }
}

async function getRecentActivity() {
  const [recentUsers, pendingRefundsList] = await Promise.all([
    query<{ id: string; username: string; display_name: string; role: string; created_at: string }>(
      `SELECT id, username, display_name, role, created_at
       FROM users ORDER BY created_at DESC LIMIT 8`
    ),
    query<{ id: string; reason: string; requester_name: string; listing_title: string; amount: number; created_at: string }>(
      `SELECT rr.id, rr.reason,
              u.display_name as requester_name,
              l.title as listing_title,
              t.amount,
              rr.created_at
       FROM refund_requests rr
       JOIN users u ON u.id = rr.requester_id
       JOIN transactions t ON t.id = rr.transaction_id
       JOIN listings l ON l.id = t.listing_id
       WHERE rr.status = 'pending'
       ORDER BY rr.created_at DESC`
    ),
  ])
  return { recentUsers, pendingRefundsList }
}

export default async function AdminPage() {
  const user = await getSession()
  if (!user) redirect('/login')
  if (user.role !== 'admin' && user.role !== 'moderator') redirect('/')

  const [stats, activity] = await Promise.all([getAdminStats(), getRecentActivity()])

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
          <Shield className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Painel Admin</h1>
          <p className="text-sm text-muted-foreground">Gestao completa da plataforma 9Devs</p>
        </div>
      </div>

      {/* Alert banners */}
      {(stats.pendingRefunds > 0 || stats.openSupport > 0) && (
        <div className="space-y-2">
          {stats.pendingRefunds > 0 && (
            <Link href="/admin/refunds" className="flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 hover:bg-destructive/10 transition-colors">
              <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
              <p className="flex-1 text-sm font-medium text-foreground">
                {stats.pendingRefunds} solicitacao(oes) de reembolso pendente(s)
              </p>
              <Badge variant="destructive">{stats.pendingRefunds}</Badge>
            </Link>
          )}
          {stats.openSupport > 0 && (
            <Link href="/admin/support" className="flex items-center gap-3 rounded-xl border border-yellow-500/30 bg-yellow-500/5 p-4 hover:bg-yellow-500/10 transition-colors">
              <MessageSquare className="h-5 w-5 text-yellow-500 shrink-0" />
              <p className="flex-1 text-sm font-medium text-foreground">
                {stats.openSupport} chamado(s) de suporte aberto(s)
              </p>
              <Badge className="bg-yellow-500/20 text-yellow-500 border-yellow-500/30">{stats.openSupport}</Badge>
            </Link>
          )}
        </div>
      )}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Usuarios Totais', value: stats.users?.count ?? '0', sub: `+${stats.users?.new_today ?? 0} hoje`, icon: Users, href: '/admin/users', accent: false },
          { label: 'Anuncios Ativos', value: stats.listings?.active ?? '0', sub: `${stats.listings?.sold ?? 0} vendidos`, icon: ShoppingBag, href: '/admin/listings', accent: false },
          { label: 'Transacoes', value: stats.transactions?.total ?? '0', sub: `${stats.transactions?.held ?? 0} em retencao`, icon: TrendingUp, href: '/admin/transactions', accent: false },
          { label: 'Reembolsos Pendentes', value: stats.pendingRefunds.toString(), sub: 'Requerem atencao', icon: AlertCircle, href: '/admin/refunds', accent: stats.pendingRefunds > 0 },
        ].map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <div className={`rounded-xl border p-5 transition-colors hover:bg-secondary/50 ${stat.accent ? 'border-destructive/40 bg-destructive/5' : 'border-border bg-card'}`}>
              <stat.icon className={`mb-3 h-5 w-5 ${stat.accent ? 'text-destructive' : 'text-muted-foreground'}`} />
              <div className={`text-2xl font-bold font-mono ${stat.accent ? 'text-destructive' : 'text-foreground'}`}>
                {stat.value}
              </div>
              <div className="text-sm font-medium text-foreground mt-0.5">{stat.label}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{stat.sub}</div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Recent users */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-foreground">Usuarios Recentes</h2>
            <Link href="/admin/users" className="text-sm text-primary hover:underline">Ver todos</Link>
          </div>
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            {activity.recentUsers.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">Nenhum usuario.</p>
            ) : activity.recentUsers.map((u, i) => (
              <div key={u.id} className={`flex items-center justify-between px-5 py-3.5 ${i > 0 ? 'border-t border-border' : ''}`}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold">
                    {u.display_name?.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{u.display_name}</p>
                    <p className="text-xs text-muted-foreground">@{u.username}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {u.role !== 'user' && <Badge variant="secondary" className="text-xs">{u.role}</Badge>}
                  <span className="text-xs text-muted-foreground">
                    {new Date(u.created_at).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pending refunds */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-foreground">Reembolsos Pendentes</h2>
            <Link href="/admin/refunds" className="text-sm text-primary hover:underline">Ver todos</Link>
          </div>
          {activity.pendingRefundsList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center">
              <CheckCircle className="mx-auto mb-3 h-8 w-8 text-primary/40" />
              <p className="text-sm text-muted-foreground">Nenhum reembolso pendente.</p>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              {activity.pendingRefundsList.map((r, i) => (
                <div key={r.id} className={`px-5 py-4 ${i > 0 ? 'border-t border-border' : ''}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{r.listing_title}</p>
                      <p className="text-xs text-muted-foreground">Por {r.requester_name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{r.reason}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-mono font-bold text-destructive">
                        R$ {Number(r.amount).toFixed(2)}
                      </p>
                      <Link href={`/admin/refunds/${r.id}`} className="text-xs text-primary hover:underline">
                        Analisar
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Quick actions */}
      <section>
        <h2 className="mb-4 font-semibold text-foreground">Acoes Rapidas</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Gerenciar Usuarios', href: '/admin/users', icon: Users },
            { label: 'Gerenciar Anuncios', href: '/admin/listings', icon: ShoppingBag },
            { label: 'Suporte / Chat', href: '/admin/support', icon: MessageSquare },
            { label: 'Analisar Reembolsos', href: '/admin/refunds', icon: AlertCircle },
          ].map((action) => (
            <Link
              key={action.label}
              href={action.href}
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-secondary"
            >
              <action.icon className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium text-foreground">{action.label}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}

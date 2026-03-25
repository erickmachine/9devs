import { redirect } from 'next/navigation'
import { Bell, CheckCheck, ShoppingBag, MessageSquare, Wallet, Shield, Info } from 'lucide-react'
import { Navbar } from '@/components/navbar'
import { getSession } from '@/lib/auth'
import { query } from '@/lib/db'
import { MarkAllRead } from './mark-all-read'

interface Notification {
  id: string
  type: string
  title: string
  message: string | null
  is_read: boolean
  link: string | null
  created_at: string
}

async function getNotifications(userId: string) {
  return query<Notification>(
    `SELECT id, type, title, message, is_read, link, created_at
     FROM notifications
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 50`,
    [userId]
  )
}

function typeIcon(type: string) {
  if (type.includes('sale') || type.includes('purchase') || type.includes('listing')) return ShoppingBag
  if (type.includes('message') || type.includes('chat')) return MessageSquare
  if (type.includes('wallet') || type.includes('payment') || type.includes('refund')) return Wallet
  if (type.includes('admin') || type.includes('verify')) return Shield
  return Info
}

export default async function NotificationsPage() {
  const user = await getSession()
  if (!user) redirect('/login')

  const notifications = await getNotifications(user.id)
  const unreadCount = notifications.filter((n) => !n.is_read).length

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="mx-auto max-w-2xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Bell className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Notificacoes</h1>
              {unreadCount > 0 && (
                <p className="text-sm text-muted-foreground">{unreadCount} nao lida(s)</p>
              )}
            </div>
          </div>
          {unreadCount > 0 && <MarkAllRead />}
        </div>

        {notifications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-16 text-center">
            <Bell className="mx-auto mb-4 h-10 w-10 text-muted-foreground/30" />
            <h3 className="font-semibold text-foreground mb-1">Sem notificacoes</h3>
            <p className="text-sm text-muted-foreground">Voce esta em dia! As notificacoes aparecerao aqui.</p>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            {notifications.map((n, i) => {
              const Icon = typeIcon(n.type)
              return (
                <div
                  key={n.id}
                  className={`flex gap-4 px-5 py-4 ${i > 0 ? 'border-t border-border' : ''} ${!n.is_read ? 'bg-primary/5' : ''}`}
                >
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${!n.is_read ? 'bg-primary/10' : 'bg-secondary'}`}>
                    <Icon className={`h-4 w-4 ${!n.is_read ? 'text-primary' : 'text-muted-foreground'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${!n.is_read ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {n.title}
                      {!n.is_read && (
                        <span className="ml-2 inline-block h-1.5 w-1.5 rounded-full bg-primary align-middle" />
                      )}
                    </p>
                    {n.message && (
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{n.message}</p>
                    )}
                    <div className="mt-1 flex items-center gap-3">
                      <span className="text-xs text-muted-foreground">
                        {new Date(n.created_at).toLocaleDateString('pt-BR', {
                          day: '2-digit', month: '2-digit', year: 'numeric',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </span>
                      {n.link && (
                        <a href={n.link} className="text-xs text-primary hover:underline">
                          Ver detalhes
                        </a>
                      )}
                    </div>
                  </div>
                  {n.is_read && (
                    <CheckCheck className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 mt-1" />
                  )}
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}

import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowUpRight, ArrowDownLeft, Clock, CheckCircle,
  AlertCircle, MessageSquare, RefreshCw,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Navbar } from '@/components/navbar'
import { getSession } from '@/lib/auth'
import { query } from '@/lib/db'

async function getTransactions(userId: string) {
  return query<{
    id: string
    amount: number
    platform_fee: number
    seller_receives: number
    status: string
    funds_held_until: string | null
    created_at: string
    listing_title: string
    other_name: string
    is_buyer: boolean
    conversation_id: string | null
  }>(
    `SELECT t.id, t.amount, t.platform_fee, t.seller_receives, t.status,
            t.funds_held_until, t.created_at,
            l.title as listing_title,
            CASE WHEN t.buyer_id = $1 THEN u_seller.display_name ELSE u_buyer.display_name END as other_name,
            (t.buyer_id = $1) as is_buyer,
            c.id as conversation_id
     FROM transactions t
     JOIN listings l ON l.id = t.listing_id
     JOIN users u_buyer ON u_buyer.id = t.buyer_id
     JOIN users u_seller ON u_seller.id = t.seller_id
     LEFT JOIN conversations c ON c.transaction_id = t.id
     WHERE t.buyer_id = $1 OR t.seller_id = $1
     ORDER BY t.created_at DESC`,
    [userId]
  )
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendente',
  processing: 'Processando',
  held: 'Em retencao',
  released: 'Concluido',
  refunded: 'Reembolsado',
  disputed: 'Em disputa',
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'text-yellow-500 bg-yellow-500/10',
  processing: 'text-blue-400 bg-blue-400/10',
  held: 'text-yellow-500 bg-yellow-500/10',
  released: 'text-primary bg-primary/10',
  refunded: 'text-muted-foreground bg-secondary',
  disputed: 'text-destructive bg-destructive/10',
}

export default async function TransactionsPage() {
  const user = await getSession()
  if (!user) redirect('/login')

  const transactions = await getTransactions(user.id)

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Transacoes</h1>
          <p className="text-sm text-muted-foreground mt-1">Historico completo de compras e vendas.</p>
        </div>

        {transactions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-16 text-center">
            <RefreshCw className="mx-auto mb-4 h-10 w-10 text-muted-foreground/30" />
            <p className="text-muted-foreground">Nenhuma transacao ainda.</p>
            <Link href="/marketplace" className="mt-2 inline-block text-sm text-primary hover:underline">
              Explorar marketplace
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {transactions.map((tx) => (
              <div key={tx.id} className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-start gap-4">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tx.is_buyer ? 'bg-destructive/10' : 'bg-primary/10'}`}>
                    {tx.is_buyer
                      ? <ArrowDownLeft className="h-5 w-5 text-destructive" />
                      : <ArrowUpRight className="h-5 w-5 text-primary" />
                    }
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-foreground">{tx.listing_title}</p>
                        <p className="text-sm text-muted-foreground">
                          {tx.is_buyer ? 'Comprado de' : 'Vendido para'} {tx.other_name}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {new Date(tx.created_at).toLocaleDateString('pt-BR', {
                            day: '2-digit', month: '2-digit', year: 'numeric',
                            hour: '2-digit', minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`text-xl font-bold font-mono ${tx.is_buyer ? 'text-destructive' : 'text-primary'}`}>
                          {tx.is_buyer ? '-' : '+'}R$ {Number(tx.is_buyer ? tx.amount : tx.seller_receives).toFixed(2)}
                        </p>
                        {!tx.is_buyer && (
                          <p className="text-xs text-muted-foreground">
                            (taxa 5%: -R$ {Number(tx.platform_fee).toFixed(2)})
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[tx.status] || 'bg-secondary text-muted-foreground'}`}>
                        {tx.status === 'released' && <CheckCircle className="h-3 w-3" />}
                        {tx.status === 'held' && <Clock className="h-3 w-3" />}
                        {tx.status === 'disputed' && <AlertCircle className="h-3 w-3" />}
                        {STATUS_LABELS[tx.status] || tx.status}
                      </span>

                      {tx.funds_held_until && tx.status === 'held' && (
                        <span className="text-xs text-muted-foreground">
                          Libera em {new Date(tx.funds_held_until).toLocaleDateString('pt-BR')}
                        </span>
                      )}

                      {tx.conversation_id && (
                        <Link href={`/chat?conv=${tx.conversation_id}`}>
                          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
                            <MessageSquare className="mr-1 h-3 w-3" />
                            Abrir Chat
                          </Button>
                        </Link>
                      )}

                      {tx.is_buyer && tx.status === 'held' && (
                        <Link href={`/refund/${tx.id}`}>
                          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-destructive hover:text-destructive">
                            <AlertCircle className="mr-1 h-3 w-3" />
                            Solicitar Reembolso
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

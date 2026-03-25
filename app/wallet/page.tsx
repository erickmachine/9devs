import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
  Wallet, ArrowUpRight, ArrowDownLeft, Clock, CheckCircle,
  AlertCircle, TrendingUp, Shield, Info,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Navbar } from '@/components/navbar'
import { getSession } from '@/lib/auth'
import { query } from '@/lib/db'

async function getWalletData(userId: string) {
  const [movements, held] = await Promise.all([
    query<{
      id: string
      type: string
      amount: number
      balance_after: number
      description: string | null
      created_at: string
    }>(
      `SELECT id, type, amount, balance_after, description, created_at
       FROM wallet_movements
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 30`,
      [userId]
    ),
    query<{ amount: number; funds_held_until: string; listing_title: string }>(
      `SELECT t.seller_receives as amount, t.funds_held_until, l.title as listing_title
       FROM transactions t
       JOIN listings l ON l.id = t.listing_id
       WHERE t.seller_id = $1 AND t.status = 'held'
       ORDER BY t.created_at DESC`,
      [userId]
    ),
  ])
  return { movements, held }
}

export default async function WalletPage() {
  const user = await getSession()
  if (!user) redirect('/login')

  const { movements, held } = await getWalletData(user.id)

  const totalHeld = held.reduce((sum, h) => sum + Number(h.amount), 0)

  function typeLabel(type: string) {
    switch (type) {
      case 'credit': return 'Credito'
      case 'debit': return 'Debito'
      case 'hold': return 'Retencao'
      case 'release': return 'Liberado'
      case 'fee': return 'Taxa'
      case 'withdrawal': return 'Saque'
      case 'refund': return 'Reembolso'
      default: return type
    }
  }

  function typeColor(type: string) {
    switch (type) {
      case 'credit':
      case 'release':
        return 'text-primary'
      case 'debit':
      case 'fee':
      case 'withdrawal':
        return 'text-destructive'
      case 'hold':
        return 'text-yellow-500'
      case 'refund':
        return 'text-blue-400'
      default:
        return 'text-muted-foreground'
    }
  }

  function typeIcon(type: string) {
    switch (type) {
      case 'credit':
      case 'release':
        return ArrowDownLeft
      case 'debit':
      case 'fee':
      case 'withdrawal':
        return ArrowUpRight
      case 'hold':
        return Clock
      case 'refund':
        return CheckCircle
      default:
        return TrendingUp
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Carteira</h1>
          <p className="text-muted-foreground text-sm mt-1">Gerencie seu saldo e movimentacoes financeiras.</p>
        </div>

        {/* Balance cards */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="col-span-1 sm:col-span-1 rounded-2xl border border-primary/40 bg-primary/5 p-6">
            <div className="flex items-center gap-2 mb-2">
              <Wallet className="h-5 w-5 text-primary" />
              <span className="text-sm text-muted-foreground">Saldo Disponivel</span>
            </div>
            <div className="text-3xl font-bold font-mono text-primary">
              R$ {Number(user.balance).toFixed(2)}
            </div>
            <Button className="mt-4 w-full" size="sm" disabled>
              Sacar (em breve)
            </Button>
          </div>

          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="h-5 w-5 text-yellow-500" />
              <span className="text-sm text-muted-foreground">Em Retencao</span>
            </div>
            <div className="text-2xl font-bold font-mono text-yellow-500">
              R$ {totalHeld.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground mt-2">Aguardando 3 dias apos a venda</p>
          </div>

          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Taxa da Plataforma</span>
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">5%</div>
            <p className="text-xs text-muted-foreground mt-2">Descontada automaticamente</p>
          </div>
        </div>

        {/* Held funds detail */}
        {held.length > 0 && (
          <div className="mb-8 rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-5">
            <div className="flex items-center gap-2 mb-4">
              <AlertCircle className="h-4 w-4 text-yellow-500" />
              <h2 className="text-sm font-semibold text-foreground">Valores Retidos</h2>
            </div>
            <div className="space-y-2">
              {held.map((h, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground truncate flex-1 mr-4">{h.listing_title}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-yellow-500">R$ {Number(h.amount).toFixed(2)}</span>
                    <span className="text-xs text-muted-foreground">
                      Libera em {new Date(h.funds_held_until).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* How it works */}
        <div className="mb-8 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Info className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Como funciona o pagamento</h2>
          </div>
          <ol className="space-y-2 text-sm text-muted-foreground list-decimal list-inside">
            <li>O comprador realiza o pagamento via InfinitePay (Pix ou cartao).</li>
            <li>O valor fica retido por <strong className="text-foreground">3 dias uteis</strong> como protecao ao comprador.</li>
            <li>Apos o prazo, o valor (descontado 5% de taxa) e creditado no seu saldo.</li>
            <li>O comprador pode solicitar reembolso dentro do prazo se houver problemas.</li>
          </ol>
        </div>

        {/* Movement history */}
        <section>
          <h2 className="mb-4 font-semibold text-foreground">Historico de Movimentacoes</h2>
          {movements.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-12 text-center">
              <Wallet className="mx-auto mb-3 h-8 w-8 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">Nenhuma movimentacao ainda.</p>
              <p className="text-xs text-muted-foreground mt-1">
                Movimentacoes aparecerao apos sua primeira compra ou venda.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              {movements.map((mov, i) => {
                const Icon = typeIcon(mov.type)
                const isPositive = ['credit', 'release', 'refund'].includes(mov.type)
                return (
                  <div
                    key={mov.id}
                    className={`flex items-center gap-4 px-5 py-4 ${i > 0 ? 'border-t border-border' : ''}`}
                  >
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${isPositive ? 'bg-primary/10' : 'bg-destructive/10'}`}>
                      <Icon className={`h-4 w-4 ${typeColor(mov.type)}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {typeLabel(mov.type)}
                        <Badge variant="secondary" className="ml-2 text-xs">{typeLabel(mov.type)}</Badge>
                      </p>
                      {mov.description && (
                        <p className="text-xs text-muted-foreground truncate">{mov.description}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {new Date(mov.created_at).toLocaleDateString('pt-BR', {
                          day: '2-digit', month: '2-digit', year: 'numeric',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`font-mono font-bold text-sm ${typeColor(mov.type)}`}>
                        {isPositive ? '+' : '-'}R$ {Math.abs(Number(mov.amount)).toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground font-mono">
                        Saldo: R$ {Number(mov.balance_after).toFixed(2)}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, AlertCircle, CheckCircle, XCircle, User, ShoppingBag, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { getSession } from '@/lib/auth'
import { queryOne } from '@/lib/db'
import { RefundActions } from './refund-actions'

interface RefundDetail {
  id: string
  reason: string
  status: string
  admin_note: string | null
  created_at: string
  resolved_at: string | null
  requester_name: string
  requester_email: string
  seller_name: string
  listing_title: string
  listing_id: string
  transaction_id: string
  amount: number
  platform_fee: number
  seller_receives: number
  transaction_status: string
  funds_held_until: string | null
}

async function getRefund(id: string): Promise<RefundDetail | null> {
  return queryOne<RefundDetail>(
    `SELECT rr.id, rr.reason, rr.status, rr.admin_note, rr.created_at, rr.resolved_at,
            buyer.display_name as requester_name, buyer.email as requester_email,
            seller.display_name as seller_name,
            l.title as listing_title, l.id as listing_id,
            t.id as transaction_id, t.amount, t.platform_fee,
            t.seller_receives, t.status as transaction_status,
            t.funds_held_until
     FROM refund_requests rr
     JOIN transactions t ON t.id = rr.transaction_id
     JOIN users buyer ON buyer.id = rr.requester_id
     JOIN users seller ON seller.id = t.seller_id
     JOIN listings l ON l.id = t.listing_id
     WHERE rr.id = $1`,
    [id]
  )
}

export default async function RefundDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSession()
  if (!user) redirect('/login')
  if (user.role !== 'admin' && user.role !== 'moderator') redirect('/')

  const { id } = await params
  const refund = await getRefund(id)
  if (!refund) notFound()

  const statusBadge = {
    pending: <Badge className="bg-yellow-500/10 text-yellow-500 border-yellow-500/30">Pendente</Badge>,
    approved: <Badge className="bg-primary/10 text-primary border-primary/30">Aprovado</Badge>,
    denied: <Badge className="bg-destructive/10 text-destructive border-destructive/30">Negado</Badge>,
  }[refund.status]

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/refunds">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h2 className="text-xl font-bold text-foreground">Detalhe do Reembolso</h2>
          <p className="text-xs text-muted-foreground font-mono">{refund.id}</p>
        </div>
        <div className="ml-auto">{statusBadge}</div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Transaction info */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-primary" />
            Informacoes da Transacao
          </h3>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Anuncio</dt>
              <dd className="font-medium text-foreground text-right max-w-[200px] truncate">
                <Link href={`/listings/${refund.listing_id}`} className="hover:text-primary">
                  {refund.listing_title}
                </Link>
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Valor total</dt>
              <dd className="font-mono font-bold text-foreground">R$ {Number(refund.amount).toFixed(2)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Taxa plataforma (5%)</dt>
              <dd className="font-mono text-muted-foreground">R$ {Number(refund.platform_fee).toFixed(2)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Vendedor recebe</dt>
              <dd className="font-mono text-foreground">R$ {Number(refund.seller_receives).toFixed(2)}</dd>
            </div>
            {refund.funds_held_until && (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Retido ate</dt>
                <dd className="text-yellow-500 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {new Date(refund.funds_held_until).toLocaleDateString('pt-BR')}
                </dd>
              </div>
            )}
          </dl>
        </div>

        {/* Parties */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <User className="h-4 w-4 text-primary" />
            Partes Envolvidas
          </h3>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Comprador (solicitante)</dt>
              <dd className="font-medium text-foreground">{refund.requester_name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Email comprador</dt>
              <dd className="text-muted-foreground">{refund.requester_email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Vendedor</dt>
              <dd className="font-medium text-foreground">{refund.seller_name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Solicitado em</dt>
              <dd className="text-muted-foreground">
                {new Date(refund.created_at).toLocaleDateString('pt-BR', {
                  day: '2-digit', month: '2-digit', year: 'numeric',
                  hour: '2-digit', minute: '2-digit',
                })}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Reason */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-yellow-500" />
          Motivo do Reembolso
        </h3>
        <p className="text-sm text-foreground bg-secondary rounded-lg p-4 leading-relaxed">
          {refund.reason}
        </p>
      </div>

      {/* Admin note if resolved */}
      {refund.admin_note && (
        <div className={`rounded-xl border p-5 ${refund.status === 'approved' ? 'border-primary/30 bg-primary/5' : 'border-destructive/30 bg-destructive/5'}`}>
          <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
            {refund.status === 'approved'
              ? <CheckCircle className="h-4 w-4 text-primary" />
              : <XCircle className="h-4 w-4 text-destructive" />}
            Nota do Admin
          </h3>
          <p className="text-sm text-foreground">{refund.admin_note}</p>
        </div>
      )}

      {/* Actions — only if pending */}
      {refund.status === 'pending' && (
        <RefundActions refundId={refund.id} transactionId={refund.transaction_id} />
      )}
    </div>
  )
}

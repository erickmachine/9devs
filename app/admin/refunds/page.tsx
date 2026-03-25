'use client'

import { useState } from 'react'
import useSWR from 'swr'
import {
  Search, Check, X, MessageSquare, ChevronLeft, ChevronRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'

const fetcher = (url: string) => fetch(url).then((r) => r.json())

interface RefundRequest {
  id: string
  transaction_id: string
  reason: string
  requester_name: string
  requester_email: string
  listing_title: string
  amount: number
  seller_name: string
  status: string
  admin_note: string | null
  created_at: string
}

export default function AdminRefundsPage() {
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<RefundRequest | null>(null)
  const [action, setAction] = useState<'approve' | 'deny' | null>(null)
  const [adminNote, setAdminNote] = useState('')
  const [processing, setProcessing] = useState(false)

  const { data, mutate } = useSWR<{ refunds: RefundRequest[]; total: number }>(
    `/api/admin/refunds?page=${page}`,
    fetcher
  )

  const refunds = data?.refunds || []
  const total = data?.total || 0
  const totalPages = Math.ceil(total / 20)

  async function handleAction() {
    if (!selected || !action) return
    setProcessing(true)

    await fetch(`/api/admin/refunds/${selected.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, admin_note: adminNote }),
    })

    setProcessing(false)
    setSelected(null)
    setAction(null)
    setAdminNote('')
    mutate()
  }

  const statusColor: Record<string, string> = {
    pending: 'text-yellow-500 bg-yellow-500/10',
    approved: 'text-primary bg-primary/10',
    denied: 'text-destructive bg-destructive/10',
  }
  const statusLabel: Record<string, string> = {
    pending: 'Pendente',
    approved: 'Aprovado',
    denied: 'Negado',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-foreground">Solicitacoes de Reembolso</h2>
        <span className="text-sm text-muted-foreground">{total} total</span>
      </div>

      {refunds.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-16 text-center">
          <Check className="mx-auto mb-3 h-10 w-10 text-primary/40" />
          <p className="text-muted-foreground">Nenhum reembolso pendente.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          {refunds.map((r, i) => (
            <div key={r.id} className={`px-5 py-4 ${i > 0 ? 'border-t border-border' : ''}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-semibold text-foreground truncate">{r.listing_title}</p>
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusColor[r.status]}`}>
                      {statusLabel[r.status]}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Solicitado por <strong className="text-foreground">{r.requester_name}</strong>
                    {' '}| Vendedor: <strong className="text-foreground">{r.seller_name}</strong>
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{r.reason}</p>
                  {r.admin_note && (
                    <p className="text-xs text-primary mt-1">Nota admin: {r.admin_note}</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(r.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <p className="text-lg font-bold font-mono text-destructive">
                    R$ {Number(r.amount).toFixed(2)}
                  </p>
                  {r.status === 'pending' && (
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs border-primary/40 text-primary hover:bg-primary/10"
                        onClick={() => { setSelected(r); setAction('approve') }}
                      >
                        <Check className="mr-1 h-3 w-3" />
                        Aprovar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs border-destructive/40 text-destructive hover:bg-destructive/10"
                        onClick={() => { setSelected(r); setAction('deny') }}
                      >
                        <X className="mr-1 h-3 w-3" />
                        Negar
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3">
              <span className="text-xs text-muted-foreground">Pagina {page} de {totalPages}</span>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Confirm action dialog */}
      <Dialog open={!!selected} onOpenChange={() => { setSelected(null); setAction(null); setAdminNote('') }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {action === 'approve' ? 'Aprovar Reembolso' : 'Negar Reembolso'}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 py-2">
              <div className="rounded-lg border border-border bg-secondary p-3 text-sm text-muted-foreground">
                <p><strong className="text-foreground">{selected.listing_title}</strong></p>
                <p>Valor: R$ {Number(selected.amount).toFixed(2)}</p>
                <p>Motivo: {selected.reason}</p>
              </div>
              <div>
                <Label htmlFor="admin-note">Nota interna (opcional)</Label>
                <Textarea
                  id="admin-note"
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Justificativa da decisao..."
                  className="mt-1.5"
                />
              </div>
              {action === 'approve' && (
                <p className="text-xs text-muted-foreground">
                  O valor sera devolvido ao comprador e o anuncio reativado.
                </p>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setSelected(null); setAction(null) }}>
              Cancelar
            </Button>
            <Button
              onClick={handleAction}
              disabled={processing}
              className={action === 'deny' ? 'bg-destructive hover:bg-destructive/90 text-destructive-foreground' : ''}
            >
              {processing ? 'Processando...' : action === 'approve' ? 'Confirmar Aprovacao' : 'Confirmar Negativa'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

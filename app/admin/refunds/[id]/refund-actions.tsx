'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

export function RefundActions({ refundId, transactionId }: { refundId: string; transactionId: string }) {
  const router = useRouter()
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState<'approve' | 'deny' | null>(null)

  async function handleAction(action: 'approve' | 'deny') {
    if (!note.trim()) {
      alert('Por favor, adicione uma nota explicando a decisao.')
      return
    }
    setLoading(action)
    try {
      const res = await fetch(`/api/admin/refunds/${refundId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, admin_note: note, transaction_id: transactionId }),
      })
      if (res.ok) {
        router.refresh()
      } else {
        alert('Erro ao processar. Tente novamente.')
      }
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <h3 className="text-sm font-semibold text-foreground">Tomar Decisao</h3>
      <div className="space-y-2">
        <Label htmlFor="admin-note" className="text-sm text-muted-foreground">
          Nota de decisao <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="admin-note"
          placeholder="Explique o motivo da aprovacao ou negacao do reembolso..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={4}
          className="resize-none"
        />
      </div>
      <div className="flex gap-3">
        <Button
          className="flex-1"
          onClick={() => handleAction('approve')}
          disabled={loading !== null}
        >
          {loading === 'approve' ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <CheckCircle className="mr-2 h-4 w-4" />
          )}
          Aprovar Reembolso
        </Button>
        <Button
          variant="destructive"
          className="flex-1"
          onClick={() => handleAction('deny')}
          disabled={loading !== null}
        >
          {loading === 'deny' ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <XCircle className="mr-2 h-4 w-4" />
          )}
          Negar Reembolso
        </Button>
      </div>
    </div>
  )
}

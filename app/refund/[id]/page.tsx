'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import Link from 'next/link'

export default function RefundPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!reason.trim()) return
    setLoading(true)
    setError('')

    // Resolve params
    const resolvedParams = await params
    const res = await fetch('/api/refund', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transaction_id: resolvedParams.id, reason }),
    })

    const data = await res.json()
    setLoading(false)

    if (!res.ok) {
      setError(data.error || 'Erro ao solicitar reembolso.')
      return
    }

    router.push('/transactions')
  }

  return (
    <div className="min-h-screen bg-background flex items-start justify-center px-4 pt-20">
      <div className="w-full max-w-lg">
        <Link href="/transactions" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="h-4 w-4" />
          Voltar para transacoes
        </Link>

        <div className="rounded-2xl border border-border bg-card p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
              <AlertCircle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground">Solicitar Reembolso</h1>
              <p className="text-sm text-muted-foreground">Explique o motivo da solicitacao.</p>
            </div>
          </div>

          <div className="mb-5 rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-4 text-sm text-muted-foreground">
            <strong className="text-foreground">Atencao:</strong> o reembolso so pode ser solicitado dentro do
            prazo de 3 dias apos a compra e sera analisado pela nossa equipe.
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="reason">Motivo da solicitacao</Label>
              <Textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Descreva o problema com a conta comprada..."
                className="mt-1.5 min-h-32"
                required
              />
            </div>

            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}

            <Button type="submit" className="w-full" disabled={loading || !reason.trim()}>
              {loading ? 'Enviando...' : 'Enviar Solicitacao'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}

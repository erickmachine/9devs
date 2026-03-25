'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ShoppingCart, Loader2, Shield, Clock, CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface BuyButtonProps {
  listingId: string
  price: number
  title: string
}

export function BuyButton({ listingId, price, title }: BuyButtonProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleBuy() {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listing_id: listingId }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Erro ao iniciar pagamento')
        return
      }

      if (data.checkout_url) {
        // Redireciona para o checkout do InfinitePay
        window.location.href = data.checkout_url
      } else {
        setError('URL de pagamento nao retornada')
      }
    } catch {
      setError('Erro de conexao. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-3">
      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <Button
        onClick={handleBuy}
        disabled={loading}
        className="w-full h-12 text-base font-semibold"
        size="lg"
      >
        {loading ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Redirecionando...
          </>
        ) : (
          <>
            <ShoppingCart className="mr-2 h-5 w-5" />
            Comprar por R$ {Number(price).toFixed(2)}
          </>
        )}
      </Button>

      {/* Trust badges */}
      <div className="rounded-lg border border-border bg-secondary/30 p-3 space-y-1.5">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Shield className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>Pagamento seguro via <strong className="text-foreground">InfinitePay</strong> (Pix ou cartao)</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>Protecao de <strong className="text-foreground">3 dias</strong> apos a compra</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <CheckCircle className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>Reembolso garantido se a conta nao for entregue</span>
        </div>
      </div>

      <p className="text-xs text-center text-muted-foreground">
        Ao comprar, voce concorda com os{' '}
        <a href="/terms" className="text-primary hover:underline">Termos de Uso</a>
      </p>
    </div>
  )
}

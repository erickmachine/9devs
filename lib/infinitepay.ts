// lib/infinitepay.ts
// InfinitePay Payment API integration
// Docs: https://developers.infinitepay.io/

const INFINITEPAY_API_URL = 'https://api.infinitepay.io/v2'

export interface InfinitePayItem {
  quantity: number
  price: number        // valor em CENTAVOS (ex: R$ 10,00 = 1000)
  description: string
}

export interface CreateCheckoutParams {
  items: InfinitePayItem[]
  external_reference?: string  // id de rastreio para webhook (ex: "listing_id:buyer_id")
  redirect_url?: string        // URL de retorno apos pagamento
  pix_expiration_date?: string // ISO 8601 - expiracao do Pix
}

export interface CheckoutResponse {
  checkout_url: string
  payment_id?: string
}

/**
 * Cria um link de pagamento dinamico via InfinitePay.
 *
 * Requer:
 *   INFINITEPAY_HANDLE  — handle da sua conta InfinitePay (ex: "jeisiel-erick")
 *   INFINITEPAY_API_KEY — API key obtida em: https://dashboard.infinitepay.io/configuracoes/api
 *
 * Formato do body conforme documentacao oficial InfinitePay:
 *   POST https://api.infinitepay.io/v2/checkout
 */
export async function createInfinitePayCheckout(
  params: CreateCheckoutParams
): Promise<CheckoutResponse> {
  const handle = process.env.INFINITEPAY_HANDLE
  const apiKey = process.env.INFINITEPAY_API_KEY

  if (!handle) throw new Error('INFINITEPAY_HANDLE nao configurado')
  if (!apiKey) throw new Error('INFINITEPAY_API_KEY nao configurado')

  const body: Record<string, unknown> = {
    handle,
    items: params.items,
  }

  if (params.external_reference) body.external_reference = params.external_reference
  if (params.redirect_url) body.redirect_url = params.redirect_url
  if (params.pix_expiration_date) body.pix_expiration_date = params.pix_expiration_date

  const res = await fetch(`${INFINITEPAY_API_URL}/checkout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const err = await res.text().catch(() => 'erro desconhecido')
    throw new Error(`InfinitePay API error ${res.status}: ${err}`)
  }

  const data = await res.json()
  return data as CheckoutResponse
}

/**
 * Converte valor em Reais para centavos (formato InfinitePay).
 * Exemplo: 49.90 -> 4990
 */
export function toCents(valueInReais: number): number {
  return Math.round(valueInReais * 100)
}

/**
 * Converte centavos para Reais.
 * Exemplo: 4990 -> 49.90
 */
export function fromCents(valueInCents: number): number {
  return valueInCents / 100
}

/**
 * Verifica assinatura HMAC-SHA256 do webhook InfinitePay.
 * Configure o secret no painel: Dashboard -> Webhooks -> Secret
 * Header enviado: x-infinitepay-signature: sha256=<hash>
 */
export function verifyWebhookSignature(
  rawPayload: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.INFINITEPAY_WEBHOOK_SECRET

  // Sem secret configurado: aceita em dev, rejeita em producao
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      console.error('[InfinitePay] INFINITEPAY_WEBHOOK_SECRET nao configurado — rejeitando webhook em producao')
      return false
    }
    return true
  }

  if (!signatureHeader) return false

  // Remove prefixo "sha256=" se presente
  const receivedSig = signatureHeader.replace(/^sha256=/, '')

  const crypto = require('crypto') as typeof import('crypto')
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(rawPayload, 'utf8')
    .digest('hex')

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expectedSig, 'hex'),
      Buffer.from(receivedSig, 'hex')
    )
  } catch {
    return false
  }
}

export type InfinitePayWebhookEvent = {
  event: 'payment.approved' | 'payment.refused' | 'payment.refunded' | 'payment.chargeback'
  payment_id: string
  external_reference?: string
  amount: number   // em centavos
  status: string
  paid_at?: string
}

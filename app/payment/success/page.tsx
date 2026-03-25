import Link from 'next/link'
import { CheckCircle2, MessageSquare, Wallet, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Navbar } from '@/components/navbar'
import { getSession } from '@/lib/auth'
import { queryOne } from '@/lib/db'

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>
}) {
  const { ref } = await searchParams
  const user = await getSession()

  // ref = "listing_id:buyer_id" — busca a conversa aberta pelo webhook
  let conversationId: string | null = null
  let listingTitle: string | null = null

  if (ref) {
    const [listing_id] = ref.split(':')
    const conv = await queryOne<{ id: string; listing_title: string }>(
      `SELECT c.id, l.title as listing_title
       FROM conversations c
       JOIN listings l ON l.id = c.listing_id
       WHERE c.listing_id = $1
       ORDER BY c.created_at DESC LIMIT 1`,
      [listing_id]
    ).catch(() => null)

    if (conv) {
      conversationId = conv.id
      listingTitle = conv.listing_title
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {user && <Navbar user={user} />}

      <main className="flex items-center justify-center min-h-[80vh] px-4">
        <div className="w-full max-w-md text-center">
          {/* Success icon */}
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border-2 border-primary/40 bg-primary/10">
            <CheckCircle2 className="h-10 w-10 text-primary" />
          </div>

          <h1 className="text-2xl font-bold text-foreground mb-2">Pagamento Confirmado!</h1>
          <p className="text-muted-foreground text-sm mb-2">
            Seu pagamento via InfinitePay foi processado com sucesso.
          </p>
          {listingTitle && (
            <p className="text-sm font-medium text-foreground mb-6">
              Conta adquirida: <span className="text-primary">{listingTitle}</span>
            </p>
          )}

          {/* Steps */}
          <div className="mb-8 rounded-xl border border-border bg-card p-5 text-left space-y-4">
            <h2 className="text-sm font-semibold text-foreground mb-3">Proximos passos</h2>

            <div className="flex gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">1</div>
              <div>
                <p className="text-sm font-medium text-foreground">Entre no chat com o vendedor</p>
                <p className="text-xs text-muted-foreground">Solicite os dados da conta que voce comprou.</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground text-xs font-bold">2</div>
              <div>
                <p className="text-sm font-medium text-foreground">Verifique a conta recebida</p>
                <p className="text-xs text-muted-foreground">Confirme que o acesso e os dados estao corretos.</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground text-xs font-bold">3</div>
              <div>
                <p className="text-sm font-medium text-foreground">Protecao de 3 dias</p>
                <p className="text-xs text-muted-foreground">O vendedor so recebe o pagamento apos 3 dias. Se houver problemas, solicite reembolso.</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {conversationId ? (
              <Link href={`/chat?conv=${conversationId}`}>
                <Button className="w-full" size="lg">
                  <MessageSquare className="mr-2 h-4 w-4" />
                  Ir para o Chat
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <Link href="/chat">
                <Button className="w-full" size="lg">
                  <MessageSquare className="mr-2 h-4 w-4" />
                  Ir para o Chat
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            )}
            <Link href="/wallet">
              <Button variant="outline" className="w-full">
                <Wallet className="mr-2 h-4 w-4" />
                Ver minha Carteira
              </Button>
            </Link>
            <Link href="/marketplace" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Voltar ao Marketplace
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}

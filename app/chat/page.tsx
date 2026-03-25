'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Send, MessageSquare, Shield, X, LifeBuoy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Navbar } from '@/components/navbar'
import useSWR, { mutate } from 'swr'
import { cn } from '@/lib/utils'

const fetcher = (url: string) => fetch(url).then((r) => r.json())

interface Conversation {
  id: string
  type: string
  status: string
  other_name: string
  other_username: string
  other_avatar: string | null
  listing_title: string | null
  last_message: string | null
  last_message_at: string | null
  unread_count: number
}

interface Message {
  id: string
  sender_id: string
  content: string
  type: string
  created_at: string
  sender_name: string
}

interface CurrentUser {
  id: string
  display_name: string
  avatar_url: string | null
  role: string
}

export default function ChatPage() {
  const searchParams = useSearchParams()
  const [activeConvId, setActiveConvId] = useState<string | null>(searchParams.get('conv'))
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { data: meData } = useSWR<{ user: CurrentUser }>('/api/me', fetcher)
  const { data: convsData, mutate: mutateConvs } = useSWR<{ conversations: Conversation[] }>('/api/chat/conversations', fetcher, { refreshInterval: 5000 })
  const { data: msgsData, mutate: mutateMsgs } = useSWR<{ messages: Message[] }>(
    activeConvId ? `/api/chat/conversations/${activeConvId}/messages` : null,
    fetcher,
    { refreshInterval: 2000 }
  )

  const me = meData?.user
  const conversations = convsData?.conversations || []
  const messages = msgsData?.messages || []
  const activeConv = conversations.find((c) => c.id === activeConvId)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!message.trim() || !activeConvId || sending) return

    // Block external contact info
    const blocked = /(whatsapp|telegram|instagram|discord|@gmail|@hotmail|@yahoo|\+55|\(\d{2}\)|\d{9,})/i
    if (blocked.test(message)) {
      alert('Compartilhamento de contatos externos nao e permitido. Use apenas o chat da plataforma.')
      return
    }

    setSending(true)
    try {
      await fetch(`/api/chat/conversations/${activeConvId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: message }),
      })
      setMessage('')
      mutateMsgs()
      mutateConvs()
    } finally {
      setSending(false)
    }
  }

  if (!me) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">Carregando...</div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      <Navbar user={me as Parameters<typeof Navbar>[0]['user']} />

      <div className="flex flex-1 overflow-hidden">
        {/* Conversation list */}
        <aside className={cn(
          'border-r border-border flex flex-col bg-card',
          'w-full md:w-80 lg:w-96',
          activeConvId ? 'hidden md:flex' : 'flex'
        )}>
          <div className="border-b border-border p-4">
            <h2 className="font-semibold text-foreground">Conversas</h2>
          </div>

          {conversations.length === 0 ? (
            <div className="flex flex-1 items-center justify-center p-8 text-center">
              <div>
                <MessageSquare className="mx-auto mb-3 h-8 w-8 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">Nenhuma conversa ainda.</p>
                <p className="text-xs text-muted-foreground mt-1">Compre ou venda para iniciar um chat.</p>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setActiveConvId(conv.id)}
                  className={cn(
                    'w-full flex items-center gap-3 p-4 text-left border-b border-border transition-colors hover:bg-secondary',
                    activeConvId === conv.id && 'bg-secondary'
                  )}
                >
                  <div className="relative">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={conv.other_avatar || ''} />
                      <AvatarFallback className="bg-primary text-primary-foreground text-sm font-bold">
                        {conv.type === 'support' ? 'S' : conv.other_name?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    {conv.type === 'support' && (
                      <div className="absolute -bottom-0.5 -right-0.5 rounded-full bg-primary p-0.5">
                        <LifeBuoy className="h-2.5 w-2.5 text-primary-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-sm font-medium text-foreground">
                        {conv.type === 'support' ? 'Suporte 9Devs' : conv.other_name}
                      </span>
                      {conv.unread_count > 0 && (
                        <Badge className="h-5 min-w-5 rounded-full text-xs px-1.5 bg-primary text-primary-foreground">
                          {conv.unread_count}
                        </Badge>
                      )}
                    </div>
                    {conv.listing_title && (
                      <p className="text-xs text-muted-foreground truncate">{conv.listing_title}</p>
                    )}
                    {conv.last_message && (
                      <p className="text-xs text-muted-foreground truncate">{conv.last_message}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Open support chat */}
          <div className="border-t border-border p-4">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={async () => {
                const res = await fetch('/api/chat/support', { method: 'POST' })
                const { conversation } = await res.json()
                mutateConvs()
                setActiveConvId(conversation.id)
              }}
            >
              <LifeBuoy className="mr-2 h-4 w-4" />
              Abrir Chamado de Suporte
            </Button>
          </div>
        </aside>

        {/* Chat window */}
        {activeConvId && activeConv ? (
          <div className={cn('flex flex-1 flex-col', activeConvId ? 'flex' : 'hidden md:flex')}>
            {/* Chat header */}
            <div className="border-b border-border p-4 flex items-center justify-between bg-card">
              <div className="flex items-center gap-3">
                <button className="md:hidden mr-1" onClick={() => setActiveConvId(null)}>
                  <X className="h-5 w-5 text-muted-foreground" />
                </button>
                <Avatar className="h-9 w-9">
                  <AvatarImage src={activeConv.other_avatar || ''} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-sm font-bold">
                    {activeConv.type === 'support' ? 'S' : activeConv.other_name?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {activeConv.type === 'support' ? 'Suporte 9Devs' : activeConv.other_name}
                  </p>
                  {activeConv.listing_title && (
                    <p className="text-xs text-muted-foreground">{activeConv.listing_title}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs">
                  <Shield className="mr-1 h-3 w-3" />
                  Chat Protegido
                </Badge>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-sm text-muted-foreground">Nenhuma mensagem ainda.</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Lembre-se: a entrega deve ser feita apenas pelo chat da plataforma.
                  </p>
                </div>
              )}
              {messages.map((msg) => {
                const isMe = msg.sender_id === me.id
                const isSystem = msg.type === 'system'
                if (isSystem) {
                  return (
                    <div key={msg.id} className="text-center">
                      <span className="text-xs text-muted-foreground bg-secondary px-3 py-1 rounded-full">
                        {msg.content}
                      </span>
                    </div>
                  )
                }
                return (
                  <div key={msg.id} className={cn('flex gap-2 max-w-[80%]', isMe ? 'ml-auto flex-row-reverse' : '')}>
                    {!isMe && (
                      <Avatar className="h-7 w-7 shrink-0 mt-1">
                        <AvatarFallback className="bg-secondary text-foreground text-xs">
                          {msg.sender_name?.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div>
                      <div className={cn(
                        'rounded-2xl px-4 py-2 text-sm',
                        isMe
                          ? 'bg-primary text-primary-foreground rounded-tr-sm'
                          : 'bg-card border border-border text-foreground rounded-tl-sm'
                      )}>
                        {msg.content}
                      </div>
                      <p className={cn('text-xs text-muted-foreground mt-1', isMe ? 'text-right' : '')}>
                        {new Date(msg.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                )
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Message input */}
            <div className="border-t border-border p-4 bg-card">
              <form onSubmit={sendMessage} className="flex gap-2">
                <Input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Digite sua mensagem..."
                  className="flex-1"
                  disabled={sending}
                />
                <Button type="submit" size="icon" disabled={!message.trim() || sending}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
              <p className="mt-2 text-xs text-muted-foreground text-center">
                Proibido compartilhar contatos externos. Entregue apenas pelo chat.
              </p>
            </div>
          </div>
        ) : (
          <div className="hidden md:flex flex-1 items-center justify-center">
            <div className="text-center">
              <MessageSquare className="mx-auto mb-3 h-12 w-12 text-muted-foreground/20" />
              <p className="text-muted-foreground">Selecione uma conversa para comecar</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

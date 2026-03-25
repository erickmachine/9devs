'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { LifeBuoy, MessageSquare, CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const fetcher = (url: string) => fetch(url).then((r) => r.json())

interface SupportConv {
  id: string
  status: string
  user_name: string
  user_email: string
  last_message: string | null
  last_message_at: string | null
  unread_count: number
  created_at: string
}

interface Message {
  id: string
  sender_id: string
  content: string
  type: string
  created_at: string
  sender_name: string
}

export default function AdminSupportPage() {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)

  const { data: convsData, mutate: mutateConvs } = useSWR<{ conversations: SupportConv[] }>(
    '/api/admin/support',
    fetcher,
    { refreshInterval: 5000 }
  )

  const { data: msgsData, mutate: mutateMsgs } = useSWR<{ messages: Message[] }>(
    activeId ? `/api/chat/conversations/${activeId}/messages` : null,
    fetcher,
    { refreshInterval: 3000 }
  )

  const { data: meData } = useSWR<{ user: { id: string } }>('/api/me', fetcher)

  const convs = convsData?.conversations || []
  const messages = msgsData?.messages || []
  const activeConv = convs.find((c) => c.id === activeId)
  const me = meData?.user

  async function sendReply(e: React.FormEvent) {
    e.preventDefault()
    if (!reply.trim() || !activeId || sending) return
    setSending(true)
    await fetch(`/api/chat/conversations/${activeId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: reply }),
    })
    setReply('')
    setSending(false)
    mutateMsgs()
    mutateConvs()
  }

  async function closeConv(id: string) {
    await fetch(`/api/admin/support/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'closed' }),
    })
    mutateConvs()
    if (activeId === id) setActiveId(null)
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-foreground">Chamados de Suporte</h2>

      <div className="flex gap-4 h-[600px] rounded-xl border border-border bg-card overflow-hidden">
        {/* List */}
        <div className="w-72 border-r border-border flex flex-col shrink-0">
          <div className="border-b border-border px-4 py-3 flex items-center gap-2">
            <LifeBuoy className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-foreground">Abertos ({convs.length})</span>
          </div>
          <div className="flex-1 overflow-y-auto">
            {convs.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2 text-center p-4">
                <CheckCircle className="h-8 w-8 text-primary/30" />
                <p className="text-sm text-muted-foreground">Nenhum chamado aberto.</p>
              </div>
            ) : (
              convs.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActiveId(c.id)}
                  className={cn(
                    'w-full p-4 text-left border-b border-border hover:bg-secondary/50 transition-colors',
                    activeId === c.id && 'bg-secondary'
                  )}
                >
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-sm font-medium text-foreground truncate">{c.user_name}</span>
                    {c.unread_count > 0 && (
                      <Badge className="h-5 min-w-5 text-xs px-1.5 bg-primary text-primary-foreground rounded-full">
                        {c.unread_count}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{c.last_message || 'Chamado aberto'}</p>
                  <Badge
                    variant="secondary"
                    className={cn('mt-1 text-xs', c.status === 'closed' ? 'opacity-50' : '')}
                  >
                    {c.status === 'open' ? 'Aberto' : 'Fechado'}
                  </Badge>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Chat panel */}
        {activeId && activeConv ? (
          <div className="flex flex-1 flex-col min-w-0">
            <div className="border-b border-border px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">{activeConv.user_name}</p>
                <p className="text-xs text-muted-foreground">{activeConv.user_email}</p>
              </div>
              {activeConv.status === 'open' && (
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => closeConv(activeId)}>
                  <CheckCircle className="mr-1 h-3 w-3" />
                  Fechar chamado
                </Button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg) => {
                const isMe = me && msg.sender_id === me.id
                if (msg.type === 'system') return (
                  <div key={msg.id} className="text-center">
                    <span className="text-xs text-muted-foreground bg-secondary px-3 py-1 rounded-full">{msg.content}</span>
                  </div>
                )
                return (
                  <div key={msg.id} className={cn('flex gap-2 max-w-[80%]', isMe ? 'ml-auto flex-row-reverse' : '')}>
                    <div>
                      <div className={cn(
                        'rounded-2xl px-3 py-2 text-sm',
                        isMe
                          ? 'bg-primary text-primary-foreground rounded-tr-sm'
                          : 'bg-secondary border border-border text-foreground rounded-tl-sm'
                      )}>
                        {!isMe && <p className="text-xs font-semibold text-primary mb-0.5">{msg.sender_name}</p>}
                        {msg.content}
                      </div>
                      <p className={cn('text-xs text-muted-foreground mt-1', isMe ? 'text-right' : '')}>
                        {new Date(msg.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>

            {activeConv.status === 'open' && (
              <div className="border-t border-border p-3">
                <form onSubmit={sendReply} className="flex gap-2">
                  <input
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Responder..."
                    disabled={sending}
                    className="flex-1 rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                  <Button type="submit" size="sm" disabled={!reply.trim() || sending}>
                    <MessageSquare className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center text-muted-foreground">
            <p className="text-sm">Selecione um chamado para responder</p>
          </div>
        )}
      </div>
    </div>
  )
}

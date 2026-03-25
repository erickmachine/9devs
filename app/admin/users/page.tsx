'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import {
  Search, Shield, CheckCircle, XCircle, MoreHorizontal,
  ChevronLeft, ChevronRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const fetcher = (url: string) => fetch(url).then((r) => r.json())

interface AdminUser {
  id: string
  username: string
  display_name: string
  email: string
  role: string
  is_verified: boolean
  doc_verified: boolean
  trust_seal: boolean
  total_sales: number
  total_purchases: number
  balance: number
  created_at: string
}

export default function AdminUsersPage() {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const { data, mutate } = useSWR<{ users: AdminUser[]; total: number }>(
    `/api/admin/users?search=${encodeURIComponent(search)}&page=${page}`,
    fetcher
  )

  const users = data?.users || []
  const total = data?.total || 0
  const totalPages = Math.ceil(total / 20)

  async function updateRole(userId: string, role: string) {
    await fetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    })
    mutate()
  }

  async function toggleSeal(userId: string, current: boolean) {
    await fetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trust_seal: !current }),
    })
    mutate()
  }

  async function toggleDocVerified(userId: string, current: boolean) {
    await fetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ doc_verified: !current }),
    })
    mutate()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-foreground">Gerenciar Usuarios</h2>
        <span className="text-sm text-muted-foreground">{total} no total</span>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por nome, email ou @usuario..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="pl-9"
        />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Usuario</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Email</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Role</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Selos</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Vendas</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Saldo</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Cadastro</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, i) => (
                <tr key={u.id} className={`${i > 0 ? 'border-t border-border' : ''} hover:bg-secondary/30`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                          {u.display_name?.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium text-foreground">{u.display_name}</p>
                        <p className="text-xs text-muted-foreground">@{u.username}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{u.email}</td>
                  <td className="px-4 py-3">
                    <Badge variant={u.role === 'admin' ? 'default' : 'secondary'} className="text-xs">
                      {u.role}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      {u.trust_seal && (
                        <span title="Selo Confiavel">
                          <Shield className="h-3.5 w-3.5 text-primary" />
                        </span>
                      )}
                      {u.doc_verified && (
                        <span title="Doc Verificado">
                          <CheckCircle className="h-3.5 w-3.5 text-blue-400" />
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-sm font-mono text-foreground">{u.total_sales}</td>
                  <td className="px-4 py-3 text-right text-sm font-mono text-primary">
                    R$ {Number(u.balance).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {new Date(u.created_at).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="px-4 py-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => toggleSeal(u.id, u.trust_seal)}>
                          <Shield className="mr-2 h-4 w-4" />
                          {u.trust_seal ? 'Remover Selo' : 'Dar Selo Confiavel'}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toggleDocVerified(u.id, u.doc_verified)}>
                          <CheckCircle className="mr-2 h-4 w-4" />
                          {u.doc_verified ? 'Remover verificacao doc' : 'Verificar documento'}
                        </DropdownMenuItem>
                        {u.role !== 'admin' && (
                          <DropdownMenuItem onClick={() => updateRole(u.id, 'moderator')}>
                            Tornar Moderador
                          </DropdownMenuItem>
                        )}
                        {u.role === 'moderator' && (
                          <DropdownMenuItem onClick={() => updateRole(u.id, 'user')}>
                            Remover Moderador
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => updateRole(u.id, 'banned')}
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Banir usuario
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3">
            <span className="text-xs text-muted-foreground">
              Pagina {page} de {totalPages}
            </span>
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
    </div>
  )
}

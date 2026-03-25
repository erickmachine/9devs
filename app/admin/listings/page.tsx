'use client'

import { useState } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import {
  Search, MoreHorizontal, Eye, EyeOff, Trash2,
  ChevronLeft, ChevronRight, Star,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const fetcher = (url: string) => fetch(url).then((r) => r.json())

interface AdminListing {
  id: string
  title: string
  price: number
  status: string
  featured: boolean
  view_count: number
  seller_name: string
  category_name: string
  created_at: string
}

export default function AdminListingsPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const { data, mutate } = useSWR<{ listings: AdminListing[]; total: number }>(
    `/api/admin/listings?search=${encodeURIComponent(search)}&page=${page}`,
    fetcher
  )

  const listings = data?.listings || []
  const total = data?.total || 0
  const totalPages = Math.ceil(total / 20)

  async function updateListing(id: string, patch: Record<string, unknown>) {
    await fetch(`/api/admin/listings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    })
    mutate()
  }

  const statusColor: Record<string, string> = {
    active: 'text-primary border-primary/30 bg-primary/10',
    sold: 'text-blue-400 border-blue-400/30 bg-blue-400/10',
    paused: 'text-yellow-500 border-yellow-500/30 bg-yellow-500/10',
    removed: 'text-destructive border-destructive/30 bg-destructive/10',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-foreground">Gerenciar Anuncios</h2>
        <span className="text-sm text-muted-foreground">{total} no total</span>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por titulo ou vendedor..."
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
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Anuncio</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Categoria</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Vendedor</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Status</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Preco</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Views</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Criado</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {listings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-sm text-muted-foreground">
                    Nenhum anuncio encontrado.
                  </td>
                </tr>
              ) : listings.map((l, i) => (
                <tr key={l.id} className={`${i > 0 ? 'border-t border-border' : ''} hover:bg-secondary/30`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 max-w-[200px]">
                      {l.featured && <Star className="h-3.5 w-3.5 shrink-0 fill-yellow-500 text-yellow-500" />}
                      <Link href={`/listings/${l.id}`} className="text-sm font-medium text-foreground hover:text-primary truncate">
                        {l.title}
                      </Link>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="secondary" className="text-xs">{l.category_name}</Badge>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{l.seller_name}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${statusColor[l.status] || ''}`}>
                      {l.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-sm font-mono text-primary">
                    R$ {Number(l.price).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right text-sm text-muted-foreground">{l.view_count}</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {new Date(l.created_at).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="px-4 py-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => updateListing(l.id, { featured: !l.featured })}>
                          <Star className="mr-2 h-4 w-4" />
                          {l.featured ? 'Remover destaque' : 'Destacar anuncio'}
                        </DropdownMenuItem>
                        {l.status === 'active' ? (
                          <DropdownMenuItem onClick={() => updateListing(l.id, { status: 'paused' })}>
                            <EyeOff className="mr-2 h-4 w-4" />
                            Pausar anuncio
                          </DropdownMenuItem>
                        ) : l.status === 'paused' ? (
                          <DropdownMenuItem onClick={() => updateListing(l.id, { status: 'active' })}>
                            <Eye className="mr-2 h-4 w-4" />
                            Reativar anuncio
                          </DropdownMenuItem>
                        ) : null}
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => updateListing(l.id, { status: 'removed' })}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Remover anuncio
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
    </div>
  )
}

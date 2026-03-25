'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import useSWR from 'swr'

const schema = z.object({
  title: z.string().min(10, 'Titulo deve ter pelo menos 10 caracteres').max(200),
  description: z.string().min(20, 'Descricao deve ter pelo menos 20 caracteres'),
  price: z.string().refine((v) => parseFloat(v) > 0, 'Preco deve ser maior que 0'),
  category_id: z.string().min(1, 'Selecione uma categoria'),
  original_email_included: z.boolean().default(false),
  is_original_owner: z.boolean().default(false),
})

type FormData = z.infer<typeof schema>

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function NewListingPage() {
  const router = useRouter()
  const [serverError, setServerError] = useState('')
  const [images, setImages] = useState<string[]>([])

  const { data: categoriesData } = useSWR('/api/categories', fetcher)
  const categories = categoriesData?.categories || []

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { original_email_included: false, is_original_owner: false },
  })

  const emailIncluded = watch('original_email_included')
  const isOriginalOwner = watch('is_original_owner')

  async function onSubmit(data: FormData) {
    setServerError('')
    try {
      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, images }),
      })
      const json = await res.json()
      if (!res.ok) {
        setServerError(json.error || 'Erro ao criar anuncio')
        return
      }
      router.push(`/listings/${json.listing.id}`)
    } catch {
      setServerError('Erro de conexao. Tente novamente.')
    }
  }

  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Criar Anuncio</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Anuncie sua conta de jogo e alcance milhares de compradores.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Categoria */}
          <div className="space-y-2">
            <Label>Categoria *</Label>
            <Select onValueChange={(v) => setValue('category_id', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o jogo ou categoria" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat: { id: number; name: string; type: string }) => (
                  <SelectItem key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category_id && <p className="text-xs text-destructive">{errors.category_id.message}</p>}
          </div>

          {/* Titulo */}
          <div className="space-y-2">
            <Label htmlFor="title">Titulo do anuncio *</Label>
            <Input
              id="title"
              placeholder="Ex: Conta Valorant Imortal 3 com skines raras"
              {...register('title')}
            />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          {/* Descricao */}
          <div className="space-y-2">
            <Label htmlFor="description">Descricao *</Label>
            <Textarea
              id="description"
              rows={6}
              placeholder="Descreva detalhadamente a conta: nivel, personagens, itens, rank, historico, etc."
              {...register('description')}
            />
            {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
          </div>

          {/* Preco */}
          <div className="space-y-2">
            <Label htmlFor="price">Preco (R$) *</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">R$</span>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                placeholder="0,00"
                className="pl-9"
                {...register('price')}
              />
            </div>
            {errors.price && <p className="text-xs text-destructive">{errors.price.message}</p>}
            <p className="text-xs text-muted-foreground">
              A plataforma retira ate 6% de taxa. Voce recebera o valor apos 3 dias da venda.
            </p>
          </div>

          {/* Procedencia */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-foreground">Procedencia da Conta</h3>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">Email de criacao incluso</p>
                <p className="text-xs text-muted-foreground">A conta inclui o email original de registro</p>
              </div>
              <Switch
                checked={emailIncluded}
                onCheckedChange={(v) => setValue('original_email_included', v)}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">Sou o dono original</p>
                <p className="text-xs text-muted-foreground">Voce criou esta conta (nao e revendedor)</p>
              </div>
              <Switch
                checked={isOriginalOwner}
                onCheckedChange={(v) => setValue('is_original_owner', v)}
              />
            </div>
          </div>

          {/* URLs de imagens */}
          <div className="space-y-2">
            <Label>Imagens (URLs)</Label>
            <div className="flex gap-2">
              <Input
                placeholder="https://exemplo.com/screenshot.png"
                id="img-input"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const input = document.getElementById('img-input') as HTMLInputElement
                  if (input.value && images.length < 5) {
                    setImages([...images, input.value])
                    input.value = ''
                  }
                }}
              >
                <Upload className="h-4 w-4" />
              </Button>
            </div>
            {images.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {images.map((img, i) => (
                  <div key={i} className="relative group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt="" className="h-16 w-24 rounded object-cover border border-border" />
                    <button
                      type="button"
                      onClick={() => setImages(images.filter((_, j) => j !== i))}
                      className="absolute -top-1 -right-1 rounded-full bg-destructive p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-3 w-3 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground">Maximo 5 imagens. Adicione screenshots do perfil, rank, inventario, etc.</p>
          </div>

          {serverError && (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {serverError}
            </div>
          )}

          <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Publicando anuncio...
              </>
            ) : (
              'Publicar Anuncio'
            )}
          </Button>
        </form>
      </div>
    </div>
  )
}

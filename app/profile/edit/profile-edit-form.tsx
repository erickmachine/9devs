'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { User, Camera, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

interface ProfileFormProps {
  user: {
    id: string
    username: string
    email: string
    display_name: string
    avatar_url: string | null
    bio: string | null
  }
}

export function ProfileEditForm({ user }: ProfileFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    display_name: user.display_name || '',
    bio: user.bio || '',
    avatar_url: user.avatar_url || '',
  })

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Erro ao atualizar perfil.')
      } else {
        router.refresh()
        router.push(`/profile/${user.username}`)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Avatar preview */}
      <div className="flex items-center gap-4">
        <Avatar className="h-20 w-20">
          <AvatarImage src={form.avatar_url} alt={form.display_name} />
          <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold">
            {form.display_name?.charAt(0).toUpperCase() || <User className="h-8 w-8" />}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <Label htmlFor="avatar_url" className="text-sm text-muted-foreground">
            URL do Avatar
          </Label>
          <div className="mt-1 flex items-center gap-2">
            <Camera className="h-4 w-4 text-muted-foreground shrink-0" />
            <Input
              id="avatar_url"
              name="avatar_url"
              value={form.avatar_url}
              onChange={handleChange}
              placeholder="https://..."
              className="h-8 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Display Name */}
      <div className="space-y-1.5">
        <Label htmlFor="display_name">Nome de exibicao</Label>
        <Input
          id="display_name"
          name="display_name"
          value={form.display_name}
          onChange={handleChange}
          required
          maxLength={100}
        />
      </div>

      {/* Username — read only */}
      <div className="space-y-1.5">
        <Label className="text-muted-foreground">Nome de usuario (nao editavel)</Label>
        <Input value={`@${user.username}`} readOnly disabled className="opacity-50" />
      </div>

      {/* Email — read only */}
      <div className="space-y-1.5">
        <Label className="text-muted-foreground">Email (nao editavel)</Label>
        <Input value={user.email} readOnly disabled className="opacity-50" />
      </div>

      {/* Bio */}
      <div className="space-y-1.5">
        <Label htmlFor="bio">Bio</Label>
        <Textarea
          id="bio"
          name="bio"
          value={form.bio}
          onChange={handleChange}
          placeholder="Conte um pouco sobre voce..."
          rows={4}
          maxLength={500}
          className="resize-none"
        />
        <p className="text-xs text-muted-foreground text-right">{form.bio.length}/500</p>
      </div>

      {error && (
        <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-2">{error}</p>
      )}

      <Button type="submit" disabled={loading} className="w-full sm:w-auto">
        {loading ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
        ) : (
          <Save className="mr-2 h-4 w-4" />
        )}
        Salvar Alteracoes
      </Button>
    </form>
  )
}

import { redirect } from 'next/navigation'
import { User } from 'lucide-react'
import { Navbar } from '@/components/navbar'
import { getSession } from '@/lib/auth'
import { ProfileEditForm } from './profile-edit-form'

export default async function ProfileEditPage() {
  const user = await getSession()
  if (!user) redirect('/login')

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />
      <main className="mx-auto max-w-xl px-4 py-8">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <User className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Editar Perfil</h1>
            <p className="text-sm text-muted-foreground">Atualize suas informacoes publicas</p>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-6">
          <ProfileEditForm user={user} />
        </div>
      </main>
    </div>
  )
}

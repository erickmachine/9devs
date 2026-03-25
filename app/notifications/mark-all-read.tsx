'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

export function MarkAllRead() {
  const router = useRouter()

  async function handle() {
    await fetch('/api/notifications', { method: 'PATCH' })
    router.refresh()
  }

  return (
    <Button variant="secondary" size="sm" onClick={handle}>
      Marcar tudo como lido
    </Button>
  )
}

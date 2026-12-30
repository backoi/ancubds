'use client'
import { useState } from 'react'
import { Share2 } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

export function ShareButton({ title }: { title: string }) {
  const [nhan, setNhan] = useState<string | null>(null)

  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 hover:underline"
      onClick={async () => {
        const url = window.location.href
        if (navigator.share) {
          try { await navigator.share({ title, url }); return } catch {  }
        }
        try {
          await navigator.clipboard.writeText(url)
          setNhan('Đã chép liên kết')
        } catch {
          setNhan(url)
        }
        setTimeout(() => setNhan(null), 2500)
      }}
    >
      <Share2 size={CO_ICON.vua} strokeWidth={NET_ICON} aria-hidden="true" />
      {nhan ?? 'Chia sẻ'}
    </button>
  )
}

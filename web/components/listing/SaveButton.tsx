'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Heart } from 'lucide-react'
import { NET_ICON } from '@/components/ui/icon'
import { baoTinKhongCon } from './tin-khong-con'

export function SaveButton({
  listingId,
  initialSaved,
  coNhan = false,
}: {
  listingId: string
  initialSaved: boolean
  coNhan?: boolean
}) {
  const [saved, setSaved] = useState(initialSaved)
  const [pending, start] = useTransition()
  const router = useRouter()

  return (
    <button
      type="button"
      aria-label={saved ? 'Bỏ lưu tin' : 'Lưu tin'}
      aria-pressed={saved}
      title={saved ? 'Bỏ lưu tin' : 'Lưu tin'}
      disabled={pending}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        const next = !saved
        setSaved(next)
        start(async () => {
          const res = await fetch('/api/da-luu', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ listingId, saved: next }),
          })
          if (res.status === 401) {
            setSaved(!next)
            router.push('/dang-nhap?tiep=' + encodeURIComponent(location.pathname))
            return
          }
          if (res.status === 404) { setSaved(!next); baoTinKhongCon(); return }
          router.refresh()
        })
      }}
      className={coNhan
        ? 'inline-flex items-center gap-1.5 transition-colors hover:underline'
        : 'grid h-9 w-9 place-items-center rounded-full border transition-colors'}
      style={coNhan
        ? { color: saved ? 'var(--accent)' : 'inherit' }
        : {
            borderColor: saved ? 'var(--accent)' : 'var(--border-strong)',
            background: saved ? 'var(--accent-soft)' : 'transparent',
            color: saved ? 'var(--accent)' : 'var(--text-subtle)',
          }}
    >
      <Heart
        size={coNhan ? '1.0625rem' : '1.125rem'}
        strokeWidth={NET_ICON}
        fill={saved ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
      {coNhan && (saved ? 'Đã lưu' : 'Lưu tin')}
    </button>
  )
}

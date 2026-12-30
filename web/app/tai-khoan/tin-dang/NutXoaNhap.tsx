'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

export function NutXoaNhap() {
  const [hoiLai, setHoiLai] = useState(false)
  const [pending, start] = useTransition()
  const router = useRouter()

  if (!hoiLai) {
    return (
      <button type="button" onClick={() => setHoiLai(true)} className="btn btn-sm btn-ghost">
        Bỏ nháp
      </button>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <button
        type="button"
        disabled={pending}
        className="btn btn-sm"
        style={{ background: 'var(--danger)', color: '#fff' }}
        onClick={() => start(async () => {
          await fetch('/api/nhap-tin', { method: 'DELETE' }).catch(() => {})
          setHoiLai(false)
          router.refresh()
        })}
      >
        {pending ? 'Đang bỏ…' : 'Bỏ hẳn'}
      </button>
      <button type="button" onClick={() => setHoiLai(false)} className="btn btn-sm btn-ghost">Thôi</button>
    </span>
  )
}

'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { doiDongY } from './actions'

export function ToggleDongY({ ma, batDau }: { ma: string; batDau: boolean }) {
  const [bat, setBat] = useState(batDau)
  const [pending, start] = useTransition()
  const router = useRouter()

  return (
    <button
      type="button" role="switch" aria-checked={bat} disabled={pending}
      aria-label={bat ? 'Rút lại đồng ý' : 'Đồng ý'}
      onClick={() => {
        const moi = !bat
        setBat(moi)
        start(async () => {
          const r = await doiDongY(ma, moi)
          if (!r.ok) setBat(!moi)
          router.refresh()
        })
      }}
      className="relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60"
      style={{ background: bat ? 'var(--verified)' : 'var(--border-strong)' }}
    >
      <span className="absolute top-[3px] h-[1.375rem] w-[1.375rem] rounded-full bg-white transition-transform"
            style={{ left: 3, transform: bat ? 'translateX(1.25rem)' : 'none', boxShadow: '0 1px 3px rgba(0,0,0,.25)' }} />
    </button>
  )
}

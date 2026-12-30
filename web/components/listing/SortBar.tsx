'use client'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { SORT_OPTIONS } from '@/lib/domain/taxonomy'

export function SortBar({ total }: { total: number }) {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const current = sp.get('sap-xep') ?? 'RELEVANT'

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-base" style={{ color: 'var(--text-muted)' }}>
        <strong style={{ color: 'var(--text)' }}>{total.toLocaleString('vi-VN')}</strong> tin đăng
      </p>
      <label className="flex items-center gap-2 text-base">
        <span style={{ color: 'var(--text-muted)' }}>Sắp xếp</span>
        <select
          className="select w-auto text-base"
          value={current}
          onChange={(e) => {
            const p = new URLSearchParams(sp.toString())
            p.delete('trang')
            if (e.target.value === 'RELEVANT') p.delete('sap-xep')
            else p.set('sap-xep', e.target.value)
            router.push(`${pathname}${p.toString() ? `?${p}` : ''}`, { scroll: false })
          }}
        >
          {SORT_OPTIONS.map((s) => <option key={s.code} value={s.code}>{s.label}</option>)}
        </select>
      </label>
    </div>
  )
}

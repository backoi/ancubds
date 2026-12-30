'use client'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { LEGAL_STATUS } from '@/lib/domain/status'

const OPEN_STATUSES = ['SUBMITTED', 'AUTO_CHECKING', 'MANUAL_REVIEW', 'INFO_REQUESTED', 'ESCALATED']

export function QueueFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const tuKhoaUrl = sp.get('q') ?? ''
  const [q, setQ] = useState(tuKhoaUrl)

  const toggle = (key: string) => {
    const p = new URLSearchParams(sp.toString())
    if (p.get(key) === '1') p.delete(key)
    else p.set(key, '1')
    router.push(`${pathname}${p.toString() ? `?${p}` : ''}`)
  }

  const setStatus = (v: string) => {
    const p = new URLSearchParams(sp.toString())
    if (!v) p.delete('trang-thai')
    else p.set('trang-thai', v)
    router.push(`${pathname}${p.toString() ? `?${p}` : ''}`)
  }

  const active = (key: string) => sp.get(key) === '1'

  return (
    <div className="card flex flex-wrap items-center gap-2 p-3">
      <form
        className="flex min-w-[13.75rem] flex-1 gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const p = new URLSearchParams(sp.toString())
          if (q.trim()) p.set('q', q.trim()); else p.delete('q')
          router.push(`${pathname}${p.toString() ? `?${p}` : ''}`)
        }}
      >
        <input
          key={tuKhoaUrl}
          value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Mã tài sản, địa chỉ, quận…"
          aria-label="Tìm trong hàng đợi"
          className="input text-base"
        />
        <button type="submit" className="btn btn-sm btn-primary">Tìm</button>
      </form>

      <select className="select w-auto text-base"
              value={OPEN_STATUSES.includes(sp.get('trang-thai') ?? '') ? sp.get('trang-thai')! : ''}
              onChange={(e) => setStatus(e.target.value)}>
        <option value="">Mọi trạng thái đang mở</option>
        {OPEN_STATUSES.map((s) => (
          <option key={s} value={s}>{LEGAL_STATUS[s]?.label ?? s}</option>
        ))}
      </select>

      {([['moi', 'Mới nộp'], ['qua-han', 'Chỉ quá hạn'], ['uu-tien', 'Ưu tiên cao'], ['cua-toi', 'Của tôi']] as const).map(([key, label]) => (
        <button
          key={key}
          onClick={() => toggle(key)}
          aria-pressed={active(key)}
          className="rounded-full border px-3 py-1.5 text-body font-semibold transition-colors"
          style={{
            borderColor: active(key) ? 'var(--primary)' : 'var(--border-strong)',
            background: active(key) ? 'var(--primary-soft)' : 'transparent',
            color: active(key) ? 'var(--primary-text)' : 'var(--text-muted)',
          }}
        >
          {label}
        </button>
      ))}

      {[...sp.keys()].length > 0 && (
        <button onClick={() => router.push(pathname)} className="btn btn-sm btn-ghost">Xoá bộ lọc</button>
      )}
    </div>
  )
}

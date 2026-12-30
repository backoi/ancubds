'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { Search } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

const TRANG_DA_CO_O_TIM = ['/', '/tim-kiem']

export function HeaderSearch() {
  const router = useRouter()
  const pathname = usePathname()
  const [q, setQ] = useState('')

  if (TRANG_DA_CO_O_TIM.includes(pathname)) return null

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!q.trim()) return
        router.push(`/tim-kiem?q=${encodeURIComponent(q.trim())}`)
      }}
      className="relative"
      role="search"
    >
      <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
        <Search size={CO_ICON.vua} strokeWidth={NET_ICON} aria-hidden="true" />
      </span>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Tìm nhà đất, ví dụ: căn hộ 2PN Cầu Giấy dưới 4 tỷ"
        aria-label="Tìm kiếm bất động sản"
        className="input w-44 !pl-9 text-meta xl:w-60"
      />
    </form>
  )
}

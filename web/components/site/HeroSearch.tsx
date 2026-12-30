'use client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { PRICE_BANDS_RENT, PRICE_BANDS_SALE, propertyTypesFor } from '@/lib/domain/taxonomy'
import { ChevronDown, ListFilter, Loader2, Search } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

type Tab = 'SALE' | 'RENT' | 'PROJECT'

const TABS: { code: Tab; label: string }[] = [
  { code: 'SALE', label: 'Mua bán' },
  { code: 'RENT', label: 'Cho thuê' },
  { code: 'PROJECT', label: 'Dự án' },
]

const PLACEHOLDERS: Record<Tab, string> = {
  SALE: 'Nhà riêng Cầu Giấy dưới 5 tỷ',
  RENT: 'Căn hộ 2 phòng ngủ Thanh Xuân',
  PROJECT: 'Đông Thành Green City',
}

export function HeroSearch({ districts }: { districts: { id: string; name: string; slug: string }[] }) {
  const router = useRouter()
  const [dangDi, start] = useTransition()
  const [tab, setTab] = useState<Tab>('SALE')
  const [q, setQ] = useState('')
  const [district, setDistrict] = useState('')
  const [ptype, setPtype] = useState('')
  const [band, setBand] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  const isProject = tab === 'PROJECT'
  const tx = tab === 'RENT' ? 'RENT' : 'SALE'
  const bands = tx === 'SALE' ? PRICE_BANDS_SALE : PRICE_BANDS_RENT
  const types = propertyTypesFor(tx)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())

    if (isProject) {
      di(params.toString() ? `/du-an?${params}` : '/du-an')
      return
    }
    if (q.trim() && !district && !ptype && !band) {
      di(`/tim-kiem?q=${encodeURIComponent(q.trim())}${tx === 'RENT' ? '&tx=RENT' : ''}`)
      return
    }
    if (district) params.set('phuong', district)
    if (ptype) params.set('loai', ptype)
    if (band) params.set('gia', band)
    const base = tx === 'SALE' ? '/nha-dat-ban' : '/nha-dat-cho-thue'
    di(params.toString() ? `${base}?${params}` : base)
  }

  const di = (duong: string) => start(() => router.push(duong))

  const reset = (next: Tab) => {
    setTab(next); setBand(''); setPtype(''); setDistrict('')
  }

  return (
    <div
      className="w-full rounded-[var(--radius-lg)] border p-3 sm:p-4"
      style={{
        background: 'rgba(10,22,42,.62)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderColor: 'rgba(255,255,255,.18)',
        boxShadow: '0 12px 40px rgba(6,16,32,.3)',
      }}
    >
      <div role="tablist" className="flex justify-center gap-1">
        {TABS.map((t) => {
          const on = tab === t.code
          return (
            <button
              key={t.code}
              role="tab"
              aria-selected={on}
              onClick={() => reset(t.code)}
              className="relative px-4 py-2 text-body font-bold transition-colors sm:px-6"
              style={{ color: on ? '#fff' : 'rgba(255,255,255,.66)' }}
            >
              {t.label}
              <span
                aria-hidden
                className="absolute inset-x-2 -bottom-px h-[2.5px] rounded-full transition-opacity"
                style={{ background: '#fff', opacity: on ? 1 : 0 }}
              />
            </button>
          )
        })}
      </div>
      <div aria-hidden className="mb-3 h-px" style={{ background: 'rgba(255,255,255,.2)' }} />

      <form onSubmit={submit}>
        <div className="flex flex-col gap-2 rounded-[var(--radius)] p-1.5 sm:flex-row sm:items-center"
             style={{ background: '#fff' }}>
          <span className="hidden pl-2.5 sm:block" aria-hidden>
            <Search size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
          </span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={PLACEHOLDERS[tab]}
            aria-label="Từ khoá tìm kiếm"
            className="min-w-0 flex-1 bg-transparent px-2.5 py-2.5 text-base"
            style={{ color: '#10203a' }}
          />
          <button type="submit" disabled={dangDi} className="btn btn-primary h-11 shrink-0 px-7 text-base">
            {dangDi && <Loader2 size={CO_ICON.vua} strokeWidth={NET_ICON} className="animate-spin" aria-hidden="true" />}
            {dangDi ? 'Đang tìm…' : 'Tìm kiếm'}
          </button>
        </div>

        {!isProject && (
          <>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className="mt-2.5 flex items-center gap-1.5 px-1 text-meta font-semibold transition-colors"
              style={{ color: 'rgba(255,255,255,.88)' }}
            >
              <ListFilter size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
              Lọc nhanh theo khu vực, loại hình, giá
              <ChevronDown
                size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true"
                className="transition-transform duration-200"
                style={{ transform: showFilters ? 'rotate(180deg)' : 'none' }}
              />
            </button>

            {showFilters && (
              <div className="hien-xuong mt-2 grid gap-2 sm:grid-cols-3">
                <select className="select" value={district} onChange={(e) => setDistrict(e.target.value)} aria-label="Phường, xã">
                  <option value="">Toàn thành phố Hà Nội</option>
                  {districts.map((d) => <option key={d.id} value={d.slug}>{d.name}</option>)}
                </select>
                <select className="select" value={ptype} onChange={(e) => setPtype(e.target.value)} aria-label="Loại hình">
                  <option value="">Tất cả loại hình</option>
                  {types.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}
                </select>
                <select className="select" value={band} onChange={(e) => setBand(e.target.value)} aria-label="Khoảng giá">
                  <option value="">Mọi khoảng giá</option>
                  {bands.map((b) => <option key={b.slug} value={b.slug}>{b.label}</option>)}
                </select>
              </div>
            )}
          </>
        )}
      </form>
    </div>
  )
}

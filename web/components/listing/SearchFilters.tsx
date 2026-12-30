'use client'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useCallback, useState } from 'react'
import {
  AREA_BANDS, DIRECTIONS, FURNISHING, LEGAL_DOC_TYPES,
  PRICE_BANDS_RENT, PRICE_BANDS_SALE, propertyTypesFor, TRANSACTION_TYPES,
} from '@/lib/domain/taxonomy'
import { ListFilter, X } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

type Phuong = { id: string; name: string; slug: string; count: number }

export function SearchFilters({
  transactionType, phuongXa,
}: {
  transactionType: 'SALE' | 'RENT'
  phuongXa: Phuong[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const [openMobile, setOpenMobile] = useState(false)

  const bands = transactionType === 'SALE' ? PRICE_BANDS_SALE : PRICE_BANDS_RENT
  const types = propertyTypesFor(transactionType)

  const setParam = useCallback(
    (key: string, value: string | null, multi = false) => {
      const p = new URLSearchParams(sp.toString())
      p.delete('trang')
      if (value === null) {
        p.delete(key)
      } else if (multi) {
        const cur = (p.get(key) ?? '').split(',').filter(Boolean)
        const next = cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value]
        p.delete(key)
        if (next.length) p.set(key, next.join(','))
      } else {
        if (p.get(key) === value) p.delete(key)
        else p.set(key, value)
      }
      router.push(`${pathname}${p.toString() ? `?${p}` : ''}`, { scroll: false })
    },
    [sp, pathname, router]
  )

  const has = (key: string, value: string) =>
    (sp.get(key) ?? '').split(',').filter(Boolean).includes(value)
  const is = (key: string, value: string) => sp.get(key) === value

  const loaiDangChon = (sp.get('loai') ?? '').split(',').filter(Boolean)

  const doiLoai = (code: string) => {
    const sau = loaiDangChon.includes(code)
      ? loaiDangChon.filter((x) => x !== code)
      : [...loaiDangChon, code]

    const p = new URLSearchParams(sp.toString())
    p.delete('trang')
    p.delete('loai')
    if (sau.length) p.set('loai', sau.join(','))
    router.push(`/${TRANSACTION_TYPES[transactionType].slug}${p.toString() ? `?${p}` : ''}`, { scroll: false })
  }

  const activeCount = ['loai', 'phuong', 'gia', 'dientich', 'pn', 'wc', 'huong', 'phaply', 'noithat', 'xac-thuc']
    .filter((k) => sp.get(k)).length

  const body = (
    <div className="space-y-5">
      <label
        className="flex cursor-pointer items-start gap-2.5 rounded-[var(--radius-sm)] border p-3"
        style={{
          borderColor: is('xac-thuc', '1') ? 'var(--verified)' : 'var(--border)',
          background: is('xac-thuc', '1') ? 'var(--verified-soft)' : 'transparent',
        }}
      >
        <input
          type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--verified)]"
          checked={is('xac-thuc', '1')}
          onChange={() => setParam('xac-thuc', is('xac-thuc', '1') ? null : '1')}
        />
        <span>
          <span className="block text-base font-bold" style={{ color: is('xac-thuc', '1') ? 'var(--verified)' : 'var(--text)' }}>
            Chỉ tài sản đã xác thực
          </span>
          <span className="block text-body" style={{ color: 'var(--text-muted)' }}>
            Đã đối chiếu giấy tờ và chủ sở hữu
          </span>
        </span>
      </label>

      <Group title="Loại hình">
        <div className="space-y-1">
          {types.map((t) => (
            <Check
              key={t.code} label={t.label}
              checked={loaiDangChon.includes(t.code)}
              onChange={() => doiLoai(t.code)}
            />
          ))}
        </div>
      </Group>

      <Group title="Khu vực">
        <div className="max-h-56 space-y-1 overflow-y-auto pr-1 scroll-thin">
          {phuongXa.map((d) => (
            <Check
              key={d.id} label={d.name} count={d.count}
              checked={has('phuong', d.slug)} onChange={() => setParam('phuong', d.slug, true)}
            />
          ))}
        </div>
      </Group>

      <Group title="Khoảng giá">
        <div className="space-y-1">
          {bands.map((b) => (
            <Radio key={b.slug} label={b.label} checked={is('gia', b.slug)} onChange={() => setParam('gia', b.slug)} />
          ))}
        </div>
      </Group>

      <Group title="Diện tích">
        <div className="space-y-1">
          {AREA_BANDS.map((a) => (
            <Radio key={a.slug} label={a.label} checked={is('dientich', a.slug)} onChange={() => setParam('dientich', a.slug)} />
          ))}
        </div>
      </Group>

      <Group title="Số phòng ngủ">
        <div className="flex flex-wrap gap-1.5">
          {['1', '2', '3', '4', '5'].map((n) => (
            <Chip key={n} label={n === '5' ? '5+' : n} active={is('pn', n)} onClick={() => setParam('pn', n)} />
          ))}
        </div>
      </Group>

      <Group title="Số phòng vệ sinh">
        <div className="flex flex-wrap gap-1.5">
          {['1', '2', '3', '4'].map((n) => (
            <Chip key={n} label={n === '4' ? '4+' : n} active={is('wc', n)} onClick={() => setParam('wc', n)} />
          ))}
        </div>
      </Group>

      <Group title="Hướng nhà">
        <div className="flex flex-wrap gap-1.5">
          {DIRECTIONS.map((d) => (
            <Chip key={d.code} label={d.label} active={has('huong', d.code)} onClick={() => setParam('huong', d.code, true)} />
          ))}
        </div>
      </Group>

      <Group title="Giấy tờ pháp lý">
        <div className="space-y-1">
          {LEGAL_DOC_TYPES.map((l) => (
            <Check key={l.code} label={l.label} checked={has('phaply', l.code)} onChange={() => setParam('phaply', l.code, true)} />
          ))}
        </div>
      </Group>

      <Group title="Nội thất">
        <div className="space-y-1">
          {FURNISHING.map((f) => (
            <Check key={f.code} label={f.label} checked={has('noithat', f.code)} onChange={() => setParam('noithat', f.code, true)} />
          ))}
        </div>
      </Group>

      {activeCount > 0 && (
        <button onClick={() => router.push(pathname)} className="btn btn-outline w-full">
          Xoá {activeCount} bộ lọc
        </button>
      )}
    </div>
  )

  return (
    <>
      <button onClick={() => setOpenMobile(true)} className="btn btn-outline w-full lg:hidden">
        <ListFilter size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
        Bộ lọc{activeCount > 0 ? ` (${activeCount})` : ''}
      </button>

      <aside className="card sticky top-[5.5rem] hidden max-h-[calc(100dvh-7rem)] overflow-y-auto p-4 lg:block scroll-thin">
        <h2 className="mb-4 text-title font-bold">Bộ lọc tìm kiếm</h2>
        {body}
      </aside>

      {openMobile && (
        <div className="fixed inset-0 z-[100] lg:hidden">
          <button aria-label="Đóng" onClick={() => setOpenMobile(false)} className="hien-nen absolute inset-0" style={{ background: 'rgba(8,12,22,.55)' }} />
          <div className="hien-day absolute bottom-0 left-0 right-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl p-4 scroll-thin" style={{ background: 'var(--surface)' }}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-title-lg font-bold">Bộ lọc tìm kiếm</h2>
              <button onClick={() => setOpenMobile(false)} className="btn btn-sm btn-ghost" aria-label="Đóng">
                <X size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />
              </button>
            </div>
            {body}
            <button onClick={() => setOpenMobile(false)} className="btn btn-primary mt-4 w-full">Xem kết quả</button>
          </div>
        </div>
      )}
    </>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-body font-bold uppercase tracking-wide" style={{ color: 'var(--text-subtle)' }}>{title}</h3>
      {children}
    </div>
  )
}

function Check({ label, count, checked, onChange }: { label: string; count?: number; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-base transition-colors hover:bg-[var(--bg-muted)]">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-3.5 w-3.5 shrink-0 accent-[var(--primary)]" />
      <span className="flex-1" style={{ fontWeight: checked ? 600 : 400 }}>{label}</span>
      {count !== undefined && <span className="text-meta" style={{ color: 'var(--text-subtle)' }}>{count}</span>}
    </label>
  )
}

function Radio({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-base transition-colors hover:bg-[var(--bg-muted)]">
      <input type="radio" checked={checked} onChange={onChange} onClick={onChange}
             className="h-3.5 w-3.5 shrink-0 accent-[var(--primary)]" />
      <span style={{ fontWeight: checked ? 600 : 400 }}>{label}</span>
    </label>
  )
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className="inline-flex h-9 items-center rounded-full border px-3.5 text-body font-semibold transition-colors"
      style={{
        borderColor: active ? 'var(--primary)' : 'var(--border-strong)',
        background: active ? 'var(--primary-soft)' : 'transparent',
        color: active ? 'var(--primary-text)' : 'var(--text-muted)',
      }}
    >
      {label}
    </button>
  )
}

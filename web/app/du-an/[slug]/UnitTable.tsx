'use client'
import { useMemo, useState } from 'react'
import { formatArea, formatPrice } from '@/lib/domain/format'
import { directionLabel } from '@/lib/domain/taxonomy'
import { UNIT_STATUS } from '@/lib/domain/status'

type Unit = {
  id: string; code: string; floorNo: number; areaSqm: number; bedrooms: number
  direction: string | null; view: string | null; priceVnd: number; status: string
  block: { name: string } | null
}

const PAGE = 15

export function UnitTable({ units }: { units: Unit[] }) {
  const [block, setBlock] = useState('')
  const [beds, setBeds] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)

  const blocks = useMemo(() => [...new Set(units.map((u) => u.block?.name).filter(Boolean))] as string[], [units])
  const bedOptions = useMemo(() => [...new Set(units.map((u) => u.bedrooms))].sort(), [units])

  const filtered = useMemo(() => {
    const r = units.filter((u) =>
      (!block || u.block?.name === block) &&
      (!beds || String(u.bedrooms) === beds) &&
      (!status || u.status === status)
    )
    return r
  }, [units, block, beds, status])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const cur = Math.min(page, totalPages)
  const rows = filtered.slice((cur - 1) * PAGE, cur * PAGE)

  const reset = (fn: () => void) => { fn(); setPage(1) }

  return (
    <div>
      <div className="mb-2.5 flex flex-wrap gap-2">
        <select className="select w-auto text-base" value={block} onChange={(e) => reset(() => setBlock(e.target.value))} aria-label="Toà">
          <option value="">Tất cả toà</option>
          {blocks.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <select className="select w-auto text-base" value={beds} onChange={(e) => reset(() => setBeds(e.target.value))} aria-label="Số phòng ngủ">
          <option value="">Mọi số phòng ngủ</option>
          {bedOptions.map((b) => <option key={b} value={String(b)}>{b} phòng ngủ</option>)}
        </select>
        <select className="select w-auto text-base" value={status} onChange={(e) => reset(() => setStatus(e.target.value))} aria-label="Trạng thái">
          <option value="">Mọi trạng thái</option>
          {Object.entries(UNIT_STATUS).map(([c, s]) => <option key={c} value={c}>{s.label}</option>)}
        </select>
        <span className="ml-auto self-center text-body" style={{ color: 'var(--text-muted)' }}>
          {filtered.length} căn
        </span>
      </div>

      <div className="card overflow-x-auto scroll-thin">
        <table className="w-full text-base">
          <thead>
            <tr style={{ background: 'var(--bg-subtle)' }}>
              {['Mã căn', 'Toà', 'Tầng', 'Diện tích', 'PN', 'Hướng', 'View', 'Giá', 'Trạng thái'].map((h) => (
                <th key={h} className="whitespace-nowrap px-3 py-2.5 text-left text-body font-bold" style={{ color: 'var(--text-muted)' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="border-t" style={{ borderColor: 'var(--border)' }}>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono font-semibold">{u.code}</td>
                <td className="whitespace-nowrap px-3 py-2.5">{u.block?.name ?? '—'}</td>
                <td className="px-3 py-2.5">{u.floorNo}</td>
                <td className="whitespace-nowrap px-3 py-2.5">{formatArea(u.areaSqm)}</td>
                <td className="px-3 py-2.5">{u.bedrooms}</td>
                <td className="whitespace-nowrap px-3 py-2.5">{directionLabel(u.direction)}</td>
                <td className="whitespace-nowrap px-3 py-2.5" style={{ color: 'var(--text-muted)' }}>{u.view ?? '—'}</td>
                <td className="whitespace-nowrap px-3 py-2.5 font-bold" style={{ color: 'var(--accent)' }}>{formatPrice(u.priceVnd)}</td>
                <td className="px-3 py-2.5">
                  <span className={`badge badge-${UNIT_STATUS[u.status]?.tone ?? 'muted'}`}>
                    {UNIT_STATUS[u.status]?.label ?? u.status}
                  </span>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={9} className="px-3 py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                Không có căn nào khớp bộ lọc
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-2.5 flex items-center justify-center gap-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={cur === 1} className="btn btn-sm btn-outline">Trước</button>
          <span className="text-body" style={{ color: 'var(--text-muted)' }}>Trang {cur}/{totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={cur === totalPages} className="btn btn-sm btn-outline">Sau</button>
        </div>
      )}
    </div>
  )
}

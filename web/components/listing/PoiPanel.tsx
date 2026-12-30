import { formatDistance } from '@/lib/domain/format'
import { TriangleAlert } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

type Poi = { id: string; name: string; category: string; subtype: string | null; distanceM: number }

const GROUPS = [
  { cat: 'SCHOOL',      label: 'Giáo dục',        icon: '🎓' },
  { cat: 'HOSPITAL',    label: 'Y tế',            icon: '🏥' },
  { cat: 'TRANSPORT',   label: 'Giao thông',      icon: '🚇' },
  { cat: 'SUPERMARKET', label: 'Mua sắm',         icon: '🛒' },
  { cat: 'MARKET',      label: 'Chợ dân sinh',    icon: '🧺' },
  { cat: 'PARK',        label: 'Công viên, hồ',   icon: '🌳' },
]

export function PoiPanel({ pois }: { pois: Poi[] }) {
  const negative = pois.filter((p) => p.category === 'NEGATIVE')
  const groups = GROUPS.map((g) => ({
    ...g,
    items: pois.filter((p) => p.category === g.cat).slice(0, 4),
  })).filter((g) => g.items.length > 0)

  if (!groups.length && !negative.length) return null

  return (
    <section>
      <h2 className="text-title-lg font-bold">Tiện ích xung quanh</h2>
      <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
        Khoảng cách tính theo đường chim bay từ vị trí tài sản. Chúng tôi hiển thị cả
        yếu tố có thể ảnh hưởng tới quyết định của bạn.
      </p>

      <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
        {groups.map((g) => (
          <div key={g.cat} className="card p-3.5">
            <h3 className="flex items-center gap-2 text-base font-bold">
              <span aria-hidden>{g.icon}</span> {g.label}
            </h3>
            <ul className="mt-2 space-y-1.5">
              {g.items.map((p) => (
                <li key={p.id} className="flex items-baseline justify-between gap-3 text-base">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{p.name}</span>
                    {p.subtype && <span className="text-meta" style={{ color: 'var(--text-subtle)' }}>{p.subtype}</span>}
                  </span>
                  <span className="shrink-0 font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {formatDistance(p.distanceM)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {negative.length > 0 && (
        <div
          className="mt-3 rounded-[var(--radius)] border p-3.5"
          style={{ borderColor: 'var(--pending)', background: 'var(--pending-soft)' }}
        >
          <h3 className="flex items-center gap-2 text-base font-bold" style={{ color: 'var(--pending)' }}>
            <TriangleAlert size={CO_ICON.vua} strokeWidth={NET_ICON} aria-hidden="true" />
            Yếu tố cần lưu ý
          </h3>
          <ul className="mt-2 space-y-1.5">
            {negative.map((p) => (
              <li key={p.id} className="flex items-baseline justify-between gap-3 text-base" style={{ color: 'var(--text)' }}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{p.name}</span>
                  {p.subtype && <span className="text-meta" style={{ color: 'var(--text-muted)' }}>{p.subtype}</span>}
                </span>
                <span className="shrink-0 font-semibold">{formatDistance(p.distanceM)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-meta" style={{ color: 'var(--text-muted)' }}>
            Thông tin này được hiển thị để bạn có đủ dữ kiện. Mức độ ảnh hưởng tuỳ
            cảm nhận từng người — nên đến xem trực tiếp.
          </p>
        </div>
      )}
    </section>
  )
}

import { Navigation } from 'lucide-react'
import { CO_ICON } from '@/components/ui/icon'

export function DirectionsButton({
  lat, lng, approximate,
}: {
  lat: number
  lng: number
  approximate: boolean
}) {
  const href = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`

  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-outline"
      >
        <Navigation size={CO_ICON.vua} aria-hidden="true" />
        Chỉ đường tới {approximate ? 'khu vực này' : 'đây'}
      </a>
      <span className="text-body" style={{ color: 'var(--text-subtle)' }}>
        {approximate
          ? 'Tin này ẩn địa chỉ chính xác — chỉ đường tới khu vực. Địa chỉ đầy đủ cung cấp khi đặt lịch xem nhà.'
          : 'Mở bằng Google Maps trên máy hoặc điện thoại.'}
      </span>
    </div>
  )
}

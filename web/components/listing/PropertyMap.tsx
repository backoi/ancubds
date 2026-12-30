'use client'
import 'leaflet/dist/leaflet.css'
import type { Map as LeafletMap } from 'leaflet'
import { useEffect, useRef, useState } from 'react'
import { formatDistance } from '@/lib/domain/format'

type Poi = { id: string; name: string; category: string; lat: number; lng: number; distanceM: number }

function nutDam(dam: string, phu?: string): HTMLElement {
  const el = document.createElement('div')
  const b = document.createElement('strong')
  b.textContent = dam
  el.appendChild(b)
  if (phu !== undefined) {
    el.appendChild(document.createElement('br'))
    el.appendChild(document.createTextNode(phu))
  }
  return el
}

const COLORS: Record<string, string> = {
  SCHOOL: '#2563eb', HOSPITAL: '#dc2626', TRANSPORT: '#7c3aed',
  SUPERMARKET: '#0891b2', MARKET: '#ca8a04', PARK: '#16a34a',
  BANK: '#475569', NEGATIVE: '#b45309',
}

function readBrand() {
  const cs = getComputedStyle(document.documentElement)
  return {
    primary: cs.getPropertyValue('--primary').trim() || '#1266cc',
    accent: cs.getPropertyValue('--accent').trim() || '#d9480f',
  }
}

const LEGEND: [string, string][] = [
  ['SCHOOL', 'Trường học'], ['HOSPITAL', 'Y tế'], ['TRANSPORT', 'Giao thông'],
  ['SUPERMARKET', 'Mua sắm'], ['PARK', 'Công viên'], ['NEGATIVE', 'Cần lưu ý'],
]

export function PropertyMap({
  lat, lng, title, pois, hideExact,
}: {
  lat: number; lng: number; title: string; pois: Poi[]; hideExact: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let disposed = false

    async function init() {
      const el = ref.current
      if (!el) return

      const BRAND = readBrand()
      const L = (await import('leaflet')).default
      if (disposed || !ref.current) return

      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }

      const map = L.map(el, { scrollWheelZoom: false }).setView([lat, lng], hideExact ? 15 : 16)
      mapRef.current = map

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap',
      }).addTo(map)

      if (hideExact) {
        L.circle([lat, lng], {
          radius: 220, color: BRAND.primary, weight: 2, fillColor: BRAND.primary, fillOpacity: 0.16,
        })
          .addTo(map)
          .bindPopup('Vị trí tương đối — chủ tài sản chọn ẩn địa chỉ chính xác')
      } else {
        L.marker([lat, lng], {
          icon: L.divIcon({
            className: '',
            html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:${BRAND.accent};transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4)"></div>`,
            iconSize: [28, 28], iconAnchor: [14, 28],
          }),
        })
          .addTo(map)
          .bindPopup(nutDam(title))
      }

      for (const p of pois.slice(0, 30)) {
        L.circleMarker([p.lat, p.lng], {
          radius: 6, color: '#fff', weight: 2,
          fillColor: COLORS[p.category] ?? '#64748b', fillOpacity: 1,
        })
          .addTo(map)
          .bindPopup(
            nutDam(
              p.name,
              formatDistance(p.distanceM)
            )
          )
      }

      setTimeout(() => mapRef.current?.invalidateSize(), 150)
      setReady(true)
    }

    init().catch((e: unknown) => {
      const msg = e instanceof Error ? e.message : String(e)
      console.error('[PropertyMap] không khởi tạo được bản đồ:', e)
      setError(msg)
    })

    return () => {
      disposed = true
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [lat, lng, title, pois, hideExact])

  return (
    <div>
      <div className="relative">
        <div
          ref={ref}
          className="h-[320px] w-full overflow-hidden rounded-[var(--radius)] border"
          style={{ borderColor: 'var(--border)', background: 'var(--bg-muted)' }}
          role="img"
          aria-label={`Bản đồ vị trí ${title}`}
        />
        {!ready && (
          <p
            className="pointer-events-none absolute inset-0 grid place-items-center px-4 text-center text-base"
            style={{ color: error ? 'var(--danger)' : 'var(--text-subtle)' }}
          >
            {error ? `Không tải được bản đồ: ${error}` : 'Đang tải bản đồ…'}
          </p>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-meta" style={{ color: 'var(--text-muted)' }}>
        {LEGEND.map(([k, label]) => (
          <span key={k} className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLORS[k] }} />
            {label}
          </span>
        ))}
      </div>

      {hideExact && (
        <p className="mt-1.5 text-meta" style={{ color: 'var(--text-subtle)' }}>
          Chủ tài sản chọn ẩn vị trí chính xác. Địa chỉ đầy đủ được cung cấp khi bạn đặt lịch xem nhà.
        </p>
      )}
    </div>
  )
}

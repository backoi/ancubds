'use client'
import 'leaflet/dist/leaflet.css'
import type { Map as LeafletMap, Marker } from 'leaflet'
import { useEffect, useRef, useState } from 'react'

export function LocationPicker({
  lat, lng, onChange, readOnly = false, height = '22rem',
}: {
  lat: number
  lng: number
  onChange?: (lat: number, lng: number) => void
  readOnly?: boolean
  height?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const markerRef = useRef<Marker | null>(null)
  const onChangeRef = useRef(onChange)
  useEffect(() => { onChangeRef.current = onChange }, [onChange])
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let disposed = false

    async function init() {
      const el = ref.current
      if (!el) return
      const L = (await import('leaflet')).default
      if (disposed || !ref.current) return

      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null }

      const cs = getComputedStyle(el)
      const accent = cs.getPropertyValue('--pf').trim()
        || cs.getPropertyValue('--accent').trim()
        || '#d9480f'

      const map = L.map(el, {
        scrollWheelZoom: !readOnly,
        dragging: !readOnly,
        doubleClickZoom: !readOnly,
        boxZoom: !readOnly,
        keyboard: !readOnly,
        touchZoom: !readOnly,
        zoomControl: !readOnly,
      }).setView([lat, lng], 16)
      mapRef.current = map
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map)

      const icon = L.divIcon({
        className: '',
        html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;background:${accent};transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.45)"></div>`,
        iconSize: [30, 30], iconAnchor: [15, 30],
      })
      const marker = L.marker([lat, lng], { icon, draggable: !readOnly }).addTo(map)
      markerRef.current = marker

      if (!readOnly) {
        marker.on('dragend', () => {
          const p = marker.getLatLng()
          onChangeRef.current?.(Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6)))
        })
        map.on('click', (e) => {
          marker.setLatLng(e.latlng)
          onChangeRef.current?.(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)))
        })
      }

      setTimeout(() => mapRef.current?.invalidateSize(), 150)
      setReady(true)
    }

    init().catch((e: unknown) => {
      setError(e instanceof Error ? e.message : String(e))
    })

    return () => {
      disposed = true
      mapRef.current?.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const marker = markerRef.current
    if (!map || !marker) return
    const cur = marker.getLatLng()
    if (Math.abs(cur.lat - lat) < 1e-6 && Math.abs(cur.lng - lng) < 1e-6) return
    marker.setLatLng([lat, lng])
    map.setView([lat, lng], map.getZoom())
  }, [lat, lng])

  return (
    <div>
      <div className="relative">
        <div
          ref={ref}
          className="w-full overflow-hidden rounded-xl border"
          style={{ height, borderColor: readOnly ? '#e9ecef' : 'var(--border-strong)', background: 'var(--bg-muted)' }}
          role={readOnly ? 'img' : 'application'}
          aria-label={readOnly
            ? `Vị trí đã ghim: ${lat.toFixed(5)}, ${lng.toFixed(5)}`
            : 'Bản đồ chọn vị trí tài sản'}
        />
        {!ready && (
          <p className="pointer-events-none absolute inset-0 grid place-items-center px-4 text-center text-base"
             style={{ color: error ? 'var(--danger)' : 'var(--text-subtle)' }}>
            {error ? `Không tải được bản đồ: ${error}` : 'Đang tải bản đồ…'}
          </p>
        )}
      </div>
      {!readOnly && (
        <p className="mt-2 text-body" style={{ color: 'var(--text-muted)' }}>
          Bấm vào bản đồ hoặc kéo ghim để đặt đúng vị trí. Toạ độ hiện tại:{' '}
          <strong>{lat.toFixed(5)}, {lng.toFixed(5)}</strong>
        </p>
      )}
    </div>
  )
}

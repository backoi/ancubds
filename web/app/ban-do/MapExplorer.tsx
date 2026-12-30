'use client'
import 'leaflet/dist/leaflet.css'
import Link from 'next/link'
import type { Map as LeafletMap, Layer } from 'leaflet'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { GiaTheoPhuong, MapListing } from '@/lib/data/map-data'
import { themNenBanDo, CAU_NEN_HONG } from '@/lib/ban-do/nen-ban-do'
import { clusterByGrid, shortPerSqm, shortPrice } from './cluster'
import { PROPERTY_TYPES, propertyTypeLabel } from '@/lib/domain/taxonomy'
import { formatArea, formatPriceByTx, formatPricePerSqm } from '@/lib/domain/format'
import { X, Check } from 'lucide-react'
import { CO_ICON, NET_ICON_DAM } from '@/components/ui/icon'

const HANOI: [number, number] = [21.0278, 105.8342]

const ZOOM_TOI_DA = 18

export function MapExplorer({
  listings, prices, tx,
}: {
  listings: MapListing[]
  prices: GiaTheoPhuong[]
  tx: 'SALE' | 'RENT'
}) {
  const box = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const drawn = useRef<Layer[]>([])
  const drawnPrice = useRef<Layer[]>([])
  const Lref = useRef<typeof import('leaflet') | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nenHong, setNenHong] = useState(false)

  const [zoom, setZoom] = useState(12)
  const [bounds, setBounds] = useState<[number, number, number, number] | null>(null)
  const [showPrices, setShowPrices] = useState(true)
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [type, setType] = useState('')
  const [active, setActive] = useState<MapListing | null>(null)
  const [cumMo, setCumMo] = useState<MapListing[] | null>(null)

  const filtered = useMemo(
    () => listings.filter((l) => (!verifiedOnly || l.verified) && (!type || l.type === type)),
    [listings, verifiedOnly, type]
  )

  const inView = useMemo(() => {
    if (!bounds) return filtered
    const [s, w, n, e] = bounds
    return filtered.filter((l) => l.lat >= s && l.lat <= n && l.lng >= w && l.lng <= e)
  }, [filtered, bounds])

  const clusters = useMemo(() => clusterByGrid(filtered, zoom), [filtered, zoom])

  const ghimTrongVung = useMemo(() => {
    if (!bounds) return clusters.length
    const [s, w, n, e] = bounds
    return clusters.filter((c) => c.lat >= s && c.lat <= n && c.lng >= w && c.lng <= e).length
  }, [clusters, bounds])

  useEffect(() => {
    let disposed = false
    async function init() {
      const el = box.current
      if (!el) return
      const L = (await import('leaflet')).default
      if (disposed || !box.current) return
      Lref.current = L
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null }

      const map = L.map(el, { scrollWheelZoom: true, zoomControl: false, preferCanvas: true })
        .setView(HANOI, 12)
      L.control.zoom({ position: 'topright' }).addTo(map)
      mapRef.current = map
      themNenBanDo(L, map, setNenHong)

      const sync = () => {
        const b = map.getBounds()
        setZoom(map.getZoom())
        setBounds([b.getSouth(), b.getWest(), b.getNorth(), b.getEast()])
      }
      map.on('moveend zoomend', sync)
      sync()
      setTimeout(() => map.invalidateSize(), 150)
      setReady(true)
    }
    init().catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
    return () => { disposed = true; mapRef.current?.remove(); mapRef.current = null }
  }, [])

  const hienLopGia = showPrices && zoom < 14
  useEffect(() => {
    const map = mapRef.current
    const L = Lref.current
    if (!map || !L || !hienLopGia) return

    const rongNhan = (chu: string) => chu.length * 6.4 + 20
    const CAO = 26
    const LE = 10
    const khung = map.getSize()
    const daDat: { x1: number; y1: number; x2: number; y2: number }[] = []

    for (const d of prices) {
      const c = L.circleMarker([d.lat, d.lng], {
        radius: 34, color: priceColor(d.medianPerSqm, prices), weight: 2,
        fillColor: priceColor(d.medianPerSqm, prices), fillOpacity: 0.32,
        interactive: false,
      }).addTo(map)
      drawnPrice.current.push(c)
    }

    for (const d of [...prices].sort((a, b) => b.medianPerSqm - a.medianPerSqm)) {
      const chu = `${d.name} · ${shortPerSqm(d.medianPerSqm)}`
      const RONG = rongNhan(chu)
      const p = map.latLngToContainerPoint([d.lat, d.lng])
      const o = { x1: p.x - RONG / 2, y1: p.y - CAO / 2, x2: p.x + RONG / 2, y2: p.y + CAO / 2 }

      if (o.x1 < LE || o.y1 < LE || o.x2 > khung.x - LE || o.y2 > khung.y - LE) continue

      if (daDat.some((r) => o.x1 < r.x2 && o.x2 > r.x1 && o.y1 < r.y2 && o.y2 > r.y1)) continue
      daDat.push(o)

      const label = L.marker([d.lat, d.lng], {
        interactive: false,
        icon: L.divIcon({
          className: '', iconSize: [Math.round(RONG), 32], iconAnchor: [Math.round(RONG / 2), 16],
          html: `<div style="text-align:center;pointer-events:none">
                   <span style="display:inline-block;background:rgba(255,255,255,.94);border:1px solid rgba(12,29,54,.14);
                     border-radius:999px;padding:2px 8px;color:#0c1d36;font-weight:700;font-size:var(--text-micro);line-height:1.3;
                     box-shadow:0 1px 4px rgba(0,0,0,.18);white-space:nowrap">
                     ${chu}</span></div>`,
        }),
      }).addTo(map)
      drawnPrice.current.push(label)
    }
    return () => {
      const m = mapRef.current
      if (m) for (const l of drawnPrice.current) m.removeLayer(l)
      drawnPrice.current = []
    }
  }, [prices, hienLopGia, ready, bounds, zoom])

  useEffect(() => {
    const map = mapRef.current
    const L = Lref.current
    if (!map || !L) return

    for (const l of drawn.current) map.removeLayer(l)
    drawn.current = []

    const compact = showPrices && zoom < 14

    for (const cl of clusters) {
      const single = cl.items.length === 1 ? cl.items[0] : null

      if (compact) {
        const dot = L.circleMarker([cl.lat, cl.lng], {
          radius: single ? 5 : Math.min(11, 5 + cl.items.length * 0.6),
          color: '#fff', weight: 2,
          fillColor: single?.verified ? '#0f7b3f' : '#1266cc', fillOpacity: 0.95,
        }).addTo(map)
        dot.bindTooltip(single ? shortPrice(single.price, single.tx) : `${cl.items.length} tin`, { direction: 'top' })
        dot.on('click', () => {
          if (single) setActive(single)
          else map.flyTo([cl.lat, cl.lng], Math.min(ZOOM_TOI_DA, map.getZoom() + 2))
        })
        drawn.current.push(dot)
        continue
      }

      const text = single ? shortPrice(single.price, single.tx) : `${cl.items.length} tin · ${shortPerSqm(cl.medianPerSqm)}`
      const w = Math.round(text.length * 7.2) + 24
      const verified = single?.verified ?? cl.items.every((x) => x.verified)
      const m = L.marker([cl.lat, cl.lng], {
        icon: L.divIcon({
          className: '', iconSize: [w, 26], iconAnchor: [w / 2, 30],
          html: `<div style="width:${w}px;height:26px;display:grid;place-items:center;white-space:nowrap;
                   background:${single ? (verified ? '#0f7b3f' : '#16233a') : '#1266cc'};color:#fff;
                   font-weight:700;font-size:var(--text-micro);border-radius:999px;border:2px solid #fff;
                   box-shadow:0 2px 8px rgba(0,0,0,.35);cursor:pointer">${text}</div>`,
        }),
      }).addTo(map)
      m.on('click', () => {
        if (single) { setActive(single); setCumMo(null); return }
        const eps = 1e-6
        const trungDiem = cl.items.every(
          (x) => Math.abs(x.lat - cl.items[0].lat) < eps && Math.abs(x.lng - cl.items[0].lng) < eps
        )
        if (trungDiem || map.getZoom() >= ZOOM_TOI_DA) { setCumMo(cl.items); setActive(null) }
        else map.flyTo([cl.lat, cl.lng], Math.min(ZOOM_TOI_DA, map.getZoom() + 2))
      })
      drawn.current.push(m)
    }

    return () => {
      const m = mapRef.current
      if (m) for (const l of drawn.current) m.removeLayer(l)
      drawn.current = []
    }
  }, [clusters, showPrices, zoom, ready])

  const fit = useCallback(() => {
    const map = mapRef.current
    if (map) map.setView(HANOI, 12)
  }, [])

  return (
    <div className="relative isolate h-[calc(100dvh-var(--header-h))] w-full overflow-hidden">
      <div ref={box} className="absolute inset-0" role="application" aria-label="Bản đồ bất động sản Hà Nội" />

      {!ready && (
        <p className="absolute inset-0 z-[500] grid place-items-center text-title"
           style={{ color: error ? 'var(--danger)' : 'var(--text-subtle)', background: 'var(--bg-muted)' }}>
          {error ? `Không tải được bản đồ: ${error}` : 'Đang tải bản đồ…'}
        </p>
      )}

      {nenHong && ready && (
        <div className="pointer-events-none absolute inset-x-3 bottom-20 z-[500] mx-auto max-w-md rounded-[var(--radius-sm)] border p-3 text-body shadow"
             role="status"
             style={{ background: 'var(--pending-soft)', borderColor: 'var(--pending)', color: 'var(--pending)' }}>
          {CAU_NEN_HONG}
        </div>
      )}

      <div className="absolute left-3 top-3 z-[500] flex max-w-[calc(100%-7rem)] flex-col items-start gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex overflow-hidden rounded-full shadow" style={{ background: 'var(--surface)' }}>
          {(['SALE', 'RENT'] as const).map((t) => (
            <Link key={t} href={`/ban-do?tx=${t}`} scroll={false}
                  className="px-4 py-2 text-body font-semibold transition-colors"
                  style={{ background: tx === t ? 'var(--primary)' : 'transparent', color: tx === t ? '#fff' : 'var(--text-muted)' }}>
              {t === 'SALE' ? 'Mua bán' : 'Cho thuê'}
            </Link>
          ))}
        </div>

        <select className="select w-auto rounded-full !py-2 shadow" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Mọi loại hình</option>
          {PROPERTY_TYPES.filter((t) => (tx === 'SALE' ? t.forSale : t.forRent)).map((t) => (
            <option key={t.code} value={t.code}>{t.label}</option>
          ))}
        </select>

        <Toggle on={verifiedOnly} onClick={() => setVerifiedOnly((v) => !v)} label="Chỉ tin đã xác thực" />
        <Toggle on={showPrices} onClick={() => setShowPrices((v) => !v)}
                label={showPrices && zoom < 14 ? 'Lớp giá theo phường/xã (tin thu nhỏ)' : 'Lớp giá theo phường/xã'} />
        <button onClick={fit} className="rounded-full px-3.5 py-2 text-body font-semibold shadow"
                style={{ background: 'var(--surface)', color: 'var(--text-muted)' }}>
          Toàn Hà Nội
        </button>
        </div>

        <div className="rounded-full px-3.5 py-1.5 text-body font-semibold shadow"
             style={{ background: 'var(--surface)' }}>
          <strong style={{ color: 'var(--primary-text)' }}>{inView.length}</strong> tin trong vùng đang xem
          <span style={{ color: 'var(--text-subtle)' }}> · {ghimTrongVung} ghim · zoom {zoom}</span>
        </div>
      </div>

      {cumMo && (
        <div className="absolute bottom-4 left-3 z-[500] w-[min(24rem,calc(100%-1.5rem))] overflow-hidden rounded-[var(--radius)] shadow-lg"
             style={{ background: 'var(--surface)' }}>
          <div className="flex items-center justify-between gap-2 border-b px-3 py-2"
               style={{ borderColor: 'var(--border)' }}>
            <strong className="text-base">{cumMo.length} tin tại điểm này</strong>
            <button onClick={() => setCumMo(null)} aria-label="Đóng"
                    className="grid h-7 w-7 place-items-center rounded-full transition-colors hover:brightness-95"
                    style={{ background: 'var(--bg-muted)' }}><X size={CO_ICON.vua} aria-hidden="true" /></button>
          </div>
          <p className="px-3 pt-2 text-body" style={{ color: 'var(--text-subtle)' }}>
            Các tin này ẩn địa chỉ chính xác nên cùng hiện ở một điểm.
          </p>
          <ul className="max-h-[16rem] overflow-y-auto p-2">
            {cumMo.map((x) => (
              <li key={x.slug}>
                <Link href={`/${x.slug}`} className="block rounded-[var(--radius-sm)] p-2 hover:bg-[var(--bg-muted)]">
                  <span className="line-clamp-1 text-body font-semibold">{x.title}</span>
                  <span className="text-body" style={{ color: 'var(--text-muted)' }}>
                    <strong style={{ color: 'var(--accent)' }}>{formatPriceByTx(x.price, x.tx)}</strong>
                    {' · '}{formatArea(x.area)}
                    {x.wardName ? ` · ${x.wardName}` : ''}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {active && (
        <div className="absolute bottom-4 left-3 z-[500] w-[min(24rem,calc(100%-1.5rem))] overflow-hidden rounded-[var(--radius)] shadow-lg"
             style={{ background: 'var(--surface)' }}>
          <button onClick={() => setActive(null)} aria-label="Đóng"
                  className="absolute right-2 top-2 z-10 grid h-7 w-7 place-items-center rounded-full transition-colors hover:bg-[rgba(8,12,22,.8)]"
                  style={{ background: 'rgba(8,12,22,.6)', color: '#fff' }}><X size={CO_ICON.vua} aria-hidden="true" /></button>
          <Link href={`/${active.slug}`} className="flex gap-3 p-3">
            {active.cover && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={active.cover} alt="" className="h-[5.5rem] w-[7.5rem] shrink-0 rounded-[var(--radius-sm)] object-cover" />
            )}
            <div className="min-w-0">
              <h3 className="line-clamp-2 text-base font-bold leading-snug">{active.title}</h3>
              <p className="mt-1 text-title font-bold" style={{ color: 'var(--accent)' }}>
                {formatPriceByTx(active.price, active.tx)}
              </p>
              <p className="text-body" style={{ color: 'var(--text-muted)' }}>
                {formatArea(active.area)}
                {active.tx === 'SALE' && ` · ${formatPricePerSqm(active.price, active.area)}`}
                {active.beds ? ` · ${active.beds} PN` : ''}
              </p>
              <p className="text-body" style={{ color: 'var(--text-subtle)' }}>
                {propertyTypeLabel(active.type)} · {active.wardName}
                {active.verified && <span className="badge badge-verified ml-1.5">Đã xác thực</span>}
              </p>
            </div>
          </Link>
        </div>
      )}

      {ready && inView.length === 0 && (
        <div className="absolute left-1/2 top-1/2 z-[500] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius)] px-5 py-4 text-center shadow-lg"
             style={{ background: 'var(--surface)' }}>
          <p className="text-title font-bold">Vùng này chưa có tin nào</p>
          <p className="mt-1 text-body" style={{ color: 'var(--text-muted)' }}>
            {filtered.length > 0
              ? `Còn ${filtered.length} tin ở nơi khác${verifiedOnly || type ? ' với bộ lọc hiện tại' : ''}.`
              : 'Không có tin nào khớp bộ lọc hiện tại.'}
          </p>
          <button onClick={fit} className="btn btn-sm btn-primary mt-3">Xem toàn Hà Nội</button>
        </div>
      )}

      {showPrices && zoom < 14 && (
        <div className="absolute bottom-4 right-3 z-[500] rounded-[var(--radius-sm)] px-3 py-2 text-meta shadow"
             style={{ background: 'var(--surface)' }}>
          <p className="mb-1 font-bold">Giá trung vị mỗi m²</p>
          <div className="flex items-center gap-1.5">
            <span style={{ color: 'var(--text-muted)' }}>thấp</span>
            <span className="h-3 w-24 rounded-full" style={{ background: 'linear-gradient(90deg,#2f9e44,#f59f00,#e03131)' }} />
            <span style={{ color: 'var(--text-muted)' }}>cao</span>
          </div>
        </div>
      )}
    </div>
  )
}

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} aria-pressed={on}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-body font-semibold shadow"
            style={{ background: on ? 'var(--primary-soft)' : 'var(--surface)', color: on ? 'var(--primary-text)' : 'var(--text-muted)' }}>
      <span className="grid h-4 w-4 place-items-center rounded-md"
            style={{ background: on ? 'var(--primary)' : 'var(--border-strong)', color: '#fff' }}>
        {on && <Check size={CO_ICON.nho} strokeWidth={NET_ICON_DAM} aria-hidden="true" />}
      </span>
      {label}
    </button>
  )
}

function priceColor(v: number, all: GiaTheoPhuong[]): string {
  const vals = all.map((x) => x.medianPerSqm).sort((a, b) => a - b)
  const lo = vals[0], hi = vals[vals.length - 1]
  const t = hi === lo ? 0.5 : (v - lo) / (hi - lo)
  return t < 0.5
    ? mix([47, 158, 68], [245, 159, 0], t * 2)
    : mix([245, 159, 0], [224, 49, 49], (t - 0.5) * 2)
}
const mix = (a: number[], b: number[], t: number) =>
  `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`

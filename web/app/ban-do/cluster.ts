import type { MapListing } from '@/lib/data/map-data'

export type Cluster = {
  key: string
  lat: number
  lng: number
  items: MapListing[]
  medianPerSqm: number
}

export function clusterByGrid(items: MapListing[], zoom: number): Cluster[] {
  const size =
    zoom >= 18 ? 0.0005
    : zoom >= 17 ? 0.0008
    : zoom >= 16 ? 0.0016
    : zoom >= 15 ? 0.004
    : zoom >= 14 ? 0.008
    : zoom >= 13 ? 0.016
    : zoom >= 12 ? 0.032
    : 0.08

  const cells = new Map<string, MapListing[]>()
  for (const it of items) {
    const key = `${Math.floor(it.lat / size)}:${Math.floor(it.lng / size)}`
    const arr = cells.get(key)
    if (arr) arr.push(it)
    else cells.set(key, [it])
  }

  return [...cells.entries()].map(([key, group]) => {
    const lat = group.reduce((s, x) => s + x.lat, 0) / group.length
    const lng = group.reduce((s, x) => s + x.lng, 0) / group.length
    const ppsm = group.map((x) => (x.area > 0 ? x.price / x.area : 0)).filter(Boolean).sort((a, b) => a - b)
    return {
      key, lat, lng, items: group,
      medianPerSqm: ppsm.length ? ppsm[Math.floor(ppsm.length / 2)] : 0,
    }
  })
}

export function shortPrice(vnd: number, tx: 'SALE' | 'RENT'): string {
  if (tx === 'RENT') {
    return vnd >= 1e6 ? `${(vnd / 1e6).toFixed(vnd >= 1e7 ? 0 : 1).replace('.', ',')} tr`
                      : `${Math.round(vnd / 1e3)} ng`
  }
  return vnd >= 1e9 ? `${(vnd / 1e9).toFixed(vnd >= 1e10 ? 0 : 1).replace('.', ',')} tỷ` : `${Math.round(vnd / 1e6)} tr`
}

export function shortPerSqm(vnd: number): string {
  return `${(vnd / 1e6).toFixed(1).replace('.', ',')} tr/m²`
}

import type { Map as LeafletMap, TileLayer } from 'leaflet'

type Leaflet = typeof import('leaflet')

export const NGUON_TILE = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'

const NGUONG_HONG = 3

export function themNenBanDo(
  L: Leaflet,
  map: LeafletMap,
  baoHong: (hong: boolean) => void,
): TileLayer {
  const lop = L.tileLayer(NGUON_TILE, { maxZoom: 19, attribution: '© OpenStreetMap' })

  let lienTiep = 0
  let dangBao = false

  lop.on('tileerror', () => {
    lienTiep += 1
    if (!dangBao && lienTiep >= NGUONG_HONG) {
      dangBao = true
      baoHong(true)
    }
  })
  lop.on('tileload', () => {
    lienTiep = 0
    if (dangBao) {
      dangBao = false
      baoHong(false)
    }
  })

  return lop.addTo(map)
}

export const CAU_NEN_HONG =
  'Không tải được nền bản đồ từ OpenStreetMap. Vị trí và giá các tin bên dưới vẫn đúng. '
  + 'Thường do mạng, trình chặn quảng cáo hoặc tường lửa đang chặn tile.openstreetmap.org.'

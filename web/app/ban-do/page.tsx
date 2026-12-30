import type { Metadata } from 'next'
import { getMapData } from '@/lib/data/map-data'
import { MapExplorer } from './MapExplorer'

export const metadata: Metadata = {
  title: 'Bản đồ nhà đất Hà Nội',
  description: 'Xem tin đăng đã kiểm tra pháp lý trên bản đồ, kèm lớp giá trung vị theo phường/xã.',
}

export default async function MapPage({
  searchParams,
}: { searchParams: Promise<{ tx?: string }> }) {
  const sp = await searchParams
  const tx = sp.tx === 'RENT' ? 'RENT' : 'SALE'
  const { listings, prices } = await getMapData(tx)
  return (
    <>
      <h1 className="sr-only">Bản đồ nhà đất Hà Nội</h1>
      <MapExplorer listings={listings} prices={prices} tx={tx} />
    </>
  )
}

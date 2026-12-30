import { KhungDauTrang, KhungTheLuoi } from '@/components/ui/Skeleton'

export default function Loading() {
  return (
    <div className="container-page py-5">
      <KhungDauTrang />
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => <KhungTheLuoi key={i} />)}
      </div>
    </div>
  )
}

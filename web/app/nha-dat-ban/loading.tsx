import { KhungBoLoc, KhungDauTrang, KhungTheTin } from '@/components/ui/Skeleton'

export default function Loading() {
  return (
    <div className="container-app py-5">
      <KhungDauTrang />
      <div className="mt-5 grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_300px]">
        <KhungBoLoc />
        <div className="min-w-0 space-y-3.5">
          <div className="card p-3"><span className="skeleton block h-6 w-64" /></div>
          {Array.from({ length: 5 }).map((_, i) => <KhungTheTin key={i} />)}
        </div>
        <div className="hidden xl:block"><span className="skeleton block h-72 w-full rounded-[var(--radius)]" /></div>
      </div>
    </div>
  )
}

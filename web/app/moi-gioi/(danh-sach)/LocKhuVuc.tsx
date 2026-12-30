'use client'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

export function LocKhuVuc({ districts }: { districts: { slug: string; name: string }[] }) {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()

  return (
    <select
      className="select w-auto text-base"
      value={sp.get('phuong') ?? ''}
      aria-label="Khu vực chuyên"
      onChange={(e) => {
        const p = new URLSearchParams(sp.toString())
        if (e.target.value) p.set('phuong', e.target.value)
        else p.delete('phuong')
        router.push(`${pathname}${p.toString() ? `?${p}` : ''}`)
      }}
    >
      <option value="">Mọi khu vực</option>
      {districts.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
    </select>
  )
}

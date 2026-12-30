import { Star } from 'lucide-react'
import { formatDecimal } from '@/lib/domain/format'
import { CO_ICON } from '@/components/ui/icon'

export function SaoDanhGia({ diem }: { diem: number }) {
  return (
    <span className="inline-flex items-baseline gap-0.5 whitespace-nowrap">
      <span className="so-cot">{formatDecimal(diem)}</span>
      <Star
        size={CO_ICON.nho}
        aria-hidden="true"
        className="translate-y-[1px]"
        fill="currentColor"
        stroke="currentColor"
      />
      <span className="sr-only">trên 5 sao</span>
    </span>
  )
}

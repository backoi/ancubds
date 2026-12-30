'use client'
import Link from 'next/link'
import { useId, useState, useTransition } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { BookmarkPlus, Check, Loader2 } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'
import { luuBoLoc } from '@/app/tai-khoan/da-luu/actions'

export function NutLuuBoLoc({
  daDangNhap, tenGoiY,
}: {
  daDangNhap: boolean
  tenGoiY: string
}) {
  const duongDan = useDuongDanHienTai()
  const idO = useId()
  const [mo, setMo] = useState(false)
  const [ten, setTen] = useState(tenGoiY)
  const [xong, setXong] = useState(false)
  const [loi, setLoi] = useState<string | null>(null)
  const [dangChay, start] = useTransition()

  if (!daDangNhap) {
    return (
      <Link
        href={`/dang-nhap?tiep=${encodeURIComponent(duongDan)}`}
        className="btn btn-sm btn-outline w-full"
      >
        <BookmarkPlus size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
        Đăng nhập để lưu bộ lọc
      </Link>
    )
  }

  if (xong) {
    return (
      <p className="flex items-center gap-1.5 text-body font-semibold" style={{ color: 'var(--verified)' }}>
        <Check size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
        Đã lưu. <Link href="/tai-khoan/da-luu" className="link">Xem bộ lọc đã lưu</Link>
      </p>
    )
  }

  if (!mo) {
    return (
      <button type="button" className="btn btn-sm btn-primary w-full" onClick={() => setMo(true)}>
        <BookmarkPlus size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
        Lưu bộ lọc này
      </button>
    )
  }

  const luu = () => {
    setLoi(null)
    start(async () => {
      const r = await luuBoLoc(ten, duongDan)
      if (r.ok) setXong(true)
      else setLoi(r.loi ?? 'Không lưu được')
    })
  }

  return (
    <div>
      <label htmlFor={idO} className="block text-meta font-semibold" style={{ color: 'var(--text-muted)' }}>
        Đặt tên để sau này nhận ra
      </label>
      <input
        id={idO} className="input mt-1 w-full" value={ten} maxLength={80} autoFocus
        onChange={(e) => setTen(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') luu() }}
      />
      <div className="mt-2 flex gap-2">
        <button type="button" className="btn btn-sm btn-primary flex-1" disabled={dangChay} onClick={luu}>
          {dangChay
            ? <><Loader2 size={CO_ICON.nho} className="animate-spin" aria-hidden="true" /> Đang lưu…</>
            : 'Lưu'}
        </button>
        <button type="button" className="btn btn-sm btn-ghost" disabled={dangChay} onClick={() => setMo(false)}>
          Thôi
        </button>
      </div>
      {loi && <p role="alert" className="mt-1.5 text-body font-medium" style={{ color: 'var(--danger)' }}>{loi}</p>}
    </div>
  )
}

function useDuongDanHienTai(): string {
  const path = usePathname()
  const sp = useSearchParams()
  const q = sp.toString()
  return q ? `${path}?${q}` : path
}

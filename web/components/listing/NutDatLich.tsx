'use client'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { CalendarDays, Check, Loader2 } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'
import { datLichXem } from '@/app/tai-khoan/lich-xem/actions'

const KHUNG_GIO = (() => {
  const ra: string[] = []
  for (let p = 7 * 60 + 30; p <= 19 * 60; p += 30) {
    ra.push(`${String(Math.floor(p / 60)).padStart(2, '0')}:${String(p % 60).padStart(2, '0')}`)
  }
  return ra
})()

function ngayVN(luc: Date): string {
  return luc.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })
}

export function NutDatLich({
  listingId, daDangNhap, laTinCuaToi,
}: {
  listingId: string
  daDangNhap: boolean
  laTinCuaToi: boolean
}) {
  const router = useRouter()
  const duongDan = usePathname()
  const [mo, setMo] = useState(false)
  const [ngay, setNgay] = useState(() => ngayVN(new Date(Date.now() + 86400_000)))
  const [gio, setGio] = useState('09:00')
  const [ghiChu, setGhiChu] = useState('')
  const [xong, setXong] = useState(false)
  const [loi, setLoi] = useState<string | null>(null)
  const [dangChay, start] = useTransition()

  if (laTinCuaToi) return null

  if (!daDangNhap) {
    return (
      <Link
        href={`/dang-nhap?tiep=${encodeURIComponent(duongDan)}`}
        className="btn btn-outline w-full"
      >
        <CalendarDays size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
        Đăng nhập để đặt lịch xem
      </Link>
    )
  }

  if (xong) {
    return (
      <div className="rounded-[var(--radius-sm)] p-3" style={{ background: 'var(--verified-soft)' }}>
        <p className="flex items-start gap-1.5 text-base font-semibold" style={{ color: 'var(--verified)' }}>
          <Check size={CO_ICON.vua} strokeWidth={NET_ICON} className="mt-0.5 shrink-0" aria-hidden="true" />
          Đã gửi yêu cầu. Chủ tin sẽ xác nhận hoặc đề nghị giờ khác.
        </p>
        <Link href="/tai-khoan/lich-xem" className="link mt-1.5 block text-body">
          Theo dõi ở mục Lịch xem nhà →
        </Link>
      </div>
    )
  }

  if (!mo) {
    return (
      <button type="button" className="btn btn-outline w-full" onClick={() => setMo(true)}>
        <CalendarDays size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
        Đặt lịch xem nhà
      </button>
    )
  }

  const gui = () => {
    setLoi(null)
    start(async () => {
      const r = await datLichXem(listingId, ngay, gio, ghiChu)
      if (r.ok) { setXong(true); router.refresh() }
      else setLoi(r.loi ?? 'Không đặt được lịch')
    })
  }

  return (
    <div className="rounded-[var(--radius-sm)] border p-3" style={{ borderColor: 'var(--border-strong)' }}>
      <p className="text-base font-bold">Đặt lịch xem nhà</p>

      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <label className="block">
          <span className="block text-meta font-semibold" style={{ color: 'var(--text-muted)' }}>Ngày</span>
          <input
            type="date" className="input mt-1 w-full" value={ngay}
            min={ngayVN(new Date())}
            max={ngayVN(new Date(Date.now() + 60 * 86400_000))}
            onChange={(e) => setNgay(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="block text-meta font-semibold" style={{ color: 'var(--text-muted)' }}>Giờ</span>
          <select className="input mt-1 w-full" value={gio} onChange={(e) => setGio(e.target.value)}>
            {KHUNG_GIO.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </label>
      </div>

      <label className="mt-2 block">
        <span className="block text-meta font-semibold" style={{ color: 'var(--text-muted)' }}>
          Lời nhắn cho chủ tin <span style={{ fontWeight: 400 }}>(không bắt buộc)</span>
        </span>
        <textarea
          className="input mt-1 w-full" rows={2} maxLength={500} value={ghiChu}
          placeholder="Ví dụ: tôi đi cùng người nhà, cần xem cả chỗ để xe."
          onChange={(e) => setGhiChu(e.target.value)}
        />
      </label>

      <p className="mt-2 text-meta leading-relaxed" style={{ color: 'var(--text-subtle)' }}>
        Khi gửi, chủ tin sẽ thấy <strong>tên và số điện thoại</strong> của bạn để liên hệ xác nhận.
        Giờ hẹn tính theo giờ Việt Nam.
      </p>

      <div className="mt-2.5 flex gap-2">
        <button type="button" className="btn btn-primary flex-1" disabled={dangChay} onClick={gui}>
          {dangChay
            ? <><Loader2 size={CO_ICON.nho} className="animate-spin" aria-hidden="true" /> Đang gửi…</>
            : 'Gửi yêu cầu'}
        </button>
        <button type="button" className="btn btn-ghost" disabled={dangChay} onClick={() => setMo(false)}>
          Thôi
        </button>
      </div>

      {loi && <p role="alert" className="mt-2 text-body font-medium" style={{ color: 'var(--danger)' }}>{loi}</p>}
    </div>
  )
}

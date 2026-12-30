'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { SaoDanhGia } from '@/components/ui/SaoDanhGia'
import { Phone } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'
import { baoTinKhongCon } from './tin-khong-con'
import { NutDatLich } from './NutDatLich'
import { OCapcha } from '@/components/ui/OCapcha'

export function ContactBox({
  listingId, contactName, maskedPhone, choLienHe, isAgent, agentMeta, orgName, loggedIn, laTinCuaToi,
}: {
  listingId: string
  contactName: string
  maskedPhone: string
  choLienHe: boolean
  isAgent: boolean
  agentMeta?: { verified: boolean; yearsExp: number; dealsClosed: number; rating: number } | null
  orgName?: string | null
  loggedIn: boolean
  laTinCuaToi: boolean
}) {
  const router = useRouter()
  const [revealed, setRevealed] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [canCapcha, setCanCapcha] = useState(false)
  const initials = contactName.split(' ').slice(-2).map((s) => s[0]).join('')

  const reveal = async (capchaThe?: string) => {
    if (!loggedIn) {
      router.push('/dang-nhap?tiep=' + encodeURIComponent(location.pathname))
      return
    }
    setLoading(true); setError(null)
    const res = await fetch('/api/xem-lien-he', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listingId, capchaThe }),
    })
    setLoading(false)
    if (res.ok) {
      setCanCapcha(false)
      const d = await res.json()
      setRevealed(d.phone)
    } else {
      if (res.status === 404) { baoTinKhongCon(); return }
      const d = await res.json().catch(() => ({}))
      if (res.status === 428 && d.canCapcha) { setCanCapcha(true); return }
      setError(d.error ?? 'Không lấy được số, thử lại sau')
    }
  }

  return (
    <div className="card p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-base font-bold" style={{ background: 'var(--primary-soft)', color: 'var(--primary-text)' }}>
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-title font-bold">{contactName}</p>
          <p className="text-body" style={{ color: 'var(--text-muted)' }}>
            {isAgent ? 'Môi giới' : 'Chủ nhà đăng tin'}{orgName ? ` · ${orgName}` : ''}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {isAgent && agentMeta?.verified && <span className="badge badge-verified">Môi giới đã xác minh</span>}
            {!isAgent && <span className="badge badge-info">Tin chính chủ</span>}
          </div>
          {isAgent && agentMeta && (
            <p className="mt-1.5 text-meta" style={{ color: 'var(--text-subtle)' }}>
              {agentMeta.yearsExp} năm kinh nghiệm · {agentMeta.dealsClosed} giao dịch · <SaoDanhGia diem={agentMeta.rating} />
            </p>
          )}
        </div>
      </div>

      <div className="mt-3.5 space-y-2">
        {!choLienHe ? (
          <p className="rounded-[var(--radius-sm)] p-2.5 text-center text-base font-semibold"
             style={{ background: 'var(--bg-subtle)', color: 'var(--text-muted)' }}>
            Tin này không còn nhận liên hệ
          </p>
        ) : revealed ? (
          <a href={`tel:${revealed}`} className="btn btn-primary w-full text-title">
            <Phone size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
            {revealed}
          </a>
        ) : (
          <button onClick={() => reveal()} disabled={loading} className="btn btn-primary w-full text-title">
            <Phone size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
            {loading ? 'Đang lấy số…' : `${maskedPhone} · Bấm để hiện`}
          </button>
        )}

        {canCapcha && (
          <div className="space-y-1.5">
            <p className="text-meta" style={{ color: 'var(--text-muted)' }}>
              Bạn đang xem số khá nhanh. Xác minh một lần rồi xem tiếp.
            </p>
            <OCapcha
              onThe={(the) => reveal(the)}
              onLoi={() => { setCanCapcha(false); setError('Không tải được ô xác minh, thử lại sau') }}
            />
          </div>
        )}

        {error && <p className="text-body font-medium" style={{ color: 'var(--danger)' }}>{error}</p>}

        {choLienHe && (
          <NutDatLich listingId={listingId} daDangNhap={loggedIn} laTinCuaToi={laTinCuaToi} />
        )}
      </div>

      <p className="mt-3 border-t pt-2.5 text-meta leading-relaxed" style={{ borderColor: 'var(--border)', color: 'var(--text-subtle)' }}>
        Số điện thoại được ẩn để chống thu thập dữ liệu tự động. Mỗi tài khoản xem tối đa
        40 số trong 7 ngày. Lượt xem được ghi nhận để xử lý khi có khiếu nại.
      </p>
    </div>
  )
}

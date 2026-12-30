'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'
import { SU_KIEN_TIN_KHONG_CON } from './tin-khong-con'

type TinhTrang = 'xoa' | 'go'

const KHOANG_TOI_THIEU_MS = 30_000

export function CanhBaoTinDaGo({ id, duongDanDanhSach }: { id: string; duongDanDanhSach: string }) {
  const [tinhTrang, setTinhTrang] = useState<TinhTrang | null>(null)

  useEffect(() => {
    if (tinhTrang) return
    let huy = false
    let lucHoiCuoi = 0

    const hoi = async () => {
      if (document.visibilityState !== 'visible') return
      const gio = Date.now()
      if (gio - lucHoiCuoi < KHOANG_TOI_THIEU_MS) return
      lucHoiCuoi = gio
      try {
        const r = await fetch(`/api/tin-con-song?id=${encodeURIComponent(id)}`, { cache: 'no-store' })
        if (!r.ok) return
        const d = (await r.json()) as { tinhTrang?: string }
        if (!huy && (d.tinhTrang === 'xoa' || d.tinhTrang === 'go')) setTinhTrang(d.tinhTrang)
      } catch {
      }
    }

    const tuChoi = () => { if (!huy) setTinhTrang('xoa') }

    document.addEventListener('visibilitychange', hoi)
    window.addEventListener('focus', hoi)
    window.addEventListener('pageshow', hoi)
    window.addEventListener(SU_KIEN_TIN_KHONG_CON, tuChoi)
    return () => {
      huy = true
      document.removeEventListener('visibilitychange', hoi)
      window.removeEventListener('focus', hoi)
      window.removeEventListener('pageshow', hoi)
      window.removeEventListener(SU_KIEN_TIN_KHONG_CON, tuChoi)
    }
  }, [id, tinhTrang])

  if (!tinhTrang) return null

  const tieuDe = tinhTrang === 'xoa' ? 'Tin này đã bị xoá khỏi sàn' : 'Tin này đã được gỡ khỏi sàn'
  const than =
    tinhTrang === 'xoa'
      ? 'Tin đăng bạn đang xem vừa bị xoá cùng tài khoản của người đăng. Thông tin trên trang này không còn hiệu lực — vui lòng không liên hệ theo số điện thoại hiển thị.'
      : 'Tin đăng bạn đang xem vừa được gỡ khỏi sàn nên thông tin trên trang này không còn hiệu lực. Tin có thể hiển thị lại sau khi người đăng cập nhật.'

  return (
    <div
      className="hien-nen fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: 'rgba(15,23,42,0.55)' }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="canh-bao-go-tieu-de"
        aria-describedby="canh-bao-go-than"
        className="hien-khung w-[min(30rem,100%)] overflow-hidden rounded-xl"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)' }}
      >
        <div className="flex items-start gap-3 p-5">
          <span
            className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full"
            style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}
          >
            <AlertTriangle size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="canh-bao-go-tieu-de" className="text-body-lg font-bold">{tieuDe}</h2>
            <p id="canh-bao-go-than" className="mt-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
              {than}
            </p>
          </div>
        </div>
        <div
          className="flex flex-wrap justify-end gap-2 px-5 py-3.5"
          style={{ background: 'var(--bg-subtle)', borderTop: '1px solid var(--border)' }}
        >
          <Link
            href="/"
            className="rounded-[var(--radius)] px-4 py-2 text-body font-semibold"
            style={{ border: '1px solid var(--border)', color: 'var(--text)' }}
          >
            Trang chủ
          </Link>
          <Link
            href={duongDanDanhSach}
            className="rounded-[var(--radius)] px-4 py-2 text-body font-bold text-white"
            style={{ background: 'var(--primary)' }}
          >
            Xem tin khác
          </Link>
        </div>
      </div>
    </div>
  )
}

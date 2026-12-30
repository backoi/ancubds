'use client'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Pencil, Trash2, CircleCheck, RotateCcw, Loader2 } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'
import { anTinCuaToi, danhDauDaBan, goTinCuaToi, hienLaiTinCuaToi, moBanLai } from './actions'

export function NutThaoTac({ id, status, hiddenBy }: { id: string; status: string; hiddenBy: string | null }) {
  const router = useRouter()
  const [dangChay, start] = useTransition()
  const [loi, setLoi] = useState<string | null>(null)
  const [hoiGo, setHoiGo] = useState(false)

  const chay = (fn: () => Promise<{ ok: boolean; loi?: string }>) => {
    setLoi(null)
    start(async () => {
      const r = await fn()
      if (!r.ok) setLoi(r.loi ?? 'Không thực hiện được')
      else { setHoiGo(false); router.refresh() }
    })
  }

  if (status === 'REPORTED_HOLD' || status === 'TAKEN_DOWN') {
    return (
      <p className="mt-3 text-body" style={{ color: 'var(--text-muted)' }}>
        Tin đang do sàn xử lý nên bạn chưa thao tác được.{' '}
        <Link href="/lien-he" className="link">Gửi khiếu nại</Link>
      </p>
    )
  }

  if (hiddenBy === 'MOD') {
    return (
      <div className="mt-3 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
        <p className="text-body" style={{ color: 'var(--text-muted)' }}>
          Sàn đã ẩn tin này. Sửa lại theo ghi chú rồi gửi duyệt lại, hoặc{' '}
          <Link href="/lien-he" className="link">gửi khiếu nại</Link>.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Link href={`/dang-tin?sua=${id}`} className="btn btn-sm btn-outline">
            <Pencil size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" /> Sửa tin rồi gửi duyệt lại
          </Link>
        </div>
      </div>
    )
  }

  const suaDuoc = ['PUBLISHED', 'RESERVED', 'HIDDEN', 'EXPIRED', 'CONTENT_REVIEW', 'CONTENT_REJECTED', 'DRAFT', 'WAITING_PROPERTY'].includes(status)
  const anDuoc = status === 'PUBLISHED' || status === 'RESERVED'
  const hienLaiDuoc = status === 'HIDDEN' || status === 'EXPIRED'
  const banDuoc = ['PUBLISHED', 'RESERVED', 'HIDDEN'].includes(status)
  const moBanLaiDuoc = status === 'SOLD'

  return (
    <div className="mt-3 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
      <div className="flex flex-wrap items-center gap-2">
        {suaDuoc && (
          <Link href={`/dang-tin?sua=${id}`} className="btn btn-sm btn-outline">
            <Pencil size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" /> Sửa tin
          </Link>
        )}
        {anDuoc && (
          <button type="button" disabled={dangChay} className="btn btn-sm btn-ghost"
                  onClick={() => chay(() => anTinCuaToi(id))}>
            <EyeOff size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" /> Tạm ẩn
          </button>
        )}
        {hienLaiDuoc && (
          <button type="button" disabled={dangChay} className="btn btn-sm btn-ghost"
                  onClick={() => chay(() => hienLaiTinCuaToi(id))}>
            <Eye size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" /> Hiện lại
          </button>
        )}
        {banDuoc && (
          <button type="button" disabled={dangChay} className="btn btn-sm btn-ghost"
                  onClick={() => chay(() => danhDauDaBan(id))}>
            <CircleCheck size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" /> Đã bán / đã cho thuê
          </button>
        )}
        {moBanLaiDuoc && (
          <button type="button" disabled={dangChay} className="btn btn-sm btn-ghost"
                  onClick={() => chay(() => moBanLai(id))}>
            <RotateCcw size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" /> Mở bán lại
          </button>
        )}

        {!hoiGo ? (
          <button type="button" disabled={dangChay}
                  className="btn btn-sm btn-ghost ml-auto"
                  style={{ color: 'var(--danger)' }}
                  onClick={() => { setLoi(null); setHoiGo(true) }}>
            <Trash2 size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" /> Gỡ khỏi sàn
          </button>
        ) : (
          <span className="ml-auto flex flex-wrap items-center gap-2">
            <span className="text-body" style={{ color: 'var(--danger)' }}>
              Gỡ hẳn? Tin sẽ không mở lại được, kể cả qua link cũ.
            </span>
            <button type="button" disabled={dangChay} className="btn btn-sm btn-danger"
                    onClick={() => chay(() => goTinCuaToi(id))}>
              {dangChay
                ? <><Loader2 size={CO_ICON.nho} className="animate-spin" aria-hidden="true" /> Đang gỡ…</>
                : 'Gỡ hẳn'}
            </button>
            <button type="button" disabled={dangChay} className="btn btn-sm btn-ghost"
                    onClick={() => setHoiGo(false)}>Thôi</button>
          </span>
        )}
      </div>

      {loi && (
        <p role="alert" className="mt-2 text-body font-medium" style={{ color: 'var(--danger)' }}>{loi}</p>
      )}
    </div>
  )
}

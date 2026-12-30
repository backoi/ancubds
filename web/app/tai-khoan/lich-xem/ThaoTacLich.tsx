'use client'
import { useId, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, CalendarClock, CircleCheck, UserX, X, Loader2 } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'
import { chotKetQua, doiGioLich, dongYGioMoi, huyLich, xacNhanLich } from './actions'

function ngayVN(luc: Date): string {
  return luc.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })
}

export function ThaoTacLich({
  id, trangThai, laChu, daQuaGio,
}: {
  id: string
  trangThai: string
  laChu: boolean
  daQuaGio: boolean
}) {
  const router = useRouter()
  const idNgay = useId()
  const idGio = useId()
  const [dangChay, start] = useTransition()
  const [loi, setLoi] = useState<string | null>(null)
  const [hoiHuy, setHoiHuy] = useState(false)
  const [moDoiGio, setMoDoiGio] = useState(false)
  const [ngay, setNgay] = useState('')
  const [gio, setGio] = useState('09:00')

  const chay = (fn: () => Promise<{ ok: boolean; loi?: string }>) => {
    setLoi(null)
    start(async () => {
      const r = await fn()
      if (!r.ok) setLoi(r.loi ?? 'Không thực hiện được')
      else { setHoiHuy(false); setMoDoiGio(false); router.refresh() }
    })
  }

  const dangMo = ['REQUESTED', 'CONFIRMED', 'RESCHEDULED'].includes(trangThai)
  if (!dangMo) return null

  return (
    <div className="mt-3 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
      <div className="flex flex-wrap items-center gap-2">
        {laChu && trangThai === 'REQUESTED' && (
          <button type="button" className="btn btn-sm btn-primary" disabled={dangChay}
                  onClick={() => chay(() => xacNhanLich(id))}>
            <Check size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" /> Đồng ý giờ này
          </button>
        )}

        {!laChu && trangThai === 'RESCHEDULED' && (
          <button type="button" className="btn btn-sm btn-primary" disabled={dangChay}
                  onClick={() => chay(() => dongYGioMoi(id))}>
            <Check size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" /> Đồng ý giờ mới
          </button>
        )}

        {laChu && !moDoiGio && (
          <button type="button" className="btn btn-sm btn-ghost" disabled={dangChay}
                  onClick={() => { setLoi(null); setMoDoiGio(true) }}>
            <CalendarClock size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
            {trangThai === 'RESCHEDULED' ? 'Đổi lại giờ đã đề nghị' : 'Đề nghị giờ khác'}
          </button>
        )}

        {laChu && daQuaGio && (
          <>
            <button type="button" className="btn btn-sm btn-ghost" disabled={dangChay}
                    onClick={() => chay(() => chotKetQua(id, true))}>
              <CircleCheck size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" /> Khách đã tới
            </button>
            <button type="button" className="btn btn-sm btn-ghost" disabled={dangChay}
                    onClick={() => chay(() => chotKetQua(id, false))}>
              <UserX size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" /> Khách không tới
            </button>
          </>
        )}

        {!hoiHuy ? (
          <button type="button" className="btn btn-sm btn-ghost ml-auto" disabled={dangChay}
                  style={{ color: 'var(--danger)' }}
                  onClick={() => { setLoi(null); setHoiHuy(true) }}>
            <X size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" /> Huỷ hẹn
          </button>
        ) : (
          <span className="ml-auto flex flex-wrap items-center gap-2">
            <span className="text-body" style={{ color: 'var(--danger)' }}>
              Huỷ hẹn? Nhớ báo trực tiếp cho bên kia.
            </span>
            <button type="button" className="btn btn-sm btn-danger" disabled={dangChay}
                    onClick={() => chay(() => huyLich(id))}>
              {dangChay
                ? <><Loader2 size={CO_ICON.nho} className="animate-spin" aria-hidden="true" /> Đang huỷ…</>
                : 'Huỷ hẹn'}
            </button>
            <button type="button" className="btn btn-sm btn-ghost" disabled={dangChay}
                    onClick={() => setHoiHuy(false)}>Thôi</button>
          </span>
        )}
      </div>

      {moDoiGio && (
        <div className="mt-2.5 rounded-[var(--radius-sm)] p-2.5" style={{ background: 'var(--bg-subtle)' }}>
          <p className="text-body" style={{ color: 'var(--text-muted)' }}>
            Khách sẽ phải đồng ý giờ mới thì cuộc hẹn mới chắc.
          </p>
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <label className="block">
              <span className="block text-meta font-semibold" style={{ color: 'var(--text-muted)' }}>Ngày</span>
              <input id={idNgay} type="date" className="input mt-1" value={ngay}
                     min={ngayVN(new Date())}
                     max={ngayVN(new Date(Date.now() + 60 * 86400_000))}
                     onChange={(e) => setNgay(e.target.value)} />
            </label>
            <label className="block">
              <span className="block text-meta font-semibold" style={{ color: 'var(--text-muted)' }}>Giờ</span>
              <input id={idGio} type="time" step={1800} className="input mt-1" value={gio}
                     onChange={(e) => setGio(e.target.value)} />
            </label>
            <button type="button" className="btn btn-sm btn-primary" disabled={dangChay || !ngay}
                    onClick={() => chay(() => doiGioLich(id, ngay, gio))}>
              Gửi đề nghị
            </button>
            <button type="button" className="btn btn-sm btn-ghost" disabled={dangChay}
                    onClick={() => setMoDoiGio(false)}>Thôi</button>
          </div>
        </div>
      )}

      {loi && <p role="alert" className="mt-2 text-body font-medium" style={{ color: 'var(--danger)' }}>{loi}</p>}
    </div>
  )
}

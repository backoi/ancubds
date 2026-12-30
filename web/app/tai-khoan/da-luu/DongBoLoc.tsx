'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2, Loader2 } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'
import { doiTanSuat, xoaBoLoc } from './actions'

const TAN_SUAT: { ma: string; nhan: string }[] = [
  { ma: 'INSTANT', nhan: 'Sớm nhất (kiểm mỗi giờ)' },
  { ma: 'DAILY', nhan: 'Mỗi ngày' },
  { ma: 'WEEKLY', nhan: 'Mỗi tuần' },
  { ma: 'OFF', nhan: 'Không báo' },
]

export function ThaoTacBoLoc({ id, tanSuat, baoDuoc }: {
  id: string
  tanSuat: string
  baoDuoc: boolean
}) {
  const router = useRouter()
  const [dangChay, start] = useTransition()
  const [hoiXoa, setHoiXoa] = useState(false)
  const [loi, setLoi] = useState<string | null>(null)

  const chay = (fn: () => Promise<{ ok: boolean; loi?: string }>) => {
    setLoi(null)
    start(async () => {
      const r = await fn()
      if (!r.ok) setLoi(r.loi ?? 'Không thực hiện được')
      else { setHoiXoa(false); router.refresh() }
    })
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {baoDuoc ? (
        <label className="flex items-center gap-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
          Báo tin mới:
          <select
            className="input h-9 py-0 text-body" defaultValue={tanSuat} disabled={dangChay}
            onChange={(e) => chay(() => doiTanSuat(id, e.target.value))}
          >
            {TAN_SUAT.map((t) => <option key={t.ma} value={t.ma}>{t.nhan}</option>)}
          </select>
        </label>
      ) : (
        <span className="text-body" style={{ color: 'var(--text-subtle)' }}>
          Kiểu tìm này chỉ lưu để mở lại nhanh, chưa báo tin mới được.
        </span>
      )}

      {!hoiXoa ? (
        <button type="button" className="btn btn-sm btn-ghost" disabled={dangChay}
                style={{ color: 'var(--danger)' }}
                onClick={() => { setLoi(null); setHoiXoa(true) }}>
          <Trash2 size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" /> Bỏ lưu
        </button>
      ) : (
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-body" style={{ color: 'var(--danger)' }}>Bỏ bộ lọc này?</span>
          <button type="button" className="btn btn-sm btn-danger" disabled={dangChay}
                  onClick={() => chay(() => xoaBoLoc(id))}>
            {dangChay
              ? <><Loader2 size={CO_ICON.nho} className="animate-spin" aria-hidden="true" /> Đang bỏ…</>
              : 'Bỏ'}
          </button>
          <button type="button" className="btn btn-sm btn-ghost" disabled={dangChay}
                  onClick={() => setHoiXoa(false)}>Thôi</button>
        </span>
      )}

      {loi && <span role="alert" className="text-body font-medium" style={{ color: 'var(--danger)' }}>{loi}</span>}
    </div>
  )
}

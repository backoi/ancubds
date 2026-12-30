'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { doiTrangThai, xemHetPhanHoiMoi } from './actions'
import type { TrangThaiPhanHoi } from '@/lib/data/phan-hoi'

export function NutDoiTrangThai({ id, moi, nhan, chinh = false }: {
  id: string
  moi: TrangThaiPhanHoi
  nhan: string
  chinh?: boolean
}) {
  const [loi, setLoi] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const router = useRouter()

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setLoi(null)
          start(async () => {
            const r = await doiTrangThai(id, moi)
            if (!r.ok) { setLoi(r.loi); return }
            router.refresh()
          })
        }}
        className={`btn btn-sm ${chinh ? 'btn-primary' : 'btn-outline'}`}
      >
        {pending ? 'Đang lưu…' : nhan}
      </button>
      {loi && <span className="text-meta" style={{ color: 'var(--danger)' }}>{loi}</span>}
    </span>
  )
}

export function NutXemHet({ soMoi }: { soMoi: number }) {
  const [ketQua, setKetQua] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const router = useRouter()

  if (!soMoi) return null
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          start(async () => {
            const r = await xemHetPhanHoiMoi()
            setKetQua(r.ok ? r.thongBao : r.loi)
            router.refresh()
          })
        }}
        className="btn btn-outline"
      >
        {pending ? 'Đang lưu…' : `Đánh dấu đã xem cả ${soMoi}`}
      </button>
      {ketQua && <span className="text-meta" style={{ color: 'var(--text-subtle)' }}>{ketQua}</span>}
    </span>
  )
}

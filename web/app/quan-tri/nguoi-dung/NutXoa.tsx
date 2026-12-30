'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { xoaTaiKhoanNguoiDung } from './actions'

export function NutXoaNguoiDung({ userId, ten, soTin }: { userId: string; ten: string; soTin: number }) {
  const [mo, setMo] = useState(false)
  const [lyDo, setLyDo] = useState('')
  const [loi, setLoi] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const router = useRouter()

  if (!mo) {
    return (
      <button type="button" onClick={() => setMo(true)} className="btn btn-sm btn-outline"
              style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}>
        Xoá tài khoản
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-1.5" style={{ minWidth: '17rem' }}>
      <p className="text-body font-semibold" style={{ color: 'var(--danger)' }}>
        Xoá danh tính của “{ten}”? Không quay lui được.
      </p>
      {soTin > 0 && (
        <p className="text-meta" style={{ color: 'var(--text-muted)' }}>
          {soTin} tin đăng của tài khoản này sẽ bị xoá theo. Tin đã phát sinh giao dịch
          thì chỉ gỡ khỏi sàn — chứng từ kế toán phải giữ 10 năm.
        </p>
      )}
      <input
        value={lyDo}
        onChange={(e) => setLyDo(e.target.value)}
        placeholder="Lý do xoá (ghi vào sổ kiểm tra)"
        className="input"
        aria-label="Lý do xoá tài khoản"
      />
      <div className="flex gap-1.5">
        <button
          type="button" disabled={pending}
          onClick={() => {
            setLoi(null)
            start(async () => {
              const r = await xoaTaiKhoanNguoiDung(userId, lyDo)
              if (!r.ok) { setLoi(r.loi); return }
              setMo(false); setLyDo(''); router.refresh()
            })
          }}
          className="btn btn-sm flex-1 text-white"
          style={{ background: 'var(--danger)' }}
        >
          {pending ? 'Đang xoá…' : 'Xoá'}
        </button>
        <button type="button" onClick={() => { setMo(false); setLoi(null) }} className="btn btn-sm btn-outline flex-1">
          Thôi
        </button>
      </div>
      {loi && <span className="text-meta" style={{ color: 'var(--danger)' }}>{loi}</span>}
    </div>
  )
}

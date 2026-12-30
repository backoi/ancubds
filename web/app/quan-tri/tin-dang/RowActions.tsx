'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { doiTrangThaiTin, dongBaoCao, duyetTin, tuChoiTin, xoaTinDang } from './actions'

export function NutAnTin({ listingId, status, maTin }: {
  listingId: string; status: string; maTin: string
}) {
  const [mo, setMo] = useState(false)
  const [lyDo, setLyDo] = useState('')
  const [loi, setLoi] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const router = useRouter()

  function chay(trangThai: 'HIDDEN' | 'PUBLISHED') {
    setLoi(null)
    start(async () => {
      const r = await doiTrangThaiTin(listingId, trangThai, lyDo)
      if (!r.ok) { setLoi(r.loi); return }
      setMo(false); setLyDo(''); router.refresh()
    })
  }

  const anDuoc = status === 'PUBLISHED' || status === 'RESERVED'
  const hienLaiDuoc = status === 'HIDDEN'

  if (!anDuoc && !hienLaiDuoc) return null

  if (hienLaiDuoc) {
    return (
      <span className="flex flex-col items-stretch gap-1">
        <button type="button" disabled={pending} onClick={() => chay('PUBLISHED')}
                className="btn btn-sm btn-outline">
          {pending ? 'Đang xử lý…' : 'Hiện lại'}
        </button>
        {loi && <span role="alert" className="text-meta leading-snug" style={{ color: 'var(--danger)' }}>{loi}</span>}
      </span>
    )
  }

  if (!mo) {
    return (
      <button type="button" onClick={() => setMo(true)} className="btn btn-sm btn-outline">
        Ẩn tin
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-1.5" style={{ minWidth: '15rem' }}>
      <input
        className="input" autoFocus placeholder={`Lý do ẩn ${maTin}…`}
        value={lyDo} onChange={(e) => setLyDo(e.target.value)}
      />
      {loi && <p className="text-body font-medium" style={{ color: 'var(--danger)' }}>{loi}</p>}
      <div className="flex gap-1.5">
        <button type="button" disabled={pending} onClick={() => chay('HIDDEN')}
                className="btn btn-sm" style={{ background: 'var(--danger)', color: '#fff' }}>
          {pending ? 'Đang ẩn…' : 'Xác nhận ẩn'}
        </button>
        <button type="button" onClick={() => { setMo(false); setLoi(null) }} className="btn btn-sm btn-ghost">
          Thôi
        </button>
      </div>
    </div>
  )
}

export function NutDongBaoCao({ reportId }: { reportId: string }) {
  const [pending, start] = useTransition()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const router = useRouter()
  const chay = (k: 'RESOLVED_OK' | 'RESOLVED_VIOLATION') => {
    setMsg(null)
    start(async () => {
      const r = await dongBaoCao(reportId, k)
      if (!r.ok) { setMsg({ ok: false, text: r.loi }); return }
      setMsg({ ok: true, text: r.thongBao })
      router.refresh()
    })
  }

  return (
    <span className="flex shrink-0 flex-col items-stretch gap-1">
      <span className="flex gap-1">
        <button type="button" disabled={pending} onClick={() => chay('RESOLVED_VIOLATION')}
                className="btn btn-sm" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
          Có vi phạm
        </button>
        <button type="button" disabled={pending} onClick={() => chay('RESOLVED_OK')}
                className="btn btn-sm btn-ghost">
          Không vi phạm
        </button>
      </span>
      {msg && (
        <span role="alert" className="text-meta leading-snug"
              style={{ color: msg.ok ? 'var(--verified)' : 'var(--danger)' }}>
          {msg.text}
        </span>
      )}
    </span>
  )
}

export function NutDuyetTin({ listingId, maTin }: { listingId: string; maTin: string }) {
  const [moTuChoi, setMoTuChoi] = useState(false)
  const [lyDo, setLyDo] = useState('')
  const [loi, setLoi] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const router = useRouter()

  if (moTuChoi) {
    return (
      <div className="flex flex-col gap-1.5" style={{ minWidth: '17rem' }}>
        <input
          className="input" autoFocus placeholder={`Vì sao tin ${maTin} chưa lên được?`}
          value={lyDo} onChange={(e) => setLyDo(e.target.value)}
        />
        {loi && <p role="alert" className="text-body font-medium" style={{ color: 'var(--danger)' }}>{loi}</p>}
        <div className="flex gap-1.5">
          <button
            type="button" disabled={pending} className="btn btn-sm btn-primary"
            style={{ background: 'var(--danger)', borderColor: 'var(--danger)' }}
            onClick={() => start(async () => {
              const r = await tuChoiTin(listingId, lyDo)
              if (!r.ok) { setLoi(r.loi); return }
              setMoTuChoi(false); setLyDo(''); router.refresh()
            })}
          >
            {pending ? 'Đang gửi…' : 'Gửi lại cho chủ tin'}
          </button>
          <button type="button" className="btn btn-sm btn-ghost"
                  onClick={() => { setMoTuChoi(false); setLyDo(''); setLoi(null) }}>
            Huỷ
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex shrink-0 flex-col items-stretch gap-1.5">
      <button
        type="button" disabled={pending} className="btn btn-sm btn-primary"
        onClick={() => start(async () => {
          const r = await duyetTin(listingId)
          if (!r.ok) { setLoi(r.loi); return }
          router.refresh()
        })}
      >
        {pending ? 'Đang duyệt…' : 'Duyệt, cho lên sàn'}
      </button>
      <button type="button" className="btn btn-sm btn-outline" onClick={() => setMoTuChoi(true)}>
        Trả lại để sửa
      </button>
      {loi && <p role="alert" className="text-body font-medium" style={{ color: 'var(--danger)' }}>{loi}</p>}
    </div>
  )
}

export function NutXoaTin({ listingId, maTin }: { listingId: string; maTin: string }) {
  const [mo, setMo] = useState(false)
  const [lyDo, setLyDo] = useState('')
  const [loi, setLoi] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const router = useRouter()

  if (!mo) {
    return (
      <button type="button" onClick={() => setMo(true)} className="btn btn-sm btn-outline"
              style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}>
        Xoá hẳn
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-1.5" style={{ minWidth: '17rem' }}>
      <p className="text-body font-semibold" style={{ color: 'var(--danger)' }}>
        Xoá hẳn tin {maTin}? Không quay lui được.
      </p>
      <input
        value={lyDo} onChange={(e) => setLyDo(e.target.value)}
        placeholder="Lý do xoá (ghi vào sổ kiểm tra)"
        aria-label="Lý do xoá tin" className="input"
      />
      <div className="flex gap-1.5">
        <button
          type="button" disabled={pending}
          onClick={() => {
            setLoi(null)
            start(async () => {
              const r = await xoaTinDang(listingId, lyDo)
              if (!r.ok) { setLoi(r.loi); return }
              setMo(false); setLyDo(''); router.refresh()
            })
          }}
          className="btn btn-sm flex-1 text-white" style={{ background: 'var(--danger)' }}
        >
          {pending ? 'Đang xoá…' : 'Xoá hẳn'}
        </button>
        <button type="button" onClick={() => { setMo(false); setLoi(null) }} className="btn btn-sm btn-outline flex-1">
          Thôi
        </button>
      </div>
      {loi && <span className="text-meta leading-snug" style={{ color: 'var(--danger)' }}>{loi}</span>}
    </div>
  )
}

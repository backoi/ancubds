'use client'
import { useState } from 'react'
import { baoTinKhongCon } from './tin-khong-con'

const REASONS = [
  { code: 'FAKE', label: 'Tin không có thật' },
  { code: 'WRONG_PRICE', label: 'Giá sai so với thực tế' },
  { code: 'ALREADY_SOLD', label: 'Đã bán / đã cho thuê' },
  { code: 'DUPLICATE', label: 'Trùng với tin khác' },
  { code: 'SCAM', label: 'Có dấu hiệu lừa đảo' },
  { code: 'OTHER', label: 'Lý do khác' },
]

export function ReportButton({ listingId }: { listingId: string }) {
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState(false)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)
  const [loi, setLoi] = useState<string | null>(null)

  if (done) {
    return <span className="text-body font-medium" style={{ color: 'var(--verified)' }}>Đã nhận báo cáo, cảm ơn bạn</span>
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="text-body font-medium underline" style={{ color: 'var(--text-muted)' }}>
        Báo cáo tin này
      </button>

      {open && (
        <div className="fixed inset-0 z-[150] grid place-items-center p-4">
          <button aria-label="Đóng" onClick={() => setOpen(false)} className="hien-nen absolute inset-0" style={{ background: 'rgba(8,12,22,.6)' }} />
          <div className="hien-khung card relative w-full max-w-md p-5" style={{ boxShadow: 'var(--shadow-lg)' }}>
            <h2 className="text-title-lg font-bold">Báo cáo tin đăng</h2>
            <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
              Báo cáo giúp sàn rà soát lại hồ sơ. Tin bị báo cáo nhiều sẽ được tạm ẩn để kiểm tra.
            </p>

            <form
              className="mt-4 space-y-3"
              onSubmit={async (e) => {
                e.preventDefault()
                if (!reason) return
                setSending(true); setLoi(null)
                const res = await fetch('/api/bao-cao', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ listingId, reasonCode: reason, note }),
                }).catch(() => null)
                setSending(false)
                if (res?.status === 404) { baoTinKhongCon(); return }
                if (!res?.ok) {
                  const d = await res?.json().catch(() => ({}))
                  setLoi(d?.error ?? 'Không gửi được báo cáo, thử lại sau')
                  return
                }
                setOpen(false); setDone(true)
              }}
            >
              <fieldset>
                <legend className="label">Lý do</legend>
                <div className="space-y-1">
                  {REASONS.map((r) => (
                    <label key={r.code} className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-base hover:bg-[var(--bg-muted)]">
                      <input type="radio" name="reason" value={r.code} checked={reason === r.code} onChange={() => setReason(r.code)} className="h-3.5 w-3.5 accent-[var(--primary)]" />
                      {r.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <label className="label" htmlFor="rnote">Mô tả thêm (tuỳ chọn)</label>
                <textarea id="rnote" value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="textarea" placeholder="Ví dụ: gọi số này không ai bắt máy" />
              </div>

              {loi && (
                <p className="text-body font-medium" style={{ color: 'var(--danger)' }} role="alert">
                  {loi}
                </p>
              )}

              <div className="flex gap-2">
                <button type="button" onClick={() => setOpen(false)} className="btn btn-outline flex-1">Huỷ</button>
                <button type="submit" disabled={!reason || sending} className="btn btn-primary flex-1">
                  {sending ? 'Đang gửi…' : 'Gửi báo cáo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

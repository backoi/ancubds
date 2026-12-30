'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { claimCase, decideCase, nhaHoSo, thuHoiXacThuc } from './actions'
import { INFO_REASONS, LEGAL_STATUS, REJECT_REASONS } from '@/lib/domain/status'

export function DecisionPanel({
  caseId, status, isMine, isOpen, assignedToId, canSenior,
}: {
  caseId: string
  status: string
  isMine: boolean
  isOpen: boolean
  assignedToId: string | null
  canSenior: boolean
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [mode, setMode] = useState<'APPROVE' | 'REJECT' | 'REQUEST_INFO' | 'ESCALATE' | null>(null)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  if (!isOpen) {
    return (
      <section className="card p-4">
        <h2 className="text-title font-bold">Hồ sơ đã kết thúc</h2>
        <p className="mt-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
          Hồ sơ ở trạng thái <strong>{LEGAL_STATUS[status]?.label ?? status}</strong>, không còn thao tác thẩm định.
          Muốn mở lại phải qua luồng khiếu nại.
        </p>
        {status === 'VERIFIED' && canSenior && <KhoiThuHoi caseId={caseId} />}
        {status === 'VERIFIED' && !canSenior && (
          <p className="mt-2.5 text-meta" style={{ color: 'var(--text-subtle)' }}>
            Chỉ thẩm định cấp cao thu hồi được nhãn xác thực.
          </p>
        )}
      </section>
    )
  }

  const nutNha = (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await nhaHoSo(caseId)
          setMsg({ ok: r.ok, text: r.message ?? r.error ?? '' })
          if (r.ok) router.refresh()
        })
      }
      className="btn btn-ghost mt-2 w-full text-body"
    >
      Nhả hồ sơ về hàng đợi
    </button>
  )

  if (!isMine) {
    return (
      <section className="card p-4">
        <h2 className="text-title font-bold">3 · Quyết định</h2>
        <p className="mt-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
          {assignedToId
            ? 'Hồ sơ đang được người khác xử lý — để tránh hai người cùng làm rồi ra hai kết luận '
              + 'trái nhau. Khoá tự mở sau 24 giờ không có hoạt động; thẩm định cấp cao tiếp quản '
              + 'được ngay.'
            : 'Bạn cần nhận xử lý trước khi ra quyết định. Việc này được ghi vào nhật ký.'}
        </p>
        <button
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await claimCase(caseId)
              setMsg({ ok: r.ok, text: r.message ?? r.error ?? '' })
              if (r.ok) router.refresh()
            })
          }
          className="btn btn-primary mt-3 w-full"
        >
          {pending ? 'Đang xử lý…' : 'Nhận xử lý hồ sơ này'}
        </button>
        {msg && (
          <p className="mt-2 text-body font-medium" style={{ color: msg.ok ? 'var(--verified)' : 'var(--danger)' }}>
            {msg.text}
          </p>
        )}
      </section>
    )
  }

  const needsReason = mode === 'REJECT' || mode === 'REQUEST_INFO'
  const reasons = mode === 'REJECT' ? REJECT_REASONS : INFO_REASONS

  const submit = () =>
    start(async () => {
      const r = await decideCase(caseId, mode!, needsReason ? reason : null, note)
      setMsg({ ok: r.ok, text: r.message ?? r.error ?? '' })
      if (r.ok) {
        setMode(null); setReason(''); setNote('')
        router.refresh()
      }
    })

  return (
    <section className="card p-4">
      <h2 className="text-title font-bold">3 · Quyết định</h2>
      <p className="mt-0.5 text-meta" style={{ color: 'var(--text-subtle)' }}>
        Bạn đang xử lý hồ sơ này. Mọi thao tác được ghi vào nhật ký không sửa được.
      </p>
      {nutNha}

      {!mode ? (
        <div className="mt-3 space-y-2">
          <button onClick={() => setMode('APPROVE')} className="btn w-full" style={{ background: 'var(--verified)', color: '#fff' }}>
            ✓ Duyệt — xác thực tài sản
          </button>
          <button onClick={() => setMode('REQUEST_INFO')} className="btn btn-outline w-full">
            Yêu cầu bổ sung giấy tờ
          </button>
          {!canSenior && (
            <button onClick={() => setMode('ESCALATE')} className="btn btn-outline w-full">
              Chuyển thẩm định cấp cao
            </button>
          )}
          <button onClick={() => setMode('REJECT')} className="btn w-full" style={{ background: 'var(--danger)', color: '#fff' }}>
            ✗ Từ chối hồ sơ
          </button>
          {status === 'ESCALATED' && !canSenior && (
            <p className="text-meta" style={{ color: 'var(--pending)' }}>
              Hồ sơ đã leo thang — chỉ thẩm định cấp cao được duyệt.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-base font-bold">
            {mode === 'APPROVE' && 'Duyệt và xác thực tài sản'}
            {mode === 'REJECT' && 'Từ chối hồ sơ'}
            {mode === 'REQUEST_INFO' && 'Yêu cầu bổ sung giấy tờ'}
            {mode === 'ESCALATE' && 'Chuyển thẩm định cấp cao'}
          </p>

          {mode === 'APPROVE' && (
            <p className="rounded-[var(--radius-sm)] p-2.5 text-body leading-relaxed" style={{ background: 'var(--verified-soft)', color: 'var(--verified)' }}>
              Sau khi duyệt, tài sản được gắn nhãn <strong>Đã xác thực</strong>. Sàn chịu
              trách nhiệm với việc đã kiểm tra này. Duyệt pháp lý <strong>không</strong> đưa
              tin lên sàn — tin lên trang chính thức qua bước duyệt nội dung ở Kiểm duyệt tin.
            </p>
          )}

          {needsReason && (
            <fieldset>
              <legend className="label">Lý do <span style={{ color: 'var(--danger)' }}>*</span></legend>
              <div className="space-y-1">
                {reasons.map((r) => (
                  <label key={r.code} className="flex cursor-pointer items-start gap-2 rounded-md px-1 py-1 text-body hover:bg-[var(--bg-muted)]">
                    <input type="radio" name="reason" checked={reason === r.code} onChange={() => setReason(r.code)} className="mt-0.5 h-3.5 w-3.5 accent-[var(--primary)]" />
                    {r.label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div>
            <label className="label" htmlFor="note">
              Ghi chú{' '}
              {mode === 'APPROVE'
                ? '(căn cứ duyệt)'
                : needsReason
                  ? '(gửi cho chủ tài sản)'
                  : '(nội bộ — chủ tài sản không đọc được)'}
            </label>
            <textarea
              id="note" rows={4} value={note} onChange={(e) => setNote(e.target.value)}
              className="textarea text-base"
              placeholder={
                mode === 'APPROVE'
                  ? 'Ví dụ: Giấy tờ đầy đủ, tên chủ sở hữu khớp CCCD, đối chiếu dữ liệu quốc gia không có vấn đề.'
                  : mode === 'REQUEST_INFO'
                    ? 'Nêu rõ cần bổ sung gì để chủ tài sản làm đúng ngay lần sau.'
                    : 'Trao đổi với thẩm định cấp cao. Chủ tài sản không thấy nội dung này.'
              }
            />
          </div>

          <div className="flex gap-2">
            <button onClick={() => { setMode(null); setMsg(null); setReason(''); setNote('') }}
                    className="btn btn-outline flex-1">Quay lại</button>
            <button
              onClick={submit}
              disabled={pending || (needsReason && !reason)}
              className="btn flex-1"
              style={{
                background: mode === 'APPROVE' ? 'var(--verified)' : mode === 'REJECT' ? 'var(--danger)' : 'var(--primary)',
                color: '#fff',
              }}
            >
              {pending ? 'Đang lưu…' : 'Xác nhận'}
            </button>
          </div>
        </div>
      )}

      {msg && (
        <p className="mt-2.5 rounded-[var(--radius-sm)] p-2 text-body font-medium"
           style={{ background: msg.ok ? 'var(--verified-soft)' : 'var(--danger-soft)', color: msg.ok ? 'var(--verified)' : 'var(--danger)' }}>
          {msg.text}
        </p>
      )}
    </section>
  )
}

function KhoiThuHoi({ caseId }: { caseId: string }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [mo, setMo] = useState(false)
  const [lyDo, setLyDo] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  if (!mo) {
    return (
      <div className="mt-3 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
        <button type="button" onClick={() => { setMo(true); setMsg(null) }}
                className="btn btn-outline w-full text-body" style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}>
          Thu hồi nhãn xác thực
        </button>
        {msg && (
          <p className="mt-2 text-body font-medium" style={{ color: msg.ok ? 'var(--verified)' : 'var(--danger)' }}>
            {msg.text}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="mt-3 space-y-2.5 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
      <p className="rounded-[var(--radius-sm)] p-2.5 text-body leading-relaxed"
         style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
        Tài sản mất nhãn <strong>Đã xác thực</strong> ngay lập tức và hồ sơ quay lại hàng đợi
        để thẩm định lại. Tin đăng <strong>vẫn ở trên sàn</strong> — muốn gỡ tin thì dùng màn
        Kiểm duyệt tin.
      </p>
      <div>
        <label className="label" htmlFor="ly-do-thu-hoi">
          Lý do <span style={{ color: 'var(--danger)' }}>*</span> (chủ tài sản đọc được)
        </label>
        <textarea id="ly-do-thu-hoi" rows={3} value={lyDo} onChange={(e) => setLyDo(e.target.value)}
                  className="textarea text-base"
                  placeholder="Ví dụ: Phát hiện sổ đỏ đang thế chấp tại ngân hàng, chưa giải chấp." />
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => { setMo(false); setLyDo(''); setMsg(null) }}
                className="btn btn-outline flex-1">Thôi</button>
        <button
          type="button"
          disabled={pending || lyDo.trim().length < 5}
          onClick={() => start(async () => {
            const r = await thuHoiXacThuc(caseId, lyDo)
            setMsg({ ok: r.ok, text: r.message ?? r.error ?? '' })
            if (r.ok) { setMo(false); setLyDo(''); router.refresh() }
          })}
          className="btn flex-1" style={{ background: 'var(--danger)', color: '#fff' }}>
          {pending ? 'Đang thu hồi…' : 'Thu hồi'}
        </button>
      </div>
      {msg && (
        <p className="text-body font-medium" style={{ color: msg.ok ? 'var(--verified)' : 'var(--danger)' }}>
          {msg.text}
        </p>
      )}
    </div>
  )
}

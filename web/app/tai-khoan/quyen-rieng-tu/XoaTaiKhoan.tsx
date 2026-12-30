'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { guiYeuCauXoa, huyXoa } from './actions'
import type { TrangThaiXoa } from '@/lib/data/xoa-tai-khoan'

const CAU_XAC_NHAN = 'XOÁ TÀI KHOẢN'

export function XoaTaiKhoan({ trangThai }: { trangThai: TrangThaiXoa }) {
  const [mo, setMo] = useState(false)
  const [go, setGo] = useState('')
  const [loi, setLoi] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const router = useRouter()

  if (trangThai.trangThai === 'DANG_CHO') {
    const gio = Math.ceil(trangThai.conLaiGiay / 3600)
    return (
      <section className="card mt-6 p-4" style={{ background: 'var(--danger-soft)', borderColor: 'var(--danger)' }}>
        <h2 className="text-title font-bold" style={{ color: 'var(--danger)' }}>
          Tài khoản sẽ bị xoá sau khoảng {gio} giờ nữa
        </h2>
        <p className="mt-1.5 text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Tin đăng của bạn đã được gỡ khỏi sàn. Đổi ý thì huỷ ngay bây giờ —
          sau {trangThai.xoaLuc.toLocaleString('vi-VN')} thì không khôi phục được nữa.
        </p>
        <button
          type="button" disabled={pending} className="btn btn-primary mt-3"
          onClick={() => start(async () => {
            const r = await huyXoa()
            if (!r.ok) { setLoi(r.error ?? 'Không huỷ được'); return }
            setMo(false); setGo(''); setLoi(null)
            router.refresh()
          })}
        >
          {pending ? 'Đang huỷ…' : 'Huỷ yêu cầu xoá, giữ tài khoản'}
        </button>
        {loi && <p role="alert" className="mt-2 text-body font-medium" style={{ color: 'var(--danger)' }}>{loi}</p>}
      </section>
    )
  }

  return (
    <section className="card mt-6 p-4">
      <h2 className="text-title font-bold">Xoá tài khoản</h2>
      <p className="mt-1.5 text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        Theo Luật Bảo vệ dữ liệu cá nhân 91/2025, sàn hoàn thành trong 72 giờ.
        Bạn có <strong>24 giờ</strong> để đổi ý; tin đăng bị gỡ khỏi sàn ngay khi yêu cầu.
      </p>

      <div className="mt-3 rounded-[var(--radius-sm)] p-3" style={{ background: 'var(--bg-subtle)' }}>
        <p className="text-base font-semibold">Sàn buộc phải giữ lại, ở dạng không còn danh tính bạn:</p>
        <ul className="mt-1.5 space-y-1 text-base" style={{ color: 'var(--text-muted)' }}>
          <li>· <strong>Sổ kiểm tra</strong> — xoá một dòng là đứt cả chuỗi, mọi bản ghi sau đó mất giá trị chứng minh</li>
          <li>· <strong>Hồ sơ thẩm định</strong> — bằng chứng sàn đã kiểm tra giấy tờ đúng nghĩa vụ</li>
          <li>· <strong>Giao dịch đã chốt</strong> — luật kế toán buộc giữ chứng từ 10 năm</li>
          <li>· <strong>Bản ghi đồng ý</strong> — chứng minh cơ sở pháp lý của từng lần xử lý dữ liệu</li>
        </ul>
        <p className="mt-2 text-base" style={{ color: 'var(--text-muted)' }}>
          Họ tên, số điện thoại, email, ảnh đại diện và thông tin liên hệ trên tin đăng
          đều bị xoá — kể cả bản sao nằm trên tin.
        </p>
      </div>

      {!mo ? (
        <button type="button" className="btn btn-outline mt-3" onClick={() => setMo(true)}
                style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}>
          Tôi muốn xoá tài khoản
        </button>
      ) : (
        <div className="mt-3">
          <label className="label" htmlFor="xacnhan-xoa">
            Gõ <strong>{CAU_XAC_NHAN}</strong> để xác nhận
          </label>
          <input id="xacnhan-xoa" className="input max-w-sm" value={go} autoComplete="off"
                 onChange={(e) => setGo(e.target.value)} placeholder={CAU_XAC_NHAN} />
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending || go.trim() !== CAU_XAC_NHAN}
              className="btn btn-primary"
              style={{ background: 'var(--danger)', borderColor: 'var(--danger)' }}
              onClick={() => start(async () => {
                const r = await guiYeuCauXoa()
                if (!r.ok) { setLoi(r.error ?? 'Không gửi được yêu cầu'); return }
                router.refresh()
              })}
            >
              {pending ? 'Đang gửi…' : 'Xác nhận xoá tài khoản'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => { setMo(false); setGo(''); setLoi(null) }}>
              Thôi, giữ lại
            </button>
          </div>
          {loi && <p role="alert" className="mt-2 text-body font-medium" style={{ color: 'var(--danger)' }}>{loi}</p>}
        </div>
      )}
    </section>
  )
}

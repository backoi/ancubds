import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { trangThaiXoa } from '@/lib/data/xoa-tai-khoan'
import { XoaTaiKhoan } from './XoaTaiKhoan'
import { getSessionUser } from '@/lib/auth/session'
import { MUC_DICH } from '@/lib/domain/consent'
import { timeAgo } from '@/lib/domain/format'
import { ToggleDongY } from './ToggleDongY'

export const metadata: Metadata = { title: 'Trung tâm quyền riêng tư', robots: { index: false, follow: false } }

export default async function Page() {
  const user = await getSessionUser()
  if (!user) redirect('/dang-nhap?tiep=' + encodeURIComponent('/tai-khoan/quyen-rieng-tu'))

  const taiKhoan = await db.user.findUnique({
    where: { id: user.id },
    select: { deletionRequestedAt: true, anonymizedAt: true },
  })

  const banGhi = await db.consentRecord.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    select: { purposeCode: true, action: true, createdAt: true, channel: true },
  })
  const moiNhat = new Map<string, (typeof banGhi)[number]>()
  for (const r of banGhi) if (!moiNhat.has(r.purposeCode)) moiNhat.set(r.purposeCode, r)

  return (
    <div className="container-page py-8">
      <nav className="mb-3 text-body" style={{ color: 'var(--text-subtle)' }}>
        <Link href="/" className="hover:underline">Trang chủ</Link> / Quyền riêng tư
      </nav>

      <h1 className="text-head-lg font-bold">Trung tâm quyền riêng tư</h1>
      <p className="mt-1.5 max-w-3xl text-title leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        Dưới đây là toàn bộ mục đích sàn dùng dữ liệu của bạn, kèm cơ sở pháp lý của từng mục.
        Những mục dựa trên <strong>sự đồng ý</strong> thì bạn tắt được bất cứ lúc nào.
      </p>

      <div className="mt-6 space-y-2.5">
        {MUC_DICH.map((m) => {
          const r = moiNhat.get(m.ma)
          const dangBat = m.batBuoc || r?.action === 'GRANT'
          return (
            <section key={m.ma} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-title font-bold">{m.ten}</h2>
                    {m.batBuoc
                      ? <span className="badge badge-muted">Không tắt được</span>
                      : <span className={`badge ${dangBat ? 'badge-verified' : 'badge-danger'}`}>
                          {dangBat ? 'Đang đồng ý' : 'Đã rút lại'}
                        </span>}
                  </div>
                  <p className="mt-1 text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {m.moTa}
                  </p>
                  <p className="mt-1.5 text-body" style={{ color: 'var(--text-subtle)' }}>
                    Cơ sở pháp lý: <strong>{m.coSo}</strong>
                    {r && <> · thay đổi gần nhất {timeAgo(r.createdAt)}</>}
                  </p>
                </div>

                {m.batBuoc ? (
                  <span className="shrink-0 text-body" style={{ color: 'var(--text-subtle)' }}>
                    Bắt buộc
                  </span>
                ) : (
                  <ToggleDongY ma={m.ma} batDau={dangBat} />
                )}
              </div>
            </section>
          )
        })}
      </div>

      {banGhi.length > 0 && (
        <section className="card mt-6 p-4">
          <h2 className="text-title font-bold">Lịch sử thay đổi</h2>
          <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
            Mỗi lần bạn đổi ý là một dòng mới, không ghi đè. Đây là thứ sàn phải xuất trình khi bị kiểm tra.
            {banGhi.length > 20 && (
              <> Đang hiện 20 thay đổi gần nhất trên tổng số <strong>{banGhi.length}</strong>.</>
            )}
          </p>
          <ul className="mt-3 space-y-1.5">
            {banGhi.slice(0, 20).map((r, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 text-base">
                <span className={`badge ${r.action === 'GRANT' ? 'badge-verified' : 'badge-danger'}`}>
                  {r.action === 'GRANT' ? 'Đồng ý' : r.action === 'WITHDRAW' ? 'Rút lại' : 'Từ chối'}
                </span>
                <span className="font-semibold">
                  {MUC_DICH.find((m) => m.ma === r.purposeCode)?.ten ?? r.purposeCode}
                </span>
                <span style={{ color: 'var(--text-subtle)' }}>{timeAgo(r.createdAt)} · {r.channel}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <XoaTaiKhoan trangThai={trangThaiXoa(taiKhoan!)} />

      <p className="mt-4 text-base" style={{ color: 'var(--text-muted)' }}>
        Chi tiết thời hạn lưu trữ từng loại dữ liệu nêu ở{' '}
        <Link href="/chinh-sach-bao-mat" className="link">chính sách bảo mật</Link>.
      </p>
    </div>
  )
}

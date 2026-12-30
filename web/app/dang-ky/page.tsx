import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth/session'
import { docBanDangKyCho } from '@/lib/auth/dang-ky-cho'
import { cheEmail } from '@/lib/auth/email'
import { coCauHinhSmtp } from '@/lib/mail/gui-mail'
import { RegisterForm } from './RegisterForm'
import type { RegisterState } from './constants'

export const metadata: Metadata = { title: 'Đăng ký', robots: { index: false, follow: false } }

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ tiep?: string }>
}) {
  const user = await getSessionUser()
  if (user) redirect('/')

  const { tiep } = await searchParams

  const ban = await docBanDangKyCho()
  const banDau: RegisterState | undefined = ban
    ? {
        step: ban.emailVerified ? 'SDT' : 'MA',
        values: { fullName: ban.fullName, username: ban.username, email: ban.email },
        emailChe: cheEmail(ban.email),
      }
    : undefined

  const smtp = coCauHinhSmtp()

  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-2 lg:py-16">
      <div className="mx-auto w-full max-w-md lg:mx-0">
        <h1 className="text-head-lg font-bold">Tạo tài khoản</h1>
        <p className="mt-1.5 text-title" style={{ color: 'var(--text-muted)' }}>
          Một tài khoản dùng cho cả mua và bán. Bạn không cần chọn vai trò trước.
        </p>

        <div className="card mt-5 p-5">
          <RegisterForm next={tiep ?? '/'} banDau={banDau} />
        </div>

        <p className="mt-4 text-base" style={{ color: 'var(--text-muted)' }}>
          Đã có tài khoản?{' '}
          <Link href={`/dang-nhap${tiep ? `?tiep=${encodeURIComponent(tiep)}` : ''}`} className="link">
            Đăng nhập
          </Link>
        </p>

        <p className="mt-4 text-body leading-relaxed" style={{ color: 'var(--text-subtle)' }}>
          Khi tạo tài khoản, bạn đồng ý để chúng tôi xử lý dữ liệu nhằm vận hành tài khoản.
          Các mục đích khác (tiếp thị, chia sẻ cho môi giới) được hỏi riêng
          và bạn có thể tắt bất cứ lúc nào tại{' '}
          <Link href="/tai-khoan/quyen-rieng-tu" className="link">Trung tâm quyền riêng tư</Link>.
        </p>
      </div>

      <aside className="card h-fit p-5" style={{ background: 'var(--bg-subtle)' }}>
        <h2 className="text-title font-bold">Tài khoản này làm được gì</h2>
        <ul className="mt-4 space-y-3">
          {[
            ['Đăng tin bán hoặc cho thuê', 'Tin đi qua thẩm định pháp lý trước khi hiển thị — đó là lý do nhãn “Đã xác thực” có giá trị.'],
            ['Lưu tin và lưu bộ lọc', 'Nhận báo khi có tin mới khớp nhu cầu.'],
            ['Đặt lịch xem nhà', 'Nhân viên chăm sóc khách hàng của sàn liên hệ lại.'],
          ].map(([t, d]) => (
            <li key={t} className="card p-3.5">
              <p className="font-bold">{t}</p>
              <p className="mt-0.5 text-body" style={{ color: 'var(--text-muted)' }}>{d}</p>
            </li>
          ))}
        </ul>

        {!smtp && (
          <div className="mt-5 rounded-[var(--radius-sm)] border p-3.5 text-body leading-relaxed"
               style={{ background: 'var(--danger-soft)', borderColor: 'var(--danger)', color: 'var(--danger)' }}>
            Hệ thống gửi thư đang tạm gián đoạn nên chưa gửi được mã xác thực.
            Vui lòng thử lại sau ít phút.
          </div>
        )}

        <div className="mt-5 rounded-[var(--radius-sm)] p-3.5 text-body leading-relaxed"
             style={{ background: 'var(--pending-soft)', color: 'var(--pending)' }}>
          <strong>Bản demo:</strong> email được xác thực bằng mã thật, nhưng số điện thoại
          thì chưa — gửi OTP qua SMS hoặc Zalo ZNS cần hợp đồng với nhà cung cấp. Bản thật
          phải xác minh số trước khi cho đăng tin — xem{' '}
          <Link href="/xac-thuc-nghia-la-gi" className="underline underline-offset-2">
            nhãn xác thực nghĩa là gì
          </Link>.
        </div>
      </aside>
    </div>
  )
}

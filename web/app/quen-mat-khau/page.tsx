import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth/session'
import { cheEmail } from '@/lib/auth/email'
import { coCauHinhSmtp } from '@/lib/mail/gui-mail'
import { docChoNhapMa, docDaXacThuc, veDaXacThuc } from '@/lib/auth/quen-mat-khau-cho'
import { QuenForm } from './QuenForm'
import type { QuenState } from './constants'

export const metadata: Metadata = { title: 'Quên mật khẩu', robots: { index: false, follow: false } }

export default async function QuenMatKhauPage() {
  const user = await getSessionUser()
  if (user) redirect('/')

  const [choMa, daXacThuc, ve] = await Promise.all([docChoNhapMa(), docDaXacThuc(), veDaXacThuc()])
  const banDau: QuenState | undefined =
    daXacThuc && ve
      ? { step: 'MAT_KHAU', email: daXacThuc, emailChe: cheEmail(daXacThuc), ve }
      : choMa
        ? { step: 'MA', email: choMa, emailChe: cheEmail(choMa) }
        : undefined

  return (
    <div className="container-page py-10 lg:py-16">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-head-lg font-bold">Quên mật khẩu</h1>
        <p className="mt-1.5 text-title" style={{ color: 'var(--text-muted)' }}>
          Đặt lại mật khẩu bằng email đã gắn với tài khoản.
        </p>

        <div className="card mt-5 p-5">
          <QuenForm banDau={banDau} />
        </div>

        {!coCauHinhSmtp() && (
          <p className="mt-4 rounded-[var(--radius-sm)] border p-3 text-body"
             style={{ background: 'var(--pending-soft)', borderColor: 'var(--pending)', color: 'var(--pending)' }}>
            Hệ thống gửi thư đang tạm gián đoạn nên chưa gửi được mã. Vui lòng thử lại sau ít phút.
          </p>
        )}

        <p className="mt-4 text-base" style={{ color: 'var(--text-muted)' }}>
          Nhớ ra rồi? <Link href="/dang-nhap" className="link">Quay lại đăng nhập</Link>
        </p>

        <p className="mt-4 text-body leading-relaxed" style={{ color: 'var(--text-subtle)' }}>
          Tài khoản nội bộ sàn không gắn email nên không dùng được đường này — liên hệ quản trị viên.
        </p>
      </div>
    </div>
  )
}

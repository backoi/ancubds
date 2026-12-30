import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth/session'
import { LoginForm } from './LoginForm'

export const metadata: Metadata = { title: 'Đăng nhập', robots: { index: false, follow: false } }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ tiep?: string }>
}) {
  const user = await getSessionUser()
  if (user) redirect('/')

  const { tiep } = await searchParams

  return (
    <div className="container-page py-10 lg:py-16">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-head-lg font-bold">Đăng nhập</h1>
        <p className="mt-1.5 text-title" style={{ color: 'var(--text-muted)' }}>
          Một tài khoản dùng cho cả mua và bán. Bạn không cần chọn vai trò trước.
        </p>

        <div className="card mt-5 p-5">
          <LoginForm next={tiep ?? '/'} />
        </div>

        <p className="mt-4 text-body leading-relaxed" style={{ color: 'var(--text-subtle)' }}>
          Khi đăng nhập, bạn đồng ý để chúng tôi xử lý dữ liệu nhằm vận hành tài khoản.
          Các mục đích khác (tiếp thị, chia sẻ cho môi giới) được hỏi riêng
          và bạn có thể tắt bất cứ lúc nào tại{' '}
          <Link href="/tai-khoan/quyen-rieng-tu" className="link">Trung tâm quyền riêng tư</Link>.
        </p>
      </div>
    </div>
  )
}

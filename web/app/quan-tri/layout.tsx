import { AdminNav } from './AdminNav'
import { redirect } from 'next/navigation'
import { getSessionUser, hasRole } from '@/lib/auth/session'
import { demPhanHoiMoi, VAI_TRO_NHAN_PHAN_HOI } from '@/lib/data/phan-hoi'
import { NOI_BO_TAT_CA, QUYEN_TRANG } from '@/lib/auth/quyen-quan-tri'

const NAV = [
  { href: '/quan-tri', label: 'Tổng quan', exact: true },
  { href: '/quan-tri/tham-dinh', label: 'Thẩm định pháp lý' },
  { href: '/quan-tri/tin-dang', label: 'Kiểm duyệt tin' },
  { href: '/quan-tri/phan-hoi', label: 'Phản hồi' },
  { href: '/quan-tri/nguoi-dung', label: 'Người dùng' },
  { href: '/quan-tri/thong-ke', label: 'Thống kê' },
  { href: '/quan-tri/audit', label: 'Nhật ký kiểm tra' },
]

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser()
  if (!hasRole(user, ...NOI_BO_TAT_CA)) {
    redirect('/dang-nhap?tiep=/quan-tri')
  }

  const xemPhanHoi = hasRole(user, ...VAI_TRO_NHAN_PHAN_HOI)
  const soPhanHoiMoi = xemPhanHoi ? await demPhanHoiMoi() : 0
  const nav = NAV
    .filter((n) => (n.href === '/quan-tri/phan-hoi'
      ? xemPhanHoi
      : hasRole(user, ...(QUYEN_TRANG[n.href] ?? NOI_BO_TAT_CA))))
    .map((n) => (n.href === '/quan-tri/phan-hoi' ? { ...n, so: soPhanHoiMoi } : n))

  return (
    <div style={{ background: 'var(--bg-subtle)', minHeight: 'calc(100dvh - 64px)' }}>
      <div className="border-b" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
        <div className="container-bleed flex flex-wrap items-center gap-x-1 gap-y-2 py-2.5">
          <span className="mr-2 flex items-center gap-2">
            <span className="badge badge-primary">Nội bộ sàn</span>
            <span className="text-base font-semibold">{user!.fullName}</span>
          </span>
          <span aria-hidden="true" className="mr-2 hidden h-5 w-px sm:block"
                style={{ background: 'var(--border)' }} />
          <AdminNav nav={nav} />
        </div>
      </div>
      {children}
    </div>
  )
}

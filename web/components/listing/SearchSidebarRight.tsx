import Link from 'next/link'
import { db } from '@/lib/db'
import { getPriceBenchmarkTheoPhuong } from '@/lib/data/listings'
import { formatInt, formatDecimal } from '@/lib/domain/format'
import { SaoDanhGia } from '@/components/ui/SaoDanhGia'
import { ShieldCheck } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'
import { getSessionUser } from '@/lib/auth/session'
import { NutLuuBoLoc } from './NutLuuBoLoc'

export async function SearchSidebarRight({
  transactionType, wardName,
}: {
  transactionType: 'SALE' | 'RENT'
  wardName?: string
}) {
  const [benchmark, agents, verifiedCount, nguoiDung] = await Promise.all([
    getPriceBenchmarkTheoPhuong(transactionType),
    db.agentProfile.findMany({
      where: { verified: true, ...(wardName ? {} : {}) },
      select: {
        yearsExp: true, dealsClosed: true, rating: true,
        user: { select: { id: true, fullName: true, avatarUrl: true } },
      },
      orderBy: [{ dealsClosed: 'desc' }],
      take: 4,
    }),
    db.property.count({ where: { legalStatus: 'VERIFIED' } }),
    getSessionUser(),
  ])

  const top = benchmark.slice(0, 6)

  return (
    <aside className="hidden space-y-3.5 xl:block">
      <section className="card p-4" style={{ background: 'var(--primary-soft)', borderColor: 'var(--primary)' }}>
        <h2 className="text-title font-bold" style={{ color: 'var(--primary-text)' }}>
          Chưa tìm được căn phù hợp?
        </h2>
        <p className="mt-1.5 text-body leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Lưu bộ lọc đang xem. Mở lại bất cứ lúc nào từ trang tài khoản, không phải
          chọn lại từng tiêu chí.
        </p>
        <div className="mt-3">
          <NutLuuBoLoc
            daDangNhap={!!nguoiDung}
            tenGoiY={[transactionType === 'SALE' ? 'Nhà đất bán' : 'Nhà đất cho thuê', wardName]
              .filter(Boolean).join(' · ')}
          />
        </div>
      </section>

      <section className="card p-4">
        <h2 className="text-title font-bold">
          Mặt bằng giá {transactionType === 'SALE' ? 'bán' : 'cho thuê'}
        </h2>
        <p className="mt-0.5 text-meta" style={{ color: 'var(--text-subtle)' }}>
          Giá trung vị mỗi m², tính từ tin trên sàn
        </p>
        <ul className="so-cot mt-2.5 space-y-1.5">
          {top.map((b) => (
            <li key={b.wardName} className="flex items-baseline justify-between gap-2 text-base">
              <span style={{ color: 'var(--text-muted)' }}>{b.wardName}</span>
              <span className="font-bold">
                {formatDecimal(b.median / 1e6)}
                <span className="text-meta font-semibold"> tr/m²</span>
              </span>
            </li>
          ))}
        </ul>
        <Link href="/gia-nha-dat" className="link mt-2.5 block text-body">
          Xem đầy đủ theo phường →
        </Link>
      </section>

      <section className="card p-4">
        <h2 className="text-title font-bold">Môi giới đã xác minh</h2>
        <p className="mt-0.5 text-meta" style={{ color: 'var(--text-subtle)' }}>
          Có chứng chỉ hành nghề còn hiệu lực
        </p>
        <ul className="mt-2.5 space-y-2.5">
          {agents.map((a) => (
            <li key={a.user.id}>
              <Link href={`/moi-gioi`} className="flex items-center gap-2.5">
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-meta font-bold"
                  style={{ background: 'var(--primary-soft)', color: 'var(--primary-text)' }}
                >
                  {a.user.fullName.split(' ').slice(-2).map((x) => x[0]).join('')}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold">{a.user.fullName}</span>
                  <span className="block text-meta" style={{ color: 'var(--text-subtle)' }}>
                    {a.dealsClosed} giao dịch · <SaoDanhGia diem={a.rating} /> · {a.yearsExp} năm
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/moi-gioi" className="link mt-2.5 block text-body">
          Xem danh bạ môi giới →
        </Link>
      </section>

      <section className="card p-4" style={{ background: 'var(--verified-soft)', borderColor: 'var(--verified)' }}>
        <h2 className="flex items-center gap-1.5 text-base font-bold" style={{ color: 'var(--verified)' }}>
          <ShieldCheck size={CO_ICON.vua} strokeWidth={NET_ICON} aria-hidden="true" />
          {formatInt(verifiedCount)} tài sản đã xác thực
        </h2>
        <p className="mt-1.5 text-body leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Sàn đã đối chiếu giấy chứng nhận và xác minh chủ sở hữu. Dùng bộ lọc
          <strong> Chỉ tài sản đã xác thực</strong> để chỉ xem nhóm này.
        </p>
        <Link href="/xac-thuc-nghia-la-gi" className="link mt-2 block text-body">
          Nhãn xác thực nghĩa là gì? →
        </Link>
      </section>
    </aside>
  )
}

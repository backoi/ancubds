import Link from 'next/link'
import { layNhapCuaToi } from '@/lib/data/nhap-tin'
import { NutXoaNhap } from './NutXoaNhap'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { NutThaoTac } from './NutThaoTac'
import { getSessionUser } from '@/lib/auth/session'
import { TRANG_THAI_TIN } from '@/lib/data/moderation'
import { formatArea, formatPriceByTx, timeAgo } from '@/lib/domain/format'

export const metadata: Metadata = { title: 'Tin đăng của tôi', robots: { index: false, follow: false } }

const GIAI_THICH: Record<string, string> = {
  PUBLISHED: 'Đang hiển thị với người mua',
  CONTENT_REVIEW: 'Sàn đang duyệt nội dung — thường trong ngày làm việc. Duyệt xong tin lên trang chính thức.',
  WAITING_PROPERTY: 'Chuyên viên của sàn đang đối chiếu giấy tờ. Tin chưa hiển thị công khai.',
  DRAFT: 'Bản nháp hoặc tin bị trả lại để sửa — xem thông báo để biết cần sửa gì.',
  HIDDEN: 'Bạn đang tạm ẩn tin này. Bấm "Hiện lại" khi muốn đăng tiếp.',
  HIDDEN_MOD: 'Sàn đã ẩn tin này. Xem lý do ở phần ghi chú hoặc liên hệ hỗ trợ.',
  RESERVED: 'Đã có người đặt cọc',
  SOLD: 'Đã bán',
  EXPIRED: 'Hết hạn hiển thị',
}

const TONE: Record<string, string> = {
  PUBLISHED: 'badge-verified', CONTENT_REVIEW: 'badge-pending', WAITING_PROPERTY: 'badge-pending', HIDDEN: 'badge-danger',
  SOLD: 'badge-muted', RESERVED: 'badge-info', EXPIRED: 'badge-muted', DRAFT: 'badge-muted',
}

export default async function Page({
  searchParams,
}: { searchParams: Promise<{ trang_thai?: string }> }) {
  const user = await getSessionUser()
  if (!user) redirect('/dang-nhap?tiep=' + encodeURIComponent('/tai-khoan/tin-dang'))

  const { trang_thai } = await searchParams
  const loc = trang_thai === 'DELETED' ? undefined : trang_thai
  const where = {
    createdById: user.id,
    status: loc ? loc : { not: 'DELETED' },
  }

  const [items, dem] = await Promise.all([
    db.listing.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true, code: true, slug: true, title: true, status: true, hiddenBy: true, priceVnd: true,
        transactionType: true, publishedAt: true, createdAt: true, viewCount: true,
        contactCount: true,
        property: { select: { areaSqm: true, wardName: true, legalTier: true } },
      },
    }),
    db.listing.groupBy({ by: ['status'], where: { createdById: user.id, status: { not: 'DELETED' } }, _count: true }),
  ])
  const nhap = await layNhapCuaToi(user.id)
  const soTheoTrangThai = Object.fromEntries(dem.map((d) => [d.status, d._count]))
  const tong = dem.reduce((s, d) => s + d._count, 0)

  return (
    <div className="container-page py-8">
      <nav className="mb-3 text-body" style={{ color: 'var(--text-subtle)' }}>
        <Link href="/" className="hover:underline">Trang chủ</Link> / Tin đăng của tôi
      </nav>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-head-lg font-bold">Tin đăng của tôi</h1>
          <p className="mt-1 text-title" style={{ color: 'var(--text-muted)' }}>
            {tong === 0
              ? 'Bạn chưa đăng tin nào.'
              : <>Tổng <strong>{tong}</strong> tin. Tin chỉ hiển thị với người mua sau khi sàn đối chiếu xong giấy tờ.</>}
          </p>
        </div>
        <Link href="/dang-tin" className="btn btn-primary">Đăng tin mới</Link>
      </div>

      {nhap && (
        <section
          className="card mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 p-4"
          style={{ background: 'var(--info-soft)', borderColor: 'var(--info)' }}
        >
          <div className="min-w-0 flex-1">
            <p className="text-title font-bold">Bạn có một tin đang soạn dở</p>
            <p className="mt-0.5 text-body" style={{ color: 'var(--text-muted)' }}>
              {typeof nhap.draft.title === 'string' && nhap.draft.title
                ? <>“{nhap.draft.title}” · </>
                : null}
              lưu lúc {nhap.luc.toLocaleString('vi-VN')} · chỉ bạn xem được, tự hết hạn sau 7 ngày
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Link href="/dang-tin?nhap=1" className="btn btn-sm btn-primary">Soạn tiếp</Link>
            <NutXoaNhap />
          </div>
        </section>
      )}

      {tong > 0 && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          <Chip href="/tai-khoan/tin-dang" on={!trang_thai}>Tất cả {tong}</Chip>
          {Object.entries(TRANG_THAI_TIN)
            .filter(([ma]) => soTheoTrangThai[ma])
            .map(([ma, nhan]) => (
              <Chip key={ma} href={`/tai-khoan/tin-dang?trang_thai=${ma}`} on={trang_thai === ma}>
                {nhan} {soTheoTrangThai[ma]}
              </Chip>
            ))}
        </div>
      )}

      {items.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-title" style={{ color: 'var(--text-muted)' }}>
            {tong === 0 ? 'Chưa có tin nào. Đăng tin đầu tiên để bắt đầu.' : 'Không có tin nào ở trạng thái này.'}
          </p>
          <Link href="/dang-tin" className="btn btn-primary mt-4">Đăng tin</Link>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {items.map((l) => (
            <li key={l.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    <span className={`badge ${TONE[l.status] ?? 'badge-muted'}`}>
                      {TRANG_THAI_TIN[l.status as keyof typeof TRANG_THAI_TIN] ?? l.status}
                    </span>
                    <span className="font-mono text-body" style={{ color: 'var(--text-subtle)' }}>{l.code}</span>
                  </div>
                  {l.status === 'PUBLISHED' ? (
                    <Link href={`/${l.slug}`} className="block text-title font-bold hover:underline">{l.title}</Link>
                  ) : (
                    <p className="text-title font-bold">{l.title}</p>
                  )}
                  <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
                    <strong style={{ color: 'var(--accent)' }}>{formatPriceByTx(l.priceVnd, l.transactionType)}</strong>
                    {' · '}{formatArea(l.property.areaSqm)}{' · '}{l.property.wardName}
                    {' · '}{timeAgo(l.createdAt)}
                  </p>
                  <p className="mt-1.5 text-body" style={{ color: 'var(--text-subtle)' }}>
                    {GIAI_THICH[l.status === 'HIDDEN' && l.hiddenBy === 'MOD' ? 'HIDDEN_MOD' : l.status] ?? ''}
                  </p>
                </div>

                {l.status === 'PUBLISHED' && (
                  <dl className="flex shrink-0 gap-5 text-center">
                    <div>
                      <dt className="text-meta" style={{ color: 'var(--text-subtle)' }}>Lượt xem</dt>
                      <dd className="text-title-lg font-bold">{l.viewCount}</dd>
                    </div>
                    <div>
                      <dt className="text-meta" style={{ color: 'var(--text-subtle)' }}>Xem số</dt>
                      <dd className="text-title-lg font-bold">{l.contactCount}</dd>
                    </div>
                  </dl>
                )}
              </div>

              <NutThaoTac id={l.id} status={l.status} hiddenBy={l.hiddenBy} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Chip({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link href={href}
          className="rounded-full border px-3.5 py-1.5 text-body font-semibold transition-colors"
          style={{
            borderColor: on ? 'var(--primary)' : 'var(--border-strong)',
            background: on ? 'var(--primary-soft)' : 'var(--surface)',
            color: on ? 'var(--primary-text)' : 'var(--text-muted)',
          }}>
      {children}
    </Link>
  )
}

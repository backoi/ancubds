import Link from 'next/link'
import { db } from '@/lib/db'
import { PROPERTY_TYPES } from '@/lib/domain/taxonomy'

export async function SeoLinks() {
  const [wardRows, projects, developers, wikis] = await Promise.all([
    db.property.groupBy({
      by: ['wardName'],
      _count: { _all: true },
      orderBy: { _count: { wardName: 'desc' } },
      take: 6,
    }),
    db.project.findMany({ select: { slug: true, name: true }, orderBy: { createdAt: 'desc' }, take: 7 }),
    db.organization.findMany({ where: { kind: 'DEVELOPER' }, select: { name: true }, orderBy: { name: 'asc' }, take: 6 }),
    db.article.findMany({ where: { category: 'WIKI' }, select: { slug: true, title: true }, orderBy: { publishedAt: 'desc' }, take: 6 }),
  ])

  const wards = await db.location.findMany({
    where: { level: 'WARD', name: { in: wardRows.map((w) => w.wardName) } },
    select: { name: true, slug: true },
  })
  const wardBySo = wardRows
    .map((r) => wards.find((w) => w.name === r.wardName))
    .filter((w): w is { name: string; slug: string } => Boolean(w))

  const forSale = PROPERTY_TYPES.filter((t) => t.slugSale)
  const forRent = PROPERTY_TYPES.filter((t) => t.slugRent)

  const cols: { title: string; more?: { href: string; label: string }; links: { href: string; label: string }[] }[] = [
    {
      title: 'Nhà đất bán',
      more: { href: '/nha-dat-ban', label: 'Tất cả nhà đất bán' },
      links: forSale.map((t) => ({ href: `/${t.slugSale}`, label: `Bán ${t.label.toLowerCase()}` })),
    },
    {
      title: 'Nhà đất cho thuê',
      more: { href: '/nha-dat-cho-thue', label: 'Tất cả nhà đất cho thuê' },
      links: forRent.map((t) => ({ href: `/${t.slugRent}`, label: `Cho thuê ${t.label.toLowerCase()}` })),
    },
    {
      title: 'Mua bán theo phường/xã',
      more: { href: '/nha-dat-ban', label: 'Xem thêm' },
      links: wardBySo.map((d) => ({ href: `/nha-dat-ban?phuong=${d.slug}`, label: `Nhà đất bán ${d.name}` })),
    },
    {
      title: 'Cho thuê theo phường/xã',
      more: { href: '/nha-dat-cho-thue', label: 'Xem thêm' },
      links: wardBySo.map((d) => ({ href: `/nha-dat-cho-thue?phuong=${d.slug}`, label: `Cho thuê ${d.name}` })),
    },
    {
      title: 'Dự án nổi bật',
      more: { href: '/du-an', label: 'Tất cả dự án' },
      links: projects.map((p) => ({ href: `/du-an/${p.slug}`, label: p.name })),
    },
    {
      title: 'Chủ đầu tư',
      links: developers.map((d) => ({ href: `/du-an?cdt=${encodeURIComponent(d.name)}`, label: `Dự án ${d.name}` })),
    },
    {
      title: 'Giá & công cụ',
      links: [
        { href: '/gia-nha-dat?loai=SALE', label: 'Mặt bằng giá nhà đất bán' },
        { href: '/gia-nha-dat?loai=RENT', label: 'Mặt bằng giá cho thuê' },
        { href: '/cong-cu/tinh-khoan-vay', label: 'Tính khoản vay mua nhà' },
        { href: '/tin-tuc?danh-muc=PHAN_TICH', label: 'Phân tích thị trường' },
        { href: '/moi-gioi', label: 'Danh bạ môi giới đã xác minh' },
      ],
    },
    {
      title: 'Pháp lý & kiến thức',
      more: { href: '/tin-tuc?danh-muc=WIKI', label: 'Tất cả bài kiến thức pháp lý' },
      links: [
        { href: '/xac-thuc-nghia-la-gi', label: 'Nhãn "Đã xác thực" nghĩa là gì' },
        ...wikis.map((w) => ({ href: `/tin-tuc/${w.slug}`, label: w.title })),
      ],
    },
  ]

  return (
    <section data-site-seo className="mt-16 border-t" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
      <div className="container-page py-10">
        <p className="max-w-4xl text-body leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          An Cư là sàn giao dịch bất động sản tại Hà Nội. Khác với trang rao vặt, mọi tài sản
          đăng ở đây đều được chuyên viên của sàn{' '}
          <Link href="/xac-thuc-nghia-la-gi" className="link">kiểm tra giấy tờ sở hữu và đối chiếu chủ sở hữu</Link>{' '}
          trước khi gắn nhãn xác thực. Tin chưa qua thẩm định vẫn hiển thị nhưng được ghi rõ để bạn biết.
        </p>

        <div className="mt-7 grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
          {cols.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h3 className="mb-2.5 text-base font-bold">{c.title}</h3>
              <ul className="space-y-1.5">
                {c.links.slice(0, 5).map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="line-clamp-1 text-body transition-colors hover:text-[var(--primary-text)]"
                      style={{ color: 'var(--text)' }}
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
                {(c.more ?? (c.links.length > 5 ? { href: c.links[0].href.split('?')[0], label: 'Xem thêm' } : null)) && (
                  <li className="pt-0.5">
                    <Link
                      href={(c.more ?? { href: c.links[0].href.split('?')[0] }).href}
                      className="text-body font-semibold transition-colors hover:underline"
                      style={{ color: 'var(--primary-text)' }}
                    >
                      {(c.more ?? { label: 'Xem thêm' }).label} →
                    </Link>
                  </li>
                )}
              </ul>
            </nav>
          ))}
        </div>
      </div>
    </section>
  )
}

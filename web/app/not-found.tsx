import Link from 'next/link'

export default function NotFound() {
  const loiRa = [
    { href: '/', nhan: 'Trang chủ' },
    { href: '/nha-dat-ban', nhan: 'Nhà đất bán' },
    { href: '/nha-dat-cho-thue', nhan: 'Nhà đất cho thuê' },
    { href: '/ban-do', nhan: 'Tìm trên bản đồ' },
  ]

  return (
    <div className="container-page py-16">
      <div className="mx-auto max-w-xl text-center">
        <p className="text-hero font-bold leading-none" style={{ color: 'var(--border-strong)' }}>
          404
        </p>
        <h1 className="mt-2 text-head-lg font-bold">Không tìm thấy trang này</h1>
        <p className="mt-2.5 text-title leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Địa chỉ có thể gõ sai, hoặc tin đăng đã được gỡ khỏi sàn. Tin bị gỡ thì
          không xem lại được kể cả qua link cũ — để một tin đã gỡ không tiếp tục
          sống qua đường dẫn cũ.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {loiRa.map((m) => (
            <Link key={m.href} href={m.href}
                  className={m.href === '/' ? 'btn btn-primary' : 'btn btn-outline'}>
              {m.nhan}
            </Link>
          ))}
        </div>

        <p className="mt-6 text-base" style={{ color: 'var(--text-subtle)' }}>
          Nghĩ đây là lỗi? <Link href="/lien-he" className="link">Báo cho sàn</Link>.
        </p>
      </div>
    </div>
  )
}

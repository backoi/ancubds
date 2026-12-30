import Link from 'next/link'

export default function ContentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page py-6">
      <nav aria-label="Đường dẫn" className="mb-3 flex items-center gap-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
        <Link href="/" className="hover:text-[var(--primary-text)]">Trang chủ</Link>
        <span>/</span><span style={{ color: 'var(--text)' }}>Thông tin</span>
      </nav>
      <div className="mx-auto max-w-[51.25rem] [&_h2]:mt-7 [&_h2]:text-head [&_h2]:font-bold [&_h3]:mt-4 [&_h3]:text-title [&_h3]:font-bold [&_li]:text-title [&_li]:leading-relaxed [&_p]:mt-3 [&_p]:text-title [&_p]:leading-relaxed [&_ul]:mt-2 [&_ul]:space-y-2">
        {children}
      </div>
    </div>
  )
}

import Link from 'next/link'
import { buildQuery, type RawParams } from '@/lib/domain/search-params'

export function Pagination({
  page, totalPages, basePath, params,
}: {
  page: number
  totalPages: number
  basePath: string
  params: RawParams
}) {
  if (totalPages <= 1) return null

  const nums: (number | '…')[] = []
  const push = (n: number | '…') => nums.push(n)
  push(1)
  if (page > 3) push('…')
  for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) push(i)
  if (page < totalPages - 2) push('…')
  if (totalPages > 1) push(totalPages)

  const href = (n: number) => {
    const q = buildQuery(params, n === 1 ? {} : { trang: String(n) })
    return `${basePath}${q}`
  }

  return (
    <nav aria-label="Phân trang" className="mt-6 flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 && (
        <Link href={href(page - 1)} className="btn btn-sm btn-outline" rel="prev">Trước</Link>
      )}
      {nums.map((n, i) =>
        n === '…' ? (
          <span key={`e${i}`} className="px-1.5 text-base" style={{ color: 'var(--text-subtle)' }}>…</span>
        ) : (
          <Link
            key={n}
            href={href(n)}
            aria-current={n === page ? 'page' : undefined}
            className="grid h-9 min-w-9 place-items-center rounded-[var(--radius-sm)] border px-2 text-base font-semibold transition-colors"
            style={{
              borderColor: n === page ? 'var(--primary)' : 'var(--border)',
              background: n === page ? 'var(--primary)' : 'var(--surface)',
              color: n === page ? '#fff' : 'var(--text)',
            }}
          >
            {n}
          </Link>
        )
      )}
      {page < totalPages && (
        <Link href={href(page + 1)} className="btn btn-sm btn-outline" rel="next">Sau</Link>
      )}
    </nav>
  )
}

'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function AdminNav({ nav }: { nav: { href: string; label: string; exact?: boolean; so?: number }[] }) {
  const duongDan = usePathname()

  return (
    <nav className="flex flex-wrap gap-0.5">
      {nav.map((n) => {
        const dangMo = n.exact ? duongDan === n.href : duongDan.startsWith(n.href)
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={dangMo ? 'page' : undefined}
            className="rounded-md px-3 py-1.5 text-base font-semibold transition-colors hover:bg-[var(--bg-muted)]"
            style={{
              color: dangMo ? 'var(--primary-text)' : 'var(--text-muted)',
              background: dangMo ? 'var(--primary-soft)' : 'transparent',
            }}
          >
            {n.label}
            {!!n.so && (
              <span className="badge badge-pending ml-1.5 align-middle">{n.so > 99 ? '99+' : n.so}</span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}

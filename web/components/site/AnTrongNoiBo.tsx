'use client'
import { usePathname } from 'next/navigation'

export function AnTrongNoiBo({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  if (path.startsWith('/quan-tri')) return null
  return <>{children}</>
}

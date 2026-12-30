'use client'
import { useEffect, useRef } from 'react'

const CHON_DUOC =
  'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

export function useHopThoai(mo: boolean, dong: () => void) {
  const khung = useRef<HTMLDivElement | null>(null)
  const dongRef = useRef(dong)
  useEffect(() => { dongRef.current = dong })

  useEffect(() => {
    if (!mo) return
    const truoc = document.activeElement as HTMLElement | null

    const dau = khung.current?.querySelector<HTMLElement>(CHON_DUOC)
    ;(dau ?? khung.current)?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { dongRef.current(); return }
      if (e.key !== 'Tab' || !khung.current) return
      const ds = [...khung.current.querySelectorAll<HTMLElement>(CHON_DUOC)]
        .filter((el) => el.offsetParent !== null)
      if (ds.length === 0) return
      const dauDs = ds[0]
      const cuoiDs = ds[ds.length - 1]
      if (e.shiftKey && document.activeElement === dauDs) { e.preventDefault(); cuoiDs.focus() }
      else if (!e.shiftKey && document.activeElement === cuoiDs) { e.preventDefault(); dauDs.focus() }
    }

    document.addEventListener('keydown', onKey)
    const cuonCu = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = cuonCu
      truoc?.focus?.()
    }
  }, [mo])

  return khung
}

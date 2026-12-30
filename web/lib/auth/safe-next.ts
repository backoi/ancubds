const GOC_GIA = 'https://noi-bo.invalid'

export function duongDanNoiBo(next: string | null | undefined): string {
  if (!next) return '/'
  const sach = next.replace(/[\t\n\r]/g, '')
  try {
    const u = new URL(sach, GOC_GIA)
    if (u.origin !== GOC_GIA) return '/'
    return u.pathname + u.search + u.hash
  } catch {
    return '/'
  }
}

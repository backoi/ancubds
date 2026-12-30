const COLLATOR = new Intl.Collator('vi', { numeric: true })

export function soSanhTiengViet(a: string, b: string): number {
  return COLLATOR.compare(a, b)
}

export function xepTheoTen<T>(ds: T[], lay: (x: T) => string = (x) => (x as { name: string }).name): T[] {
  return [...ds].sort((a, b) => COLLATOR.compare(lay(a), lay(b)))
}

const MIEN_GMAIL = new Set(['gmail.com', 'googlemail.com'])

export function chuanHoaEmail(raw: string): string {
  const s = raw.trim().toLowerCase()
  const at = s.lastIndexOf('@')
  if (at <= 0) return s

  const mien = s.slice(at + 1)
  if (!MIEN_GMAIL.has(mien)) return s

  let ten = s.slice(0, at)
  const cong = ten.indexOf('+')
  if (cong >= 0) ten = ten.slice(0, cong)
  ten = ten.replaceAll('.', '')

  if (!ten) return s
  return `${ten}@${mien}`
}

export function emailHopLe(email: string): boolean {
  if (email.length < 6 || email.length > 254) return false
  const phan = email.split('@')
  if (phan.length !== 2) return false
  const [ten, mien] = phan
  if (!ten || ten.length > 64) return false
  if (!mien.includes('.') || mien.startsWith('.') || mien.endsWith('.')) return false
  if (/[\s<>,;"\\]/.test(email)) return false
  return true
}

export function cheEmail(email: string): string {
  const [ten, mien] = email.split('@')
  if (!ten || !mien) return email
  if (ten.length <= 4) return `${ten[0]}***@${mien}`
  return `${ten.slice(0, 3)}***${ten.slice(-3)}@${mien}`
}

export function formatPrice(vnd: number): string {
  if (!vnd || vnd <= 0) return 'Thỏa thuận'
  if (vnd >= 1_000_000_000) {
    const ty = vnd / 1_000_000_000
    return `${trimNum(ty)} tỷ`
  }
  if (vnd >= 1_000_000) return `${trimNum(vnd / 1_000_000)} triệu`
  if (vnd >= 1_000) return `${trimNum(vnd / 1_000)} nghìn`
  return `${Math.round(vnd)} đ`
}

export function formatRent(vnd: number): string {
  return vnd > 0 ? `${formatPrice(vnd)}/tháng` : 'Thỏa thuận'
}

export function formatPriceByTx(vnd: number, tx: string): string {
  return tx === 'RENT' ? formatRent(vnd) : formatPrice(vnd)
}

export function formatPricePerSqm(vnd: number, areaSqm: number): string {
  if (!areaSqm || areaSqm <= 0 || !vnd) return '—'
  const per = vnd / areaSqm
  if (per >= 1_000_000_000) return `${trimNum(per / 1_000_000_000)} tỷ/m²`
  if (per >= 1_000_000) return `${trimNum(per / 1_000_000)} tr/m²`
  return `${trimNum(per / 1_000)} ng/m²`
}

export function formatArea(sqm: number): string {
  return `${trimNum(sqm)} m²`
}

function trimNum(n: number): string {
  const rounded = Math.round(n * 100) / 100
  return rounded.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
}

export function formatInt(n: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(n))
}

export function timeAgo(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const mins = Math.floor((Date.now() - d.getTime()) / 60000)
  if (mins < 1) return 'Vừa xong'
  if (mins < 60) return `${mins} phút trước`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} giờ trước`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} ngày trước`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months} tháng trước`
  return `${Math.floor(months / 12)} năm trước`
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export const MUI_GIO = 'Asia/Ho_Chi_Minh'

export function formatLichHen(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const thu = d.toLocaleDateString('vi-VN', { timeZone: MUI_GIO, weekday: 'long' })
  const gio = d.toLocaleTimeString('vi-VN', { timeZone: MUI_GIO, hour: '2-digit', minute: '2-digit' })
  const ngay = d.toLocaleDateString('vi-VN', { timeZone: MUI_GIO, day: '2-digit', month: '2-digit', year: 'numeric' })
  return `${thu.charAt(0).toUpperCase()}${thu.slice(1)}, ${gio} · ${ngay}`
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)}m`
  return `${trimNum(meters / 1000)}km`
}

export function maskPhone(phone: string): string {
  const s = phone.trim()
  if (s.length < 7) return '***'
  const dau = s.slice(0, 3)
  const cuoi = s.slice(-2)
  return `${dau}${'*'.repeat(Math.max(3, s.length - 5))}${cuoi}`
}

export function removeVietnameseTones(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
}

export function slugify(str: string): string {
  return removeVietnameseTones(str)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export function formatDecimal(n: number, soLe = 1): string {
  return n.toLocaleString('vi-VN', { minimumFractionDigits: soLe, maximumFractionDigits: soLe })
}

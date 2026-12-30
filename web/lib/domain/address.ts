export function tenDayDu(ten: string, kind: 'PHUONG' | 'XA' = 'PHUONG'): string {
  return `${kind === 'PHUONG' ? 'Phường' : 'Xã'} ${ten}`
}

export function composeAddress(p: {
  addressLine?: string | null
  streetName?: string | null
  wardName?: string | null
  wardKind?: 'PHUONG' | 'XA' | null
  city?: string
}): string {
  return [
    [p.addressLine, p.streetName].filter(Boolean).join(', ') || null,
    p.wardName ? tenDayDu(p.wardName, p.wardKind ?? 'PHUONG') : null,
    p.city ?? 'Hà Nội',
  ].filter(Boolean).join(', ')
}

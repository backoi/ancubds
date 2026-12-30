import { redirect } from 'next/navigation'

export default async function SearchPage({
  searchParams,
}: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams
  const q = ((Array.isArray(sp.q) ? sp.q[0] : sp.q) ?? '').trim()
  const tx = (Array.isArray(sp.tx) ? sp.tx[0] : sp.tx) ?? ''
  const base = tx === 'RENT' ? '/nha-dat-cho-thue' : '/nha-dat-ban'
  redirect(q ? `${base}?q=${encodeURIComponent(q)}` : base)
}

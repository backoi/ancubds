'use client'
import { useRef, useState } from 'react'
import { ImagePlus, Loader2, Star, Trash2, TriangleAlert } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

export function ChonAnh({
  photos, photoPool, onDoi, toiDa = 30,
}: {
  photos: string[]
  photoPool: string[]
  onDoi: (photos: string[]) => void
  toiDa?: number
}) {
  const oTep = useRef<HTMLInputElement>(null)
  const [dangTai, setDangTai] = useState(false)
  const [loi, setLoi] = useState<string | null>(null)
  const [canhBaoTrung, setCanhBaoTrung] = useState<string[]>([])

  const them = (them: string[]) => {
    const moi = [...photos]
    for (const u of them) if (!moi.includes(u)) moi.push(u)
    onDoi(moi.slice(0, toiDa))
  }

  const taiLen = async (ds: FileList | null) => {
    if (!ds || ds.length === 0) return
    setLoi(null); setCanhBaoTrung([]); setDangTai(true)
    try {
      const form = new FormData()
      for (const f of Array.from(ds).slice(0, 10)) form.append('anh', f)
      const res = await fetch('/api/tai-anh', { method: 'POST', body: form })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) {
        setLoi(d.error ?? 'Không tải được ảnh lên')
        return
      }
      them((d.anh ?? []).map((a: { url: string }) => a.url))
      const trung = (d.anh ?? []).filter((a: { trungVoiTin: string | null }) => a.trungVoiTin)
      if (trung.length > 0) {
        setCanhBaoTrung(trung.map((a: { trungVoiTin: string }) => a.trungVoiTin))
      }
      if (Array.isArray(d.hong) && d.hong.length > 0) {
        setLoi(d.hong.map((h: { ten: string; vi_sao: string }) => `${h.ten}: ${h.vi_sao}`).join(' · '))
      }
    } catch {
      setLoi('Mất kết nối khi đang tải ảnh. Thử lại.')
    } finally {
      setDangTai(false)
      if (oTep.current) oTep.current.value = ''
    }
  }

  const datLamBia = (url: string) => onDoi([url, ...photos.filter((u) => u !== url)])
  const bo = (url: string) => onDoi(photos.filter((u) => u !== url))

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <button type="button" disabled={dangTai || photos.length >= toiDa}
                onClick={() => oTep.current?.click()}
                className="inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-body font-semibold transition-colors hover:bg-[#f8f9fa] disabled:opacity-50"
                style={{ borderColor: 'var(--border-strong)' }}>
          {dangTai
            ? <><Loader2 size={CO_ICON.lon} className="animate-spin" aria-hidden="true" /> Đang tải ảnh…</>
            : <><ImagePlus size={CO_ICON.lon} aria-hidden="true" /> Tải ảnh từ máy</>}
        </button>
        <span className="text-body" style={{ color: 'var(--text-muted)' }}>
          Đã chọn <strong>{photos.length}</strong>/{toiDa} ảnh · JPEG, PNG hoặc WebP, mỗi ảnh tối đa 15 MB
        </span>
      </div>
      <input ref={oTep} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
             onChange={(e) => taiLen(e.target.files)} />

      {loi && (
        <p role="alert" className="text-body font-medium" style={{ color: 'var(--danger)' }}>{loi}</p>
      )}

      {canhBaoTrung.length > 0 && (
        <p className="flex items-start gap-2 rounded-[var(--radius-sm)] p-2.5 text-body"
           style={{ background: 'var(--pending-soft)', color: 'var(--pending)' }}>
          <TriangleAlert size={CO_ICON.vua} strokeWidth={NET_ICON} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            Ảnh bạn vừa tải đã xuất hiện ở tin <strong>{canhBaoTrung.join(', ')}</strong>.
            Nếu đó là tin của bạn thì không sao. Nếu không, người kiểm duyệt sẽ hỏi lại.
          </span>
        </p>
      )}

      {photos.length > 0 && (
        <div>
          <p className="mb-1.5 text-body font-semibold">Ảnh của tin này</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {photos.map((url, i) => (
              <div key={url} className="relative aspect-[4/3] overflow-hidden rounded-lg border-2"
                   style={{ borderColor: i === 0 ? 'var(--pf)' : '#e9ecef' }}>
                <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" />
                <span className="absolute left-1 top-1 grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-meta font-bold text-white"
                      style={{ background: i === 0 ? 'var(--pf)' : 'rgba(0,0,0,.55)' }}>
                  {i === 0 ? 'Bìa' : i + 1}
                </span>
                <span className="absolute bottom-1 right-1 flex gap-1">
                  {i !== 0 && (
                    <button type="button" aria-label="Đặt làm ảnh bìa" title="Đặt làm ảnh bìa"
                            onClick={() => datLamBia(url)}
                            className="grid h-7 w-7 place-items-center rounded-full text-white"
                            style={{ background: 'rgba(0,0,0,.55)' }}>
                      <Star size={CO_ICON.nho} aria-hidden="true" />
                    </button>
                  )}
                  <button type="button" aria-label="Bỏ ảnh này" title="Bỏ ảnh này"
                          onClick={() => bo(url)}
                          className="grid h-7 w-7 place-items-center rounded-full text-white"
                          style={{ background: 'rgba(0,0,0,.55)' }}>
                    <Trash2 size={CO_ICON.nho} aria-hidden="true" />
                  </button>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <details>
        <summary className="cursor-pointer text-body font-semibold" style={{ color: 'var(--text-muted)' }}>
          Hoặc chọn từ kho ảnh mẫu (chỉ để thử nhanh, không dùng cho tin thật)
        </summary>
        <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {photoPool.map((url) => {
            const on = photos.includes(url)
            return (
              <button key={url} type="button" aria-pressed={on}
                      onClick={() => (on ? bo(url) : them([url]))}
                      className="relative aspect-[4/3] overflow-hidden rounded-lg border-2 transition-colors"
                      style={{ borderColor: on ? 'var(--pf)' : '#e9ecef' }}>
                <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" />
                {on && (
                  <span className="absolute left-1 top-1 grid h-6 min-w-6 place-items-center rounded-full px-1 text-meta font-bold text-white"
                        style={{ background: 'var(--pf)' }}>
                    ✓
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </details>
    </div>
  )
}

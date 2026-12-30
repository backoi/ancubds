'use client'
import { useState } from 'react'
import { useHopThoai } from '@/components/ui/useHopThoai'
import { RotateCw, X, ZoomIn } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

type Doc = {
  id: string; docType: string; label: string; fileUrl: string; fileName: string
  ocrConfidence: number | null; ocrData: string | null
}

export function DocViewer({ docs }: { docs: Doc[] }) {
  const [active, setActive] = useState(0)
  const [zoom, setZoom] = useState(false)
  const khungZoom = useHopThoai(zoom, () => setZoom(false))
  const [rot, setRot] = useState(0)

  if (!docs.length) {
    return <p className="text-body" style={{ color: 'var(--pending)' }}>Chưa có giấy tờ nào được nộp.</p>
  }

  const d = docs[active]
  const ocr = d.ocrData ? (JSON.parse(d.ocrData) as Record<string, string>) : null

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {docs.map((doc, i) => (
          <button
            key={doc.id}
            onClick={() => { setActive(i); setRot(0) }}
            aria-pressed={i === active}
            className="inline-flex h-9 items-center rounded-full border px-3.5 text-meta font-semibold transition-colors"
            style={{
              borderColor: i === active ? 'var(--primary)' : 'var(--border-strong)',
              background: i === active ? 'var(--primary-soft)' : 'transparent',
              color: i === active ? 'var(--primary-text)' : 'var(--text-muted)',
            }}
          >
            {doc.label}
          </button>
        ))}
      </div>

      <div className="mt-2.5 flex items-center gap-1.5">
        <button onClick={() => setRot((r) => (r + 90) % 360)} className="btn btn-sm btn-outline" title="Xoay ảnh">
          <RotateCw size={CO_ICON.vua} strokeWidth={NET_ICON} aria-hidden="true" />
          Xoay
        </button>
        <button onClick={() => setZoom(true)} className="btn btn-sm btn-outline" title="Xem ảnh lớn">
          <ZoomIn size={CO_ICON.vua} strokeWidth={NET_ICON} aria-hidden="true" />
          Phóng to
        </button>
        {d.ocrConfidence !== null && (
          <span
            className="badge ml-auto"
            style={{
              background: d.ocrConfidence >= 0.9 ? 'var(--verified-soft)' : d.ocrConfidence >= 0.8 ? 'var(--pending-soft)' : 'var(--danger-soft)',
              color: d.ocrConfidence >= 0.9 ? 'var(--verified)' : d.ocrConfidence >= 0.8 ? 'var(--pending)' : 'var(--danger)',
            }}
          >
            OCR {(d.ocrConfidence * 100).toFixed(0)}%
          </span>
        )}
      </div>

      <button
        onClick={() => setZoom(true)}
        className="mt-2 block w-full overflow-hidden rounded-[var(--radius-sm)] border"
        style={{ borderColor: 'var(--border)', background: 'var(--bg-muted)' }}
        aria-label="Xem ảnh giấy tờ lớn"
      >
        <img
          src={d.fileUrl}
          alt={d.label}
          className="max-h-[300px] w-full object-contain transition-transform"
          style={{ transform: `rotate(${rot}deg)` }}
        />
      </button>
      <p className="mt-1 truncate text-meta" style={{ color: 'var(--text-subtle)' }}>{d.fileName}</p>

      {ocr && (
        <div className="mt-2.5">
          <h4 className="text-meta font-bold uppercase tracking-wide" style={{ color: 'var(--text-subtle)' }}>
            Dữ liệu OCR trích xuất
          </h4>
          <dl className="mt-1 space-y-0.5 text-body">
            {Object.entries(ocr).map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-2">
                <dt style={{ color: 'var(--text-muted)' }}>{OCR_LABELS[k] ?? k}</dt>
                <dd className="text-right font-mono font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-1 text-meta" style={{ color: 'var(--text-subtle)' }}>
            Luôn đối chiếu với ảnh gốc. OCR có thể đọc sai số thửa và diện tích.
          </p>
        </div>
      )}

      {zoom && (
        <div ref={khungZoom} role="dialog" aria-modal="true" aria-label="Xem giấy tờ phóng to"
             className="hien-nen fixed inset-0 z-[200] grid place-items-center p-4" style={{ background: 'rgba(6,9,16,.95)' }}>
          <button onClick={() => setZoom(false)} className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full text-white" style={{ background: 'rgba(255,255,255,.14)' }} aria-label="Đóng">
            <X size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />
          </button>
          <div className="absolute left-4 top-4 flex gap-2">
            <button onClick={() => setRot((r) => (r + 90) % 360)} className="btn btn-sm" style={{ background: 'rgba(255,255,255,.16)', color: '#fff' }}>Xoay</button>
            <span className="badge" style={{ background: 'rgba(255,255,255,.16)', color: '#fff' }}>{d.label}</span>
          </div>
          <img src={d.fileUrl} alt={d.label} className="max-h-[88dvh] max-w-[92vw] object-contain" style={{ transform: `rotate(${rot}deg)` }} />
        </div>
      )}
    </div>
  )
}

const OCR_LABELS: Record<string, string> = {
  so_so: 'Số giấy chứng nhận',
  so_thua: 'Số thửa',
  so_to_ban_do: 'Số tờ bản đồ',
  dien_tich: 'Diện tích (m²)',
  chu_so_huu: 'Chủ sở hữu',
  muc_dich: 'Mục đích sử dụng',
  thoi_han: 'Thời hạn',
  so_cccd: 'Số CCCD',
  ho_ten: 'Họ tên',
  ngay_sinh: 'Ngày sinh',
}

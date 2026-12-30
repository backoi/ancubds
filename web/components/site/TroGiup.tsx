'use client'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import {
  X, Check, Headset, MessageSquareHeart,
  Angry, Frown, Meh, Smile, Laugh, ChevronRight,
} from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

type Man = 'dong' | 'menu' | 'danhgia' | 'hotro'

const MUC_DIEM = [
  { diem: 1, icon: Angry, nhan: 'Rất không hài lòng' },
  { diem: 2, icon: Frown, nhan: 'Không hài lòng' },
  { diem: 3, icon: Meh, nhan: 'Bình thường' },
  { diem: 4, icon: Smile, nhan: 'Hài lòng' },
  { diem: 5, icon: Laugh, nhan: 'Rất hài lòng' },
]

export function TroGiup() {
  const [man, setMan] = useState<Man>('dong')
  const [diem, setDiem] = useState<number | null>(null)
  const [loiNhan, setLoiNhan] = useState('')
  const [ten, setTen] = useState('')
  const [sdt, setSdt] = useState('')
  const [email, setEmail] = useState('')
  const [noiDung, setNoiDung] = useState('')
  const [dangGui, setDangGui] = useState(false)
  const [xong, setXong] = useState<null | 'danhgia' | 'hotro'>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const path = usePathname()

  const dong = useCallback(() => {
    setMan('dong'); setLoi(null)
    if (xong) {
      setXong(null); setDiem(null); setLoiNhan('')
      setTen(''); setSdt(''); setEmail(''); setNoiDung('')
    }
  }, [xong])

  useEffect(() => {
    if (man === 'dong') return
    const phim = (e: KeyboardEvent) => { if (e.key === 'Escape') dong() }
    document.addEventListener('keydown', phim)
    return () => document.removeEventListener('keydown', phim)
  }, [man, dong])

  async function gui(kind: 'DANH_GIA' | 'HO_TRO', e?: React.FormEvent) {
    e?.preventDefault()
    setDangGui(true); setLoi(null)
    try {
      const r = await fetch('/api/phan-hoi', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          kind === 'DANH_GIA'
            ? { kind, score: diem, message: loiNhan, path }
            : { kind, name: ten, phone: sdt, email, message: noiDung, path }
        ),
      })
      const d = await r.json()
      if (!d.ok) { setLoi(d.error ?? 'Không gửi được, thử lại giúp tôi.'); return }
      setXong(kind === 'DANH_GIA' ? 'danhgia' : 'hotro')
    } catch {
      setLoi('Mất kết nối. Kiểm tra mạng rồi thử lại.')
    } finally {
      setDangGui(false)
    }
  }

  if (man === 'dong') {
    return (
      <button
        type="button"
        onClick={() => setMan('menu')}
        aria-label="Trợ giúp"
        className="fixed bottom-5 right-5 z-[70] flex items-center justify-center gap-2 rounded-full p-3.5 text-body font-bold text-white shadow-lg transition-transform hover:scale-[0.98] sm:py-3 sm:pl-4 sm:pr-5"
        style={{
          background: 'linear-gradient(135deg, var(--primary) 0%, #0b3f80 100%)',
          transform: 'scale(0.95)',
          transformOrigin: 'bottom right',
        }}
      >
        <Headset size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />
        <span className="hidden sm:inline">Trợ giúp</span>
      </button>
    )
  }

  return (
    <div
      role="dialog"
      aria-label="Trợ giúp"
      className="fixed bottom-5 right-5 z-[95] w-[min(23rem,calc(100vw-2.5rem))] overflow-hidden rounded-xl"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)' }}
    >
      <div className="flex items-center gap-2.5 px-4 py-3 text-white"
           style={{ background: 'linear-gradient(135deg, var(--primary) 0%, #0b3f80 100%)' }}>
        <Headset size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
        <p className="min-w-0 flex-1 truncate text-body font-bold">
          {man === 'danhgia' ? 'Góp ý trải nghiệm' : man === 'hotro' ? 'Yêu cầu hỗ trợ' : 'Chúng tôi giúp gì được bạn?'}
        </p>
        <button type="button" onClick={dong} aria-label="Đóng"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full transition-colors hover:bg-[rgba(255,255,255,.2)]">
          <X size={CO_ICON.vua} strokeWidth={NET_ICON} aria-hidden="true" />
        </button>
      </div>

      {xong ? (
        <div className="p-6 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full"
                style={{ background: 'var(--verified-soft)', color: 'var(--verified)' }}>
            <Check size={CO_ICON.rong} strokeWidth={2.5} aria-hidden="true" />
          </span>
          <p className="mt-3 text-body font-bold">
            {xong === 'danhgia' ? 'Đã nhận góp ý của bạn' : 'Đã nhận yêu cầu'}
          </p>
          <p className="mt-1 text-meta" style={{ color: 'var(--text-muted)' }}>
            {xong === 'danhgia' ? 'Cảm ơn bạn đã dành thời gian.' : `Bộ phận hỗ trợ sẽ liên hệ lại số ${sdt}.`}
          </p>
          <button type="button" onClick={dong} className="btn btn-outline btn-sm mt-4">Đóng</button>
        </div>
      ) : man === 'menu' ? (
        <ul className="p-2">
          {[
            { man: 'hotro' as const, icon: Headset, ten: 'Cần hỗ trợ', mo: 'Để lại số, chúng tôi gọi lại' },
            { man: 'danhgia' as const, icon: MessageSquareHeart, ten: 'Góp ý trải nghiệm', mo: 'Chấm điểm và nói cho chúng tôi biết' },
          ].map((m) => (
            <li key={m.man}>
              <button type="button" onClick={() => setMan(m.man)}
                      className="flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-[var(--bg-subtle)]">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full"
                      style={{ background: 'var(--primary-soft)', color: 'var(--primary-text)' }}>
                  <m.icon size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-bold">{m.ten}</span>
                  <span className="block text-meta" style={{ color: 'var(--text-muted)' }}>{m.mo}</span>
                </span>
                <ChevronRight size={CO_ICON.vua} strokeWidth={NET_ICON} aria-hidden="true"
                              style={{ color: 'var(--text-subtle)' }} />
              </button>
            </li>
          ))}
        </ul>
      ) : man === 'danhgia' ? (
        <div className="p-4">
          <p className="text-body font-semibold">Trải nghiệm của bạn trên An Cư thế nào?</p>
          <div className="mt-3 flex items-center justify-between gap-1">
            {MUC_DIEM.map((m) => {
              const chon = diem === m.diem
              return (
                <button key={m.diem} type="button" onClick={() => setDiem(m.diem)}
                        aria-pressed={chon} aria-label={m.nhan} title={m.nhan}
                        className="grid h-11 w-11 place-items-center rounded-full border-2 transition-all"
                        style={{
                          borderColor: chon ? 'var(--primary)' : 'var(--border-strong)',
                          background: chon ? 'var(--primary-soft)' : 'transparent',
                          color: chon ? 'var(--primary-text)' : 'var(--text-muted)',
                          transform: chon ? 'scale(1.08)' : 'none',
                        }}>
                  <m.icon size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />
                </button>
              )
            })}
          </div>
          <div className="mt-1.5 flex justify-between text-caption" style={{ color: 'var(--text-subtle)' }}>
            <span>Rất không hài lòng</span><span>Rất hài lòng</span>
          </div>

          {diem !== null && (
            <label className="mt-3 block">
              <span className="mb-1 block text-caption font-semibold">
                Điều gì khiến bạn thấy vậy? <span style={{ color: 'var(--text-subtle)' }}>(không bắt buộc)</span>
              </span>
              <textarea className="textarea min-h-[4.5rem]" value={loiNhan} maxLength={2000}
                        onChange={(e) => setLoiNhan(e.target.value)}
                        placeholder={diem <= 2 ? 'Chỗ nào làm bạn khó chịu nhất?' : 'Điều gì bạn thấy hữu ích?'} />
            </label>
          )}
          {loi && <p className="mt-2 text-meta" role="alert" style={{ color: 'var(--danger)' }}>{loi}</p>}
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => setMan('menu')} className="btn btn-outline btn-sm">Quay lại</button>
            <button type="button" onClick={() => gui('DANH_GIA')} disabled={!diem || dangGui}
                    className="btn btn-primary flex-1">
              {dangGui ? 'Đang gửi…' : 'Gửi góp ý'}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => gui('HO_TRO', e)} className="space-y-3 p-4">
          <label className="block">
            <span className="mb-1 block text-caption font-semibold">Họ và tên <span style={{ color: 'var(--danger)' }}>*</span></span>
            <input className="input" value={ten} onChange={(e) => setTen(e.target.value)}
                   required maxLength={80} autoComplete="name" placeholder="Nguyễn Văn A" />
          </label>
          <label className="block">
            <span className="mb-1 block text-caption font-semibold">Số điện thoại <span style={{ color: 'var(--danger)' }}>*</span></span>
            <input className="input" value={sdt} onChange={(e) => setSdt(e.target.value)}
                   required maxLength={20} type="tel" inputMode="tel" autoComplete="tel" placeholder="09xxxxxxxx" />
          </label>
          <label className="block">
            <span className="mb-1 block text-caption font-semibold">Email <span style={{ color: 'var(--text-subtle)' }}>(không bắt buộc)</span></span>
            <input className="input" value={email} onChange={(e) => setEmail(e.target.value)}
                   maxLength={120} type="email" autoComplete="email" spellCheck={false} placeholder="ban@email.com" />
          </label>
          <label className="block">
            <span className="mb-1 block text-caption font-semibold">Cần hỗ trợ việc gì?</span>
            <textarea className="textarea min-h-[4rem]" value={noiDung} maxLength={2000}
                      onChange={(e) => setNoiDung(e.target.value)} placeholder="Mô tả ngắn gọn…" />
          </label>
          {loi && <p className="text-meta" role="alert" style={{ color: 'var(--danger)' }}>{loi}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => setMan('menu')} className="btn btn-outline btn-sm">Quay lại</button>
            <button type="submit" disabled={dangGui} className="btn btn-primary flex-1">
              {dangGui ? 'Đang gửi…' : 'Gửi yêu cầu'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

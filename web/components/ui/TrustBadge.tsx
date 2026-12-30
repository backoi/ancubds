import Link from 'next/link'
import { formatDate } from '@/lib/domain/format'
import { LEGAL_STATUS } from '@/lib/domain/status'
import { TIER_LABEL, TIER_TONE, type Tier } from '@/lib/domain/legal-score'
import { mucXacThuc } from '@/lib/domain/trust'
import { Check, AlertCircle, Minus } from 'lucide-react'
import { CO_ICON, NET_ICON, NET_ICON_DAM } from '@/components/ui/icon'

export function TrustPill({
  legalStatus, nationalCode, legalTier, legalScore, gonGang = false,
}: {
  legalStatus: string
  nationalCode?: string | null
  legalTier?: string | null
  legalScore?: number | null
  gonGang?: boolean
}) {
  if (legalTier === 'FULL' || legalTier === 'BASIC') {
    const t = legalTier as Tier
    const day = `${TIER_LABEL[t]}${t === 'FULL' && nationalCode ? ' · mã QG' : ''}`
    return (
      <span className={`badge badge-${TIER_TONE[t]}`}
            title={legalScore ? `${day} — ${legalScore}/100 điểm xác thực` : day}>
        {t === 'FULL' && <CheckIcon />}
        {gonGang ? (t === 'FULL' ? 'Đã xác thực' : TIER_LABEL[t]) : TIER_LABEL[t]}
        {!gonGang && t === 'FULL' && nationalCode ? <span className="opacity-70">· mã QG</span> : null}
      </span>
    )
  }
  if (legalTier === 'FAIL') {
    return <span className="badge badge-muted">{gonGang ? 'Chưa đạt' : 'Chưa đạt mức xác thực'}</span>
  }

  if (legalStatus === 'VERIFIED') {
    return (
      <span className="badge badge-verified">
        <CheckIcon />
        Đã xác thực
        {nationalCode ? <span className="opacity-70">· mã QG</span> : null}
      </span>
    )
  }
  const s = LEGAL_STATUS[legalStatus]
  if (!s) return null
  return <span className={`badge badge-${s.tone === 'verified' ? 'muted' : s.tone}`}>Chưa xác thực</span>
}

export function TrustPanel({
  legalStatus, verifiedAt, nationalCode, ownerVerified, legalTier,
}: {
  legalStatus: string
  verifiedAt?: Date | null
  nationalCode?: string | null
  ownerVerified?: boolean
  legalTier?: string | null
}) {
  const muc = mucXacThuc({ legalTier, legalStatus })
  const verified = muc !== null
  const dayDu = muc === 'FULL'

  const checks = [
    { ok: verified, label: 'Giấy tờ sở hữu hợp lệ, đọc được và đầy đủ' },
    { ok: dayDu && !!ownerVerified, label: 'Tên chủ sở hữu khớp với CCCD đã định danh' },
    { ok: dayDu && !!nationalCode, label: 'Đối chiếu mã định danh bất động sản quốc gia' },
    { ok: verified, label: 'Không phát hiện trùng lặp với tài sản khác trên sàn' },
  ]

  return (
    <section
      className="rounded-[var(--radius-lg)] border p-4 sm:p-5"
      style={{
        borderColor: verified ? 'var(--verified)' : 'var(--border-strong)',
        background: verified ? 'var(--verified-soft)' : 'var(--bg-subtle)',
      }}
      aria-labelledby="trust-heading"
    >
      <div className="flex items-start gap-3">
        <span
          className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full"
          style={{ background: verified ? 'var(--verified)' : 'var(--border-strong)' }}
        >
          {verified ? (
            <Check size={CO_ICON.rong} stroke="#fff" strokeWidth={NET_ICON} aria-hidden="true" />
          ) : (
            <AlertCircle size={CO_ICON.rong} stroke="#fff" strokeWidth={NET_ICON} aria-hidden="true" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <h2 id="trust-heading" className="text-title font-bold" style={{ color: verified ? 'var(--verified)' : 'var(--text)' }}>
            {dayDu
              ? 'Tài sản đã được sàn xác thực pháp lý'
              : verified
                ? 'Tài sản đã được sàn kiểm tra cơ bản'
                : 'Tài sản chưa qua thẩm định pháp lý'}
          </h2>

          {verified ? (
            <>
              <ul className="mt-2.5 space-y-1.5">
                {checks.map((c) => (
                  <li key={c.label} className="flex items-start gap-2 text-base" style={{ color: 'var(--text)' }}>
                    {c.ok ? <CheckIcon className="mt-[3px] shrink-0" /> : <DashIcon className="mt-[3px] shrink-0" />}
                    <span style={{ opacity: c.ok ? 1 : 0.55 }}>{c.label}</span>
                  </li>
                ))}
              </ul>
              {verifiedAt && (
                <p className="mt-2.5 text-body" style={{ color: 'var(--text-muted)' }}>
                  Thẩm định ngày {formatDate(verifiedAt)}
                  {nationalCode ? ` · Mã định danh ${nationalCode}` : ''}
                </p>
              )}
            </>
          ) : (
            <p className="mt-1.5 text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Hồ sơ của tài sản này đang trong quy trình kiểm tra, hoặc chủ tài sản chưa nộp đủ giấy tờ.
              Sàn chưa đối chiếu quyền sở hữu. Hãy tự kiểm tra kỹ hồ sơ trước khi đặt cọc.
            </p>
          )}

          <p className="mt-3 border-t pt-2.5 text-body leading-relaxed" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
            Sàn <strong>không</strong> thẩm định giá trị tài sản, <strong>không</strong> bảo đảm chất lượng xây dựng
            và <strong>không</strong> thay thế thủ tục công chứng.{' '}
            <Link href="/xac-thuc-nghia-la-gi" className="link">Nhãn xác thực nghĩa là gì?</Link>
          </p>
        </div>
      </div>
    </section>
  )
}

function CheckIcon({ className = '' }: { className?: string }) {
  return (
    <Check className={className} size={CO_ICON.nho} strokeWidth={NET_ICON_DAM} aria-hidden="true" />
  )
}
function DashIcon({ className = '' }: { className?: string }) {
  return (
    <Minus className={className} size={CO_ICON.nho} strokeWidth={NET_ICON_DAM} aria-hidden="true" />
  )
}

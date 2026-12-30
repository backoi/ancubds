'use client'
import { useMemo, useState } from 'react'
import { formatPrice } from '@/lib/domain/format'

export function MortgageCalc({
  priceVnd,
  choNhapGia = false,
}: {
  priceVnd: number
  choNhapGia?: boolean
}) {
  const [gia, setGia] = useState(priceVnd)
  const [ltvPct, setLtvPct] = useState(70)
  const [years, setYears] = useState(20)
  const [ratePct, setRatePct] = useState(9.5)
  const [method, setMethod] = useState<'DECLINING' | 'EQUAL'>('DECLINING')

  const loan = (gia * ltvPct) / 100
  const months = years * 12
  const r = ratePct / 100 / 12

  const result = useMemo(() => {
    if (loan <= 0 || months <= 0) return null
    const principalPerMonth = loan / months

    if (method === 'EQUAL') {
      const pay = r > 0 ? (loan * r) / (1 - Math.pow(1 + r, -months)) : loan / months
      return { first: pay, last: pay, totalInterest: pay * months - loan, principalPerMonth }
    }
    const firstInterest = loan * r
    const lastInterest = principalPerMonth * r
    const totalInterest = ((firstInterest + lastInterest) * months) / 2
    return {
      first: principalPerMonth + firstInterest,
      last: principalPerMonth + lastInterest,
      totalInterest,
      principalPerMonth,
    }
  }, [loan, months, r, method])

  return (
    <div className="card p-4">
      <h3 className="text-title font-bold">Tính khoản vay tham khảo</h3>

      <div className="mt-3 space-y-3">
        {choNhapGia && (
          <label className="block">
            <span className="label">Giá nhà</span>
            <input
              className="input" type="text" inputMode="numeric"
              value={gia ? gia.toLocaleString('vi-VN') : ''}
              placeholder="Ví dụ: 3.500.000.000"
              onChange={(e) => {
                const n = Number(e.target.value.replace(/[^\d]/g, ''))
                setGia(Number.isFinite(n) ? n : 0)
              }}
            />
          </label>
        )}
        <Slider label="Tỉ lệ vay" value={ltvPct} min={0} max={80} step={5} suffix="%" onChange={setLtvPct}
          hint={loan > 0
            ? `Vay ${formatPrice(loan)} · tự có ${formatPrice(gia - loan)}`
            : `Không vay · tự có toàn bộ ${formatPrice(gia)}`} />
        <Slider label="Thời hạn" value={years} min={1} max={30} step={1} suffix=" năm" onChange={setYears} />
        <Slider label="Lãi suất" value={ratePct} min={4} max={16} step={0.1} suffix="%/năm" onChange={setRatePct} />

        <div>
          <span className="label">Phương thức trả</span>
          <div className="flex gap-1.5">
            {([['DECLINING', 'Dư nợ giảm dần'], ['EQUAL', 'Gốc + lãi đều']] as const).map(([code, label]) => (
              <button
                key={code}
                onClick={() => setMethod(code)}
                aria-pressed={method === code}
                className="flex-1 rounded-[var(--radius-sm)] border px-2 py-1.5 text-body font-semibold transition-colors"
                style={{
                  borderColor: method === code ? 'var(--primary)' : 'var(--border-strong)',
                  background: method === code ? 'var(--primary-soft)' : 'transparent',
                  color: method === code ? 'var(--primary-text)' : 'var(--text-muted)',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {result && (
        <dl className="mt-3.5 space-y-2 border-t pt-3 text-base" style={{ borderColor: 'var(--border)' }}>
          <Row label={method === 'EQUAL' ? 'Trả hằng tháng' : 'Tháng đầu'} value={formatPrice(result.first)} strong />
          {method === 'DECLINING' && <Row label="Tháng cuối" value={formatPrice(result.last)} />}
          <Row label="Tổng lãi phải trả" value={formatPrice(result.totalInterest)} />
          <Row label="Tổng phải trả" value={formatPrice(loan + result.totalInterest)} />
        </dl>
      )}

      <p className="mt-2.5 text-meta leading-relaxed" style={{ color: 'var(--text-subtle)' }}>
        Số liệu chỉ để tham khảo, chưa gồm phí bảo hiểm và phí thu xếp vốn.
        Lãi suất thực tế do ngân hàng quyết định theo hồ sơ của bạn.
      </p>
    </div>
  )
}

function Slider({ label, value, min, max, step, suffix, onChange, hint }: {
  label: string; value: number; min: number; max: number; step: number
  suffix: string; onChange: (v: number) => void; hint?: string
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="label mb-0">{label}</span>
        <span className="text-base font-bold">{value}{suffix}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        className="mt-1 w-full accent-[var(--primary)]"
      />
      {hint && <p className="text-meta" style={{ color: 'var(--text-subtle)' }}>{hint}</p>}
    </div>
  )
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
      <dd className={strong ? 'text-title font-bold' : 'font-semibold'} style={strong ? { color: 'var(--accent)' } : undefined}>
        {value}
      </dd>
    </div>
  )
}

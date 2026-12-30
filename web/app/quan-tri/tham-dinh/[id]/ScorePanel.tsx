'use client'
import { useMemo, useState, useTransition } from 'react'
import {
  CRITERIA, GATES, GROUP_LABEL, TIER_LABEL, TIER_TONE, DEFAULT_CONFIG,
  scoreLegalCase, improvementHint,
  type CriterionCode, type Group,
} from '@/lib/domain/legal-score'
import type { AutoFact } from '@/lib/data/legal-score-auto'
import type { SavedScore } from '@/lib/data/legal-score-service'
import { saveLegalScore } from './score-actions'

const AUTO = new Set(CRITERIA.filter((c) => c.auto).map((c) => c.code))

export function ScorePanel({
  caseId, initial, facts, readOnly,
}: {
  caseId: string
  initial: SavedScore
  facts: AutoFact[]
  readOnly: boolean
}) {
  const [gates, setGates] = useState(initial.gates)
  const [criteria, setCriteria] = useState(initial.criteria)
  const [pending, start] = useTransition()
  const [msg, setMsg] = useState<string | null>(null)

  const factOf = (c: CriterionCode) => facts.find((f) => f.code === c)

  const effective = useMemo(() => {
    const e: Partial<Record<CriterionCode, boolean>> = {}
    for (const c of CRITERIA) e[c.code] = AUTO.has(c.code) ? (factOf(c.code)?.passed ?? false) : Boolean(criteria[c.code])
    return e
  }, [criteria, facts]) // eslint-disable-line react-hooks/exhaustive-deps

  const r = useMemo(() => scoreLegalCase(gates, effective), [gates, effective])
  const hint = improvementHint(r)

  const save = () => {
    setMsg(null)
    start(async () => {
      const res = await saveLegalScore(caseId, { gates, criteria, notes: initial.notes ?? {} })
      setMsg(res.ok ? `Đã lưu — ${res.percent}đ, ${TIER_LABEL[(res.tier ?? 'FAIL') as keyof typeof TIER_LABEL]}` : (res.error ?? 'Lỗi'))
    })
  }

  return (
    <section className="card p-4">
      <h2 className="text-title font-bold">Chấm điểm xác thực</h2>
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="text-body" style={{ color: 'var(--text-subtle)' }}>
          {r.gatesOk ? `${r.earned}/${r.possible} điểm thô` : `thiếu ${r.failedGates.length} điều kiện bắt buộc`}
        </span>
        <ScoreDial percent={r.percent} tier={r.tier} gatesOk={r.gatesOk} />
      </div>

      <div className="mt-4">
        <p className="mb-1.5 text-body font-bold" style={{ color: 'var(--danger)' }}>
          Điều kiện bắt buộc — thiếu một mục là dừng, không chấm tiếp
        </p>
        <ul className="space-y-1.5">
          {GATES.map((g) => (
            <li key={g.code}>
              <Check
                on={Boolean(gates[g.code])}
                disabled={readOnly || pending}
                onClick={() => setGates((s) => ({ ...s, [g.code]: !s[g.code] }))}
                label={g.label}
                hint={g.why}
                tone="verified"
                blocking={!gates[g.code]}
              />
            </li>
          ))}
        </ul>
      </div>

      <div className="divider my-4" />

      {(['A', 'B', 'C', 'D'] as Group[]).map((g) => {
        const items = CRITERIA.filter((c) => c.group === g)
        const skipped = g === 'D' && !DEFAULT_CONFIG.nationalApiAvailable
        return (
          <div key={g} className="mb-4">
            <p className="mb-1.5 flex items-baseline justify-between text-body font-bold">
              <span>{GROUP_LABEL[g]}</span>
              <span style={{ color: 'var(--text-subtle)' }}>
                {skipped ? 'chưa tính — chờ API quốc gia' : `${r.byGroup[g].earned}/${r.byGroup[g].possible}đ`}
              </span>
            </p>
            <ul className="space-y-1.5" style={skipped ? { opacity: 0.5 } : undefined}>
              {items.map((c) => {
                const isAuto = AUTO.has(c.code)
                const f = factOf(c.code)
                return (
                  <li key={c.code}>
                    <Check
                      on={Boolean(effective[c.code])}
                      disabled={readOnly || pending || isAuto || skipped}
                      onClick={() => setCriteria((s) => ({ ...s, [c.code]: !s[c.code] }))}
                      label={`${c.label} · ${c.points}đ`}
                      hint={isAuto ? `Máy chấm: ${f?.detail ?? '—'}` : c.hint}
                      auto={isAuto}
                    />
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}

      {hint && (
        <p className="rounded-[var(--radius-sm)] p-3 text-body"
           style={{ background: 'var(--pending-soft)', color: 'var(--pending)' }}>
          {hint}
        </p>
      )}

      {!readOnly && (
        <div className="mt-3 flex items-center gap-2">
          <button onClick={save} disabled={pending} className="btn btn-primary btn-sm">
            {pending ? 'Đang lưu…' : 'Lưu điểm'}
          </button>
          {msg && <span className="text-body" style={{ color: 'var(--text-muted)' }}>{msg}</span>}
        </div>
      )}
    </section>
  )
}

function ScoreDial({ percent, tier, gatesOk }: { percent: number; tier: keyof typeof TIER_LABEL; gatesOk: boolean }) {
  const tone = TIER_TONE[tier]
  return (
    <div className="shrink-0 text-right">
      <div className="text-display font-bold leading-none" style={{ color: `var(--${tone})` }}>
        {gatesOk ? `${percent}` : '—'}
        {gatesOk && <span className="text-base">/100</span>}
      </div>
      <span className={`badge badge-${tone} mt-1`}>{gatesOk ? TIER_LABEL[tier] : 'Chưa qua cổng bắt buộc'}</span>
    </div>
  )
}

function Check({
  on, onClick, label, hint, disabled, tone = 'primary', auto, blocking,
}: {
  on: boolean; onClick: () => void; label: string; hint?: string
  disabled?: boolean; tone?: string; auto?: boolean
  blocking?: boolean
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on}
            className="flex w-full items-start gap-2.5 rounded-[var(--radius-sm)] p-1.5 text-left transition-colors disabled:cursor-default"
            style={{ background: blocking ? 'var(--danger-soft)' : on ? `var(--${tone}-soft)` : 'transparent' }}>
      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 text-caption font-bold"
            style={{
              borderColor: blocking ? 'var(--danger)' : on ? `var(--${tone})` : 'var(--border-strong)',
              background: on ? `var(--${tone})` : 'transparent', color: '#fff',
            }}>
        {on ? '✓' : ''}
      </span>
      <span className="min-w-0">
        <span className="block text-body font-medium">
          {label}
          {auto && <span className="badge badge-muted ml-1.5">máy chấm</span>}
        </span>
        {hint && <span className="mt-0.5 block text-meta" style={{ color: 'var(--text-subtle)' }}>{hint}</span>}
      </span>
    </button>
  )
}

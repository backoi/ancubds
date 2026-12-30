import type { Metadata } from 'next'
import { batBuocNoiBo } from '@/lib/auth/guard'
import { LAM_KIEM_DUYET } from '@/lib/auth/quyen-quan-tri'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getLegalCase, getDistrictPriceMedian, DOC_CHECKLIST, DOC_LABELS } from '@/lib/data/legal'
import { LEGAL_STATUS, RISK_FLAGS } from '@/lib/domain/status'
import { directionLabel, legalDocLabel, propertyTypeLabel } from '@/lib/domain/taxonomy'
import { formatArea, formatDateTime, formatPriceByTx, formatPricePerSqm, timeAgo , formatDecimal} from '@/lib/domain/format'
import { DecisionPanel } from './DecisionPanel'
import { DocViewer } from './DocViewer'
import { ScorePanel } from './ScorePanel'
import { autoFactsForProperty, parseSaved } from '@/lib/data/legal-score-service'
import { ChevronLeft } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

export const metadata: Metadata = { title: 'Thẩm định hồ sơ', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function CaseDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [c, user] = await Promise.all([getLegalCase(id), batBuocNoiBo(LAM_KIEM_DUYET)])
  if (!c) notFound()

  const p = c.property
  const listing = p.listings[0]
  const flags = c.riskFlags.split(',').filter(Boolean)
  const meta = LEGAL_STATUS[c.status]
  const auto = c.autoCheckResult ? JSON.parse(c.autoCheckResult) : null
  const national = c.nationalLookup ? JSON.parse(c.nationalLookup) : null
  const benchmark = listing ? await getDistrictPriceMedian(p.wardName, listing.transactionType) : null

  const [autoFacts, savedScore] = await Promise.all([
    autoFactsForProperty(p.id),
    Promise.resolve(parseSaved(c.scoreJson)),
  ])

  const checklist = DOC_CHECKLIST[listing?.transactionType ?? 'SALE'] ?? DOC_CHECKLIST.SALE
  const uploadedTypes = new Set(p.documents.map((d) => d.docType))

  const sodo = p.documents.find((d) => d.docType === 'SO_DO')
  const cccd = p.documents.find((d) => d.docType === 'CCCD')
  const sodoOcr = sodo?.ocrData ? JSON.parse(sodo.ocrData) : null
  const cccdOcr = cccd?.ocrData ? JSON.parse(cccd.ocrData) : null

  const ppsm = listing ? listing.priceVnd / p.areaSqm : 0
  const priceDeviation = benchmark && ppsm ? ((ppsm - benchmark.median) / benchmark.median) * 100 : null

  const isMine = c.assignedToId === user!.id
  const isOpen = ['SUBMITTED', 'AUTO_CHECKING', 'MANUAL_REVIEW', 'INFO_REQUESTED', 'ESCALATED'].includes(c.status)
  const overdue = c.slaDueAt && c.slaDueAt < new Date()

  return (
    <div className="container-app py-5">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href="/quan-tri/tham-dinh" className="btn btn-sm btn-ghost">
          <ChevronLeft size={CO_ICON.vua} strokeWidth={NET_ICON} aria-hidden="true" />
          Hàng đợi
        </Link>
        <span className={`badge badge-${meta?.tone ?? 'muted'}`}>{meta?.label ?? c.status}</span>
        <span className={`badge ${c.priority === 1 ? 'badge-danger' : c.priority === 2 ? 'badge-pending' : 'badge-muted'}`}>
          {c.priority === 1 ? 'Ưu tiên cao' : c.priority === 2 ? 'Ưu tiên thường' : 'Ưu tiên thấp'}
        </span>
        {overdue && <span className="badge badge-danger">Quá hạn SLA</span>}
        <span className="ml-auto text-body" style={{ color: 'var(--text-muted)' }}>
          {p.code} · nộp {timeAgo(c.submittedAt)}
          {c.slaDueAt ? ` · hạn ${formatDateTime(c.slaDueAt)}` : ''}
        </span>
      </div>

      <h1 className="text-head font-bold">
        {listing?.title ?? `${propertyTypeLabel(p.propertyType)} ${p.code}`}
      </h1>
      <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
        {p.addressLine}, {p.wardName}, {p.provinceName}
      </p>

      {flags.length > 0 && (
        <div className="mt-3 rounded-[var(--radius)] border p-3" style={{ borderColor: 'var(--pending)', background: 'var(--pending-soft)' }}>
          <h2 className="text-base font-bold" style={{ color: 'var(--pending)' }}>
            {flags.length} cảnh báo cần kiểm tra kỹ
          </h2>
          <ul className="mt-1.5 space-y-1">
            {flags.map((f) => (
              <li key={f} className="text-body">
                <strong>{RISK_FLAGS[f]?.label ?? f}</strong>
                {RISK_FLAGS[f]?.desc ? ` — ${RISK_FLAGS[f].desc}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1fr_340px]">
        <section className="card p-4">
          <h2 className="text-title font-bold">1 · Hồ sơ giấy tờ</h2>
          <p className="mt-0.5 text-body" style={{ color: 'var(--text-muted)' }}>
            Checklist {c.checklistVersion} · {p.documents.length} tệp đã nộp
          </p>

          <ul className="mt-3 space-y-1.5">
            {checklist.map((item) => {
              const ok = uploadedTypes.has(item.code)
              return (
                <li key={item.code} className="flex items-start gap-2 text-body">
                  <span className="mt-0.5 shrink-0" style={{ color: ok ? 'var(--verified)' : item.required ? 'var(--danger)' : 'var(--text-subtle)' }}>
                    {ok ? '✓' : item.required ? '✗' : '–'}
                  </span>
                  <span style={{ color: ok ? 'var(--text)' : 'var(--text-muted)' }}>
                    {item.label}
                    {item.required && <span style={{ color: 'var(--danger)' }}> *</span>}
                  </span>
                </li>
              )
            })}
          </ul>

          <div className="divider my-3" />
          <DocViewer docs={p.documents.map((d) => ({ ...d, label: DOC_LABELS[d.docType] ?? d.docType }))} />

          <div className="divider my-3" />
          <h3 className="text-body font-bold">Ảnh tài sản ({p.media.length})</h3>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {p.media.slice(0, 8).map((m, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={m.url} alt={m.caption ?? ''} loading="lazy"
                   className="aspect-square w-full rounded-md object-cover" style={{ background: 'var(--bg-muted)' }} />
            ))}
          </div>
        </section>

        <section className="card p-4">
          <h2 className="text-title font-bold">2 · Đối chiếu dữ liệu</h2>

          <h3 className="mt-3 text-body font-bold uppercase tracking-wide" style={{ color: 'var(--text-subtle)' }}>Chủ sở hữu</h3>
          <Compare
            rows={[
              { label: 'Tên trên sổ (OCR)', a: sodoOcr?.chu_so_huu ?? '—' },
              { label: 'Tên trên CCCD (OCR)', a: cccdOcr?.ho_ten ?? '—' },
              { label: 'Tên tài khoản đã eKYC', a: p.owner.fullName },
            ]}
            match={
              !!sodoOcr?.chu_so_huu &&
              sodoOcr.chu_so_huu === p.owner.fullName &&
              p.owner.kycStatus === 'PASSED'
            }
            matchLabel="Tên khớp và tài khoản đã eKYC"
            mismatchLabel="Tên chưa khớp hoặc chưa eKYC — cần kiểm tra tay"
          />
          <p className="mt-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
            eKYC: {p.owner.kycStatus === 'PASSED'
              ? <span style={{ color: 'var(--verified)' }}>đã xác thực {p.owner.kycVerifiedAt ? formatDateTime(p.owner.kycVerifiedAt) : ''}</span>
              : <span style={{ color: 'var(--pending)' }}>chưa xác thực</span>}
            {' · '}SĐT {p.owner.phone}
          </p>

          <h3 className="mt-4 text-body font-bold uppercase tracking-wide" style={{ color: 'var(--text-subtle)' }}>Thông số tài sản</h3>
          <Compare
            rows={[
              { label: 'Diện tích trên sổ (OCR)', a: sodoOcr?.dien_tich ? `${sodoOcr.dien_tich} m²` : '—' },
              { label: 'Diện tích chủ nhập', a: formatArea(p.areaSqm) },
              { label: 'Số thửa / tờ bản đồ', a: sodoOcr ? `${sodoOcr.so_thua} / ${sodoOcr.so_to_ban_do}` : '—' },
              { label: 'Mục đích sử dụng', a: sodoOcr?.muc_dich ?? '—' },
              { label: 'Thời hạn', a: sodoOcr?.thoi_han ?? '—' },
            ]}
            match={
              !!sodoOcr?.dien_tich &&
              Math.abs(Number(sodoOcr.dien_tich) - p.areaSqm) / p.areaSqm < 0.02
            }
            matchLabel="Diện tích khớp giấy tờ (lệch < 2%)"
            mismatchLabel="Diện tích lệch so với giấy tờ"
          />

          <h3 className="mt-4 text-body font-bold uppercase tracking-wide" style={{ color: 'var(--text-subtle)' }}>
            Hệ thống thông tin BĐS quốc gia
          </h3>
          <div className="mt-1.5 rounded-[var(--radius-sm)] border p-2.5 text-body"
               style={{ borderColor: 'var(--border)', background: 'var(--bg-subtle)' }}>
            {national?.status === 'FOUND' ? (
              <dl className="space-y-1">
                <Kv k="Trạng thái" v={<span style={{ color: 'var(--verified)' }}>Tìm thấy</span>} />
                <Kv k="Mã định danh" v={<span className="font-mono">{national.code}</span>} />
                <Kv k="Chủ sở hữu" v={national.owner} />
                <Kv k="Diện tích" v={`${national.area} m²`} />
                <Kv k="Thế chấp" v={national.mortgage === 'YES'
                  ? <span style={{ color: 'var(--danger)' }}>CÓ — cần làm rõ</span>
                  : <span style={{ color: 'var(--verified)' }}>Không</span>} />
                <Kv k="Tranh chấp" v={national.dispute === 'NO' ? <span style={{ color: 'var(--verified)' }}>Không</span> : <span style={{ color: 'var(--danger)' }}>Có</span>} />
                <Kv k="Quy hoạch" v={national.planning === 'CLEAR'
                  ? <span style={{ color: 'var(--verified)' }}>Không bị ảnh hưởng</span>
                  : <span style={{ color: 'var(--pending)' }}>Bị ảnh hưởng — cần kiểm tra</span>} />
              </dl>
            ) : (
              <p style={{ color: 'var(--pending)' }}>
                <strong>Không tìm thấy</strong> — tài sản chưa có mã định danh trong hệ thống quốc gia.
                Không đồng nghĩa giấy tờ không hợp lệ; cần thẩm định thủ công.
              </p>
            )}
            <p className="mt-1.5 text-meta" style={{ color: 'var(--text-subtle)' }}>
              Nguồn: {national?._source ?? 'MOCK_PROVIDER'} · bản demo dùng dữ liệu giả lập
            </p>
          </div>

          {listing && (
            <>
              <h3 className="mt-4 text-body font-bold uppercase tracking-wide" style={{ color: 'var(--text-subtle)' }}>Đối chiếu giá</h3>
              <div className="mt-1.5 space-y-1 text-body">
                <Kv k="Giá chủ đăng" v={<strong>{formatPriceByTx(listing.priceVnd, listing.transactionType)}</strong>} />
                <Kv k="Giá/m² tin này" v={formatPricePerSqm(listing.priceVnd, p.areaSqm)} />
                {benchmark && (
                  <>
                    <Kv k={`Mặt bằng ${p.wardName}`} v={`${formatDecimal(benchmark.median / 1e6)} tr/m² (${benchmark.count} tin)`} />
                    <Kv
                      k="Độ lệch"
                      v={
                        <strong style={{ color: Math.abs(priceDeviation!) > 40 ? 'var(--danger)' : Math.abs(priceDeviation!) > 20 ? 'var(--pending)' : 'var(--verified)' }}>
                          {priceDeviation! > 0 ? '+' : ''}{priceDeviation!.toFixed(0)}%
                        </strong>
                      }
                    />
                  </>
                )}
              </div>
            </>
          )}

          {auto && (
            <>
              <h3 className="mt-4 text-body font-bold uppercase tracking-wide" style={{ color: 'var(--text-subtle)' }}>Kết quả kiểm tra tự động</h3>
              <ul className="mt-1.5 space-y-1 text-body">
                {Object.entries(auto).map(([k, v]) => (
                  <li key={k} className="flex items-baseline justify-between gap-2">
                    <span style={{ color: 'var(--text-muted)' }}>{AUTO_LABELS[k] ?? k}</span>
                    <span className="font-semibold" style={{
                      color: v === true || v === 'CLEAN' || v === 'NORMAL' ? 'var(--verified)'
                           : v === false || v === 'SUSPECT' || v === 'ANOMALY' ? 'var(--danger)' : 'var(--text)',
                    }}>
                      {v === true ? 'Đạt' : v === false ? 'Không đạt' : String(v)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}

          <h3 className="mt-4 text-body font-bold uppercase tracking-wide" style={{ color: 'var(--text-subtle)' }}>Thông số chủ nhập</h3>
          <ul className="mt-1.5 space-y-1 text-body">
            <Kv k="Loại hình" v={propertyTypeLabel(p.propertyType)} />
            {p.bedrooms ? <Kv k="Phòng ngủ" v={`${p.bedrooms}`} /> : null}
            {p.floors ? <Kv k="Số tầng" v={`${p.floors}`} /> : null}
            {p.direction ? <Kv k="Hướng" v={directionLabel(p.direction)} /> : null}
            <Kv k="Giấy tờ khai báo" v={legalDocLabel(p.legalDocType)} />
          </ul>
        </section>

        <div className="space-y-4">
          <ScorePanel
            caseId={c.id}
            initial={savedScore}
            facts={autoFacts}
            readOnly={!isMine || !isOpen}
          />

          <DecisionPanel
            caseId={c.id}
            status={c.status}
            isMine={isMine}
            isOpen={isOpen}
            assignedToId={c.assignedToId}
            canSenior={user!.roles.includes('VERIFIER_SENIOR')}
          />

          <section className="card p-4">
            <h2 className="text-title font-bold">Lịch sử thẩm định</h2>
            <p className="mt-0.5 text-meta" style={{ color: 'var(--text-subtle)' }}>
              Không thể sửa hoặc xoá, kể cả bởi quản trị viên
            </p>
            {c.reviews.length === 0 ? (
              <p className="mt-3 text-body" style={{ color: 'var(--text-muted)' }}>Chưa có thao tác nào.</p>
            ) : (
              <ol className="mt-3 space-y-2.5">
                {c.reviews.map((r) => (
                  <li key={r.id} className="border-l-2 pl-2.5" style={{ borderColor: 'var(--border-strong)' }}>
                    <p className="text-body font-bold">
                      {ACTION_LABELS[r.action] ?? r.action}
                    </p>
                    <p className="text-meta" style={{ color: 'var(--text-muted)' }}>
                      {r.reviewer.fullName} · {formatDateTime(r.createdAt)}
                    </p>
                    <p className="text-meta" style={{ color: 'var(--text-subtle)' }}>
                      {LEGAL_STATUS[r.prevStatus]?.short ?? r.prevStatus} → {LEGAL_STATUS[r.newStatus]?.short ?? r.newStatus}
                    </p>
                    {r.note && <p className="mt-1 text-body" style={{ color: 'var(--text)' }}>{r.note}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>

          {listing && (
            <section className="card p-4">
              <h2 className="text-title font-bold">Tin đăng liên quan</h2>
              <Link href={`/${listing.slug}`} target="_blank" className="link mt-1.5 block text-base">
                {listing.title} ↗
              </Link>
              <p className="mt-1 text-body" style={{ color: 'var(--text-muted)' }}>
                Trạng thái tin: {listing.status}
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

const AUTO_LABELS: Record<string, string> = {
  docs_complete: 'Đủ giấy tờ theo checklist',
  owner_name_match: 'Tên chủ sở hữu khớp',
  area_match: 'Diện tích khớp',
  duplicate_check: 'Kiểm tra trùng lặp',
  price_check: 'Kiểm tra giá',
}

const ACTION_LABELS: Record<string, string> = {
  CLAIM: 'Nhận xử lý',
  APPROVE: 'Duyệt — xác thực',
  REJECT: 'Từ chối',
  REQUEST_INFO: 'Yêu cầu bổ sung',
  ESCALATE: 'Chuyển cấp trên',
}

function Kv({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt style={{ color: 'var(--text-muted)' }}>{k}</dt>
      <dd className="text-right font-semibold">{v}</dd>
    </div>
  )
}

function Compare({
  rows, match, matchLabel, mismatchLabel,
}: {
  rows: { label: string; a: string }[]
  match: boolean
  matchLabel: string
  mismatchLabel: string
}) {
  return (
    <div className="mt-1.5">
      <dl className="space-y-1 text-body">
        {rows.map((r) => <Kv key={r.label} k={r.label} v={r.a} />)}
      </dl>
      <p
        className="mt-1.5 rounded-[var(--radius-sm)] px-2 py-1.5 text-body font-semibold"
        style={{
          background: match ? 'var(--verified-soft)' : 'var(--pending-soft)',
          color: match ? 'var(--verified)' : 'var(--pending)',
        }}
      >
        {match ? `✓ ${matchLabel}` : `⚠ ${mismatchLabel}`}
      </p>
    </div>
  )
}

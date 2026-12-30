'use client'
import Link from 'next/link'
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import { ChonAnh } from './ChonAnh'
import { docNhapTam, docThoNhapTam, donNhapNguoiKhac, ghiNhapTam, xoaNhapTam } from './nhap-tam'
import { guiNhapLenTaiKhoan, xoaNhapTrenTaiKhoan } from './nhap-server'
import { ArrowLeft, ArrowRight, Check as CheckIcon, ChevronDown, ChevronRight, Eye, Loader2, MapPin, MapPinPlus, MapPinned, Save, Send, Sparkles, SquarePen, X } from 'lucide-react'
import { LocationPicker } from './LocationPicker'
import { capNhatListing, submitListing, timToaDo } from './actions'
import {
  DOC_SLOTS, EMPTY_DRAFT, SECTIONS, STEPS, sectionOfField, sectionsOf,
  validateStep, type Draft, type SectionKey, type StepKey, type SubmitResult,
} from './constants'
import { DIRECTIONS, FURNISHING, LEGAL_DOC_TYPES, PROPERTY_TYPES } from '@/lib/domain/taxonomy'
import { useHopThoai } from '@/components/ui/useHopThoai'
import { formatPrice, formatPricePerSqm } from '@/lib/domain/format'
import { composeAddress } from '@/lib/domain/address'
import { CO_ICON, NET_ICON, NET_ICON_DAM } from '@/components/ui/icon'

type Ward = { id: string; name: string; kind: 'PHUONG' | 'XA'; lat: number | null; lng: number | null }

const UNIT_MULT: Record<Draft['priceInputUnit'], number> = { DONG: 1, TRIEU: 1e6, TY: 1e9 }

const GIA_TOI_DA = 1e13

const VI_DU_GIA: Record<Draft['priceInputUnit'], string> = {
  TY: 'Ví dụ: 4,2',
  TRIEU: 'Ví dụ: 4.200',
  DONG: 'Ví dụ: 4.200.000.000',
}

function groupDigits(s: string): string {
  const [int, dec] = s.split(',')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return dec !== undefined ? `${grouped},${dec}` : grouped
}
function docSoTien(s: string): { giaTri: number; loi?: string } {
  const t = s.trim()
  if (!t) return { giaTri: 0 }
  if (!/^[\d.,]+$/.test(t)) return { giaTri: 0, loi: 'Giá chỉ gồm chữ số, dấu chấm và dấu phẩy' }
  if ((t.match(/,/g) ?? []).length > 1) {
    return { giaTri: 0, loi: 'Chỉ dùng một dấu phẩy cho phần lẻ — ví dụ 4,2' }
  }

  let chuan = t
  if (!t.includes(',')) {
    const phan = t.split('.')
    if (phan.length === 2 && phan[1].length !== 3) chuan = `${phan[0]},${phan[1]}`
    else if (phan.some((x, i) => i > 0 && x.length !== 3)) {
      return { giaTri: 0, loi: 'Nhóm hàng nghìn phải đủ ba chữ số — ví dụ 50.000.000' }
    }
  }

  const n = Number(chuan.replace(/\./g, '').replace(',', '.'))
  if (!Number.isFinite(n)) return { giaTri: 0, loi: 'Không đọc được con số này' }
  return { giaTri: n }
}

export function PostWizard({
  userId, wards, photoPool, contactName, contactPhone, projects, nhapTaiKhoan, tiepTucNhap,
  tinDangSua,
}: {
  tinDangSua?: { id: string; code: string; draft: Draft } | null
  userId: string
  wards: Ward[]
  photoPool: string[]
  contactName: string
  contactPhone: string
  projects: { id: string; name: string; wardName: string }[]
  nhapTaiKhoan: { luc: string; draft: Draft } | null
  tiepTucNhap?: boolean
}) {
  const dangSua = Boolean(tinDangSua)
  const [draft, setDraft] = useState<Draft>(
    tinDangSua ? tinDangSua.draft : { ...EMPTY_DRAFT, contactName, contactPhone }
  )

  const nhapTho = useSyncExternalStore(
    () => () => {},
    () => docThoNhapTam(userId),
    () => null,
  )
  const [daXuLyNhap, setDaXuLyNhap] = useState(false)
  const nhapMay = !daXuLyNhap && nhapTho ? docNhapTam(userId) : null

  const nhapCu: { luc: number; draft: Draft; tuTaiKhoan?: boolean } | null =
    nhapMay
      ?? (!daXuLyNhap && nhapTaiKhoan
        ? { luc: new Date(nhapTaiKhoan.luc).getTime(), draft: nhapTaiKhoan.draft, tuTaiKhoan: true }
        : null)

  const apDungNhap = useCallback((d: Draft) => {
    setDraft(d)
    const n = d.priceVnd / UNIT_MULT[d.priceInputUnit]
    setPriceText(n > 0 ? groupDigits(String(n).replace('.', ',')) : '')
    setDaXuLyNhap(true)
  }, [])

  useEffect(() => {
    donNhapNguoiKhac(userId)
  }, [userId])

  useEffect(() => {
    if (dangSua || !tiepTucNhap) return
    const n = docNhapTam(userId) ?? (nhapTaiKhoan ? { draft: nhapTaiKhoan.draft } : null)
    if (n) apDungNhap(n.draft)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const daGo = Boolean(draft.title || draft.addressLine || draft.priceVnd > 0 || draft.areaSqm > 0)

  const coThayDoiChuaLuu = dangSua
    && JSON.stringify(draft) !== JSON.stringify(tinDangSua!.draft)

  const doiPhapLy = dangSua && (() => {
    const g = tinDangSua!.draft
    return g.propertyType !== draft.propertyType
      || g.areaSqm !== draft.areaSqm
      || g.wardId !== draft.wardId
      || g.addressLine.trim() !== draft.addressLine.trim()
      || (g.legalDocType ?? null) !== (draft.legalDocType ?? null)
  })()

  const choKhoiPhuc = !dangSua && !daGo ? nhapCu : null
  const dangLuuNhap = !dangSua && daGo

  useEffect(() => {
    if (!dangSua && daGo) ghiNhapTam(userId, draft)
  }, [draft, daGo])

  const draftRef = useRef(draft)
  const daGoRef = useRef(daGo)
  const daGuiRef = useRef(false)
  useEffect(() => { draftRef.current = draft; daGoRef.current = daGo }, [draft, daGo])

  useEffect(() => {
    const luu = () => {
      if (dangSua) return
      if (daGoRef.current && !daGuiRef.current) guiNhapLenTaiKhoan(userId, draftRef.current)
    }
    const canh = (e: BeforeUnloadEvent) => { if (daGoRef.current) { luu(); e.preventDefault() } }
    const an = () => { if (document.visibilityState === 'hidden') luu() }
    window.addEventListener('beforeunload', canh)
    document.addEventListener('visibilitychange', an)
    return () => {
      window.removeEventListener('beforeunload', canh)
      document.removeEventListener('visibilitychange', an)
    }
  }, [])
  const [stepIdx, setStepIdx] = useState(0)
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({})
  const [collapsed, setCollapsed] = useState<Set<SectionKey>>(new Set())
  const [addrModal, setAddrModal] = useState(false)
  const [priceText, setPriceText] = useState(() => {
    if (!tinDangSua) return ''
    const d = tinDangSua.draft
    const n = d.priceVnd / UNIT_MULT[d.priceInputUnit]
    return n > 0 ? groupDigits(String(n).replace('.', ',')) : ''
  })
  const [loiGia, setLoiGia] = useState<string | null>(null)
  const [preview, setPreview] = useState(false)
  const [hoiThoat, setHoiThoat] = useState(false)
  const [dangTimToaDo, setDangTimToaDo] = useState(false)
  const [tinToaDo, setTinToaDo] = useState<{ ok: boolean; text: string } | null>(null)
  const [result, setResult] = useState<SubmitResult | null>(null)
  const [pending, start] = useTransition()
  const cardRefs = useRef<Partial<Record<SectionKey, HTMLDivElement | null>>>({})

  const barRef = useRef<HTMLDivElement>(null)
  const footRef = useRef<HTMLDivElement>(null)
  const [inset, setInset] = useState({ top: 96, bottom: 80 })
  useEffect(() => {
    const measure = () => setInset({
      top: barRef.current?.offsetHeight ?? 96,
      bottom: footRef.current?.offsetHeight ?? 80,
    })
    measure()
    const ro = new ResizeObserver(measure)
    if (barRef.current) ro.observe(barRef.current)
    if (footRef.current) ro.observe(footRef.current)
    return () => ro.disconnect()
  }, [])

  const step = STEPS[stepIdx]
  const mySections = useMemo(() => sectionsOf(step.key as StepKey), [step.key])

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setDraft((d) => ({ ...d, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const types = useMemo(
    () => PROPERTY_TYPES.filter((t) => (draft.transactionType === 'SALE' ? t.forSale : t.forRent)),
    [draft.transactionType]
  )
  const hasRooms = types.find((t) => t.code === draft.propertyType)?.hasRooms ?? false

  const phuong = wards.find((w) => w.id === draft.wardId)
  const diaChi = composeAddress({
    addressLine: draft.addressLine, streetName: draft.streetName,
    wardName: phuong?.name, wardKind: phuong?.kind,
  })
  const addressReady = Boolean(draft.wardId && draft.addressLine)

  const badSections = useMemo(() => {
    const s = new Set<SectionKey>()
    for (const f of Object.keys(errors) as (keyof Draft)[]) {
      if (!errors[f]) continue
      const k = sectionOfField(f)
      if (k) s.add(k)
    }
    return s
  }, [errors])

  function goNext() {
    const errs = validateStep(step.key as StepKey, draft)
    setErrors(errs)
    const bad = Object.keys(errs).map((f) => sectionOfField(f as keyof Draft)).filter(Boolean) as SectionKey[]
    if (bad.length > 0) {
      setCollapsed((c) => { const n = new Set(c); bad.forEach((k) => n.delete(k)); return n })
      if (bad.includes('address')) setAddrModal(true)
      requestAnimationFrame(() => cardRefs.current[bad[0]]?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
      return
    }
    if (!dangSua && daGo) guiNhapLenTaiKhoan(userId, draft)
    setStepIdx((i) => Math.min(i + 1, STEPS.length - 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function goBack() {
    setStepIdx((i) => Math.max(0, i - 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function onSubmit() {
    const errs = validateStep('legal', draft)
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    start(async () => {
      const r = tinDangSua
        ? await capNhatListing(tinDangSua.id, draft)
        : await submitListing(draft)
      if (r.ok && !dangSua) {
        daGuiRef.current = true
        xoaNhapTam(userId)
        xoaNhapTrenTaiKhoan(userId)
      }
      setResult(r)
    })
  }

  if (result?.ok) {
    return (
      <Success
        result={result}
        onDangTinKhac={() => {
          xoaNhapTam(userId)
          xoaNhapTrenTaiKhoan(userId)
          daGuiRef.current = false
          setResult(null)
          setDraft({ ...EMPTY_DRAFT, contactName, contactPhone })
          setPriceText('')
          setErrors({})
          setStepIdx(0)
          setDaXuLyNhap(true)
          window.scrollTo({ top: 0 })
        }}
      />
    )
  }

  const summaries: Record<SectionKey, string> = {
    need: draft.transactionType === 'SALE' ? 'Bán' : 'Cho thuê',
    address: addressReady ? diaChi : '',
    main: [
      PROPERTY_TYPES.find((t) => t.code === draft.propertyType)?.label,
      draft.areaSqm > 0 ? `${draft.areaSqm} m²` : null,
      draft.priceVnd > 0 ? formatPrice(draft.priceVnd) : null,
    ].filter(Boolean).join(' · '),
    extra: [
      DIRECTIONS.find((d) => d.code === draft.direction)?.label,
      draft.frontageM ? `mặt tiền ${draft.frontageM} m` : null,
      draft.roadWidthM ? `đường ${draft.roadWidthM} m` : null,
    ].filter(Boolean).join(' · '),
    contact: [draft.contactName, draft.contactPhone, draft.contactEmail].filter(Boolean).join(' · '),
    photos: draft.photos.length > 0 ? `${draft.photos.length} ảnh` : '',
    text: draft.title || '',
    docs: [
      LEGAL_DOC_TYPES.find((t) => t.code === draft.legalDocType)?.label,
      draft.docs.length > 0 ? `${draft.docs.length} tệp` : null,
    ].filter(Boolean).join(' · '),
    confirm: draft.authorized ? 'Đã cam kết' : '',
  }

  function card(key: SectionKey, children: React.ReactNode) {
    const meta = SECTIONS.find((s) => s.key === key)!
    return (
      <Section
        key={key}
        innerRef={(el) => { cardRefs.current[key] = el }}
        label={meta.label}
        required={meta.required}
        hint={meta.hint}
        summary={summaries[key]}
        invalid={badSections.has(key)}
        open={!collapsed.has(key)}
        onToggle={() => setCollapsed((c) => {
          const n = new Set(c)
          if (n.has(key)) n.delete(key); else n.add(key)
          return n
        })}
      >
        {children}
      </Section>
    )
  }

  return (
    <div data-task-screen className="pf-scope min-h-dvh" style={{ background: '#f8f9fa' }}>

      <div ref={barRef} className="pf-bar">
        <div className="flex items-center gap-3 px-4 pb-2.5 pt-3 sm:px-6">
          <div className="min-w-0 flex-1">
            <h1 className="text-title-lg font-bold leading-tight">
              {dangSua ? `Sửa tin ${tinDangSua!.code}` : 'Tạo tin đăng'}
            </h1>
            <p className="mt-0.5 truncate text-body" style={{ color: 'var(--text-muted)' }}>
              Bước {stepIdx + 1}. {step.label}
              <span className="hidden sm:inline"> — {step.hint}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => setPreview(true)} aria-label="Xem trước tin đăng"
                    className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-body font-semibold transition-colors hover:bg-[#f8f9fa]"
                    style={{ borderColor: 'var(--border-strong)' }}>
              <Eye size={CO_ICON.lon} aria-hidden="true" />
              <span className="hidden sm:inline">Xem trước</span>
            </button>
            {hoiThoat ? (
              <span className="flex items-center gap-2">
                <span className="hidden text-body font-semibold sm:inline" style={{ color: 'var(--danger)' }}>
                  Bỏ các thay đổi chưa lưu?
                </span>
                <Link href="/" className="btn btn-sm" style={{ background: 'var(--danger)', color: '#fff' }}>
                  Bỏ và thoát
                </Link>
                <button type="button" onClick={() => setHoiThoat(false)} className="btn btn-sm btn-ghost">
                  Ở lại
                </button>
              </span>
            ) : (
              <Link href="/" aria-label="Thoát khỏi trang đăng tin"
                    onClick={(e) => {
                      if (coThayDoiChuaLuu) { e.preventDefault(); setHoiThoat(true); return }
                      if (!dangSua && daGo) guiNhapLenTaiKhoan(userId, draft)
                    }}
                    className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-body font-semibold transition-colors hover:bg-[#f1f3f5]"
                    style={{ color: 'var(--text-muted)' }}>
                <X size={CO_ICON.lon} aria-hidden="true" />
                <span className="hidden sm:inline">Thoát</span>
              </Link>
            )}
          </div>
        </div>
        {choKhoiPhuc && (
          <div className="mx-4 mb-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[var(--radius-sm)] p-3 text-base sm:mx-6"
               style={{ background: 'var(--info-soft)', color: 'var(--text)' }}>
            <span className="min-w-0 flex-1">
              Bạn có bản nháp lưu lúc <strong>{new Date(choKhoiPhuc.luc).toLocaleString('vi-VN')}</strong>.
              {choKhoiPhuc.tuTaiKhoan
                ? ' Nháp lưu trong tài khoản của bạn, chỉ bạn xem được, tự hết hạn sau 7 ngày.'
                : ' Nháp lưu trên máy này.'}
            </span>
            <button type="button" className="btn btn-sm btn-primary"
                    onClick={() => apDungNhap(choKhoiPhuc.draft)}>
              Dùng bản nháp
            </button>
            <button type="button" className="btn btn-sm btn-ghost"
                    onClick={() => { xoaNhapTam(userId); xoaNhapTrenTaiKhoan(userId); setDaXuLyNhap(true) }}>
              Bỏ, nhập lại từ đầu
            </button>
          </div>
        )}

        {dangLuuNhap && (
          <p className="mx-4 mb-2.5 flex items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-body sm:mx-6"
             style={{ background: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
             role="status">
            <Save size={CO_ICON.vua} aria-hidden="true" className="shrink-0" />
            <span>
              Tin này đang được lưu thành <strong>tin nháp</strong> — bạn thoát ra rồi quay lại vẫn soạn tiếp được.
            </span>
          </p>
        )}

        <div className="pf-track px-4 pb-2.5 sm:px-6" role="progressbar" aria-valuemin={1}
             aria-valuemax={STEPS.length} aria-valuenow={stepIdx + 1} aria-label="Tiến độ đăng tin">
          {STEPS.map((s, i) => (
            <span key={s.key} className="pf-seg"><i style={{ width: i <= stepIdx ? '100%' : '0%' }} /></span>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-4 px-4"
           style={{ paddingTop: inset.top + 24, paddingBottom: inset.bottom + 32 }}>

        {stepIdx === 0 && (
          <Note tone="info">
            Tin không lên hiển thị ngay. Sàn đối chiếu giấy tờ sở hữu và xác minh chủ sở hữu trước — đó là
            lý do nhãn <strong>&ldquo;Đã xác thực&rdquo;</strong> trên sàn này có giá trị.{' '}
            <Link href="/xac-thuc-nghia-la-gi" className="underline underline-offset-2">Nhãn đó nghĩa là gì</Link>
          </Note>
        )}

        {mySections.includes('need') && card('need', (
          <div className="flex gap-2">
            {([['SALE', 'Bán'], ['RENT', 'Cho thuê']] as const).map(([code, label]) => (
              <Choice key={code} on={draft.transactionType === code}
                      onClick={() => setDraft((d) => ({ ...d, transactionType: code, propertyType: '', priceUnit: code === 'RENT' ? 'PER_MONTH' : 'TOTAL' }))}>
                {label}
              </Choice>
            ))}
          </div>
        ))}

        {mySections.includes('address') && card('address', (
          <div className="space-y-4">
            <AddressRow
              filled={addressReady}
              invalid={Boolean(errors.wardId || errors.addressLine)}
              onClick={() => setAddrModal(true)}
            >
              {addressReady ? (
                <span className="block space-y-2">
                    <AddressLine label="Địa chỉ" value={diaChi} />
                  <span className="sr-only">Bấm để sửa địa chỉ</span>
                </span>
              ) : (
                <span className="block">
                  <span className="block text-base font-semibold">Chọn địa chỉ bất động sản</span>
                  <span className="block text-body" style={{ color: 'var(--text-muted)' }}>
                    Phường/xã, đường và số nhà
                  </span>
                </span>
              )}
            </AddressRow>

            {addressReady && (
              <div>
                <LocationPicker readOnly height="14rem" lat={draft.lat} lng={draft.lng} />
                {draft.hideExactLocation && (
                  <p className="mt-2 text-body" style={{ color: 'var(--text-muted)' }}>
                    Đang ẩn địa chỉ chính xác với người xem.
                  </p>
                )}
              </div>
            )}
          </div>
        ))}

        {mySections.includes('main') && card('main', (
          <div className="space-y-4">
            <Field label="Loại bất động sản" required error={errors.propertyType}>
              <select className="select" value={draft.propertyType}
                      onChange={(e) => set('propertyType', e.target.value)}>
                <option value="">Chọn loại bất động sản</option>
                {types.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}
              </select>
            </Field>

            <Field label="Diện tích" required error={errors.areaSqm}>
              <div className="pf-field">
                <input className="input" type="number" min={1} step="0.1" placeholder="Nhập diện tích"
                       value={draft.areaSqm || ''} onChange={(e) => set('areaSqm', Number(e.target.value))} />
                <span className="pf-sfx">m²</span>
              </div>
            </Field>

            {hasRooms && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Số phòng ngủ">
                  <input className="input" type="number" min={0} placeholder="Nhập số phòng ngủ"
                         value={draft.bedrooms ?? ''}
                         onChange={(e) => set('bedrooms', e.target.value === '' ? null : Number(e.target.value))} />
                </Field>
                <Field label="Số phòng vệ sinh">
                  <input className="input" type="number" min={0} placeholder="Nhập số phòng vệ sinh"
                         value={draft.bathrooms ?? ''}
                         onChange={(e) => set('bathrooms', e.target.value === '' ? null : Number(e.target.value))} />
                </Field>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_11rem]">
              <Field label={draft.transactionType === 'SALE' ? 'Mức giá' : 'Giá thuê mỗi tháng'}
                     required error={loiGia ?? errors.priceVnd}>
                <input
                  className="input" type="text" inputMode="decimal"
                  value={priceText}
                  placeholder={VI_DU_GIA[draft.priceInputUnit]}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^\d.,]/g, '')
                    setPriceText(raw)
                    const { giaTri, loi } = docSoTien(raw)
                    setLoiGia(raw ? loi ?? null : null)
                    set('priceVnd', Math.round(giaTri * UNIT_MULT[draft.priceInputUnit]))
                  }}
                  onBlur={() => setPriceText((t) => {
                    if (!t) return ''
                    const { giaTri, loi } = docSoTien(t)
                    if (loi || !(giaTri > 0)) return t
                    const so = String(giaTri)
                    if (so.includes('e')) return t
                    return groupDigits(so.replace('.', ','))
                  })}
                />
              </Field>
              <Field label="Đơn vị">
                <select
                  className="select" value={draft.priceInputUnit}
                  onChange={(e) => {
                    const u = e.target.value as Draft['priceInputUnit']
                    const { giaTri } = docSoTien(priceText)
                    setDraft((d) => ({ ...d, priceInputUnit: u, priceVnd: Math.round(giaTri * UNIT_MULT[u]) }))
                  }}
                >
                  <option value="TY">tỷ</option>
                  <option value="TRIEU">triệu</option>
                  <option value="DONG">VND</option>
                </select>
              </Field>
            </div>

            {draft.priceVnd > 0 && (
              <p className="-mt-1 text-base"
                 style={{ color: draft.priceVnd > GIA_TOI_DA ? 'var(--danger)' : 'var(--text-muted)' }}>
                Tổng trị giá{' '}
                <strong style={{ color: draft.priceVnd > GIA_TOI_DA ? 'var(--danger)' : 'var(--pf)' }}>
                  {formatPrice(draft.priceVnd)}{draft.transactionType === 'RENT' ? '/tháng' : ''}
                </strong>
                {draft.areaSqm > 0 && draft.transactionType === 'SALE' && draft.priceVnd <= GIA_TOI_DA && (
                  <> (~{formatPricePerSqm(draft.priceVnd, draft.areaSqm)})</>
                )}
                {draft.priceVnd > GIA_TOI_DA && (
                  <> — con số này bất thường, kiểm tra lại đơn vị bạn đang chọn.</>
                )}
              </p>
            )}

            <Check on={draft.negotiable} onClick={() => set('negotiable', !draft.negotiable)}
                   label="Giá có thể thương lượng" />
          </div>
        ))}

        {mySections.includes('extra') && card('extra', (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Hướng nhà">
              <select className="select" value={draft.direction ?? ''} onChange={(e) => set('direction', e.target.value || null)}>
                <option value="">Chọn hướng nhà</option>
                {DIRECTIONS.map((d) => <option key={d.code} value={d.code}>{d.label}</option>)}
              </select>
            </Field>
            <Field label="Nội thất">
              <select className="select" value={draft.furnishing ?? ''} onChange={(e) => set('furnishing', e.target.value || null)}>
                <option value="">Chọn tình trạng nội thất</option>
                {FURNISHING.map((f) => <option key={f.code} value={f.code}>{f.label}</option>)}
              </select>
            </Field>
            <Field label="Số tầng">
              <input className="input" type="number" min={0} placeholder="Nhập số tầng" value={draft.floors ?? ''}
                     onChange={(e) => set('floors', e.target.value === '' ? null : Number(e.target.value))} />
            </Field>
            <Field label="Đường vào">
              <div className="pf-field">
                <input className="input" type="number" min={0} step="0.1" placeholder="Nhập đường vào"
                       value={draft.roadWidthM ?? ''}
                       onChange={(e) => set('roadWidthM', e.target.value === '' ? null : Number(e.target.value))} />
                <span className="pf-sfx">m</span>
              </div>
            </Field>
            <Field label="Mặt tiền">
              <div className="pf-field">
                <input className="input" type="number" min={0} step="0.1" placeholder="Nhập mặt tiền"
                       value={draft.frontageM ?? ''}
                       onChange={(e) => set('frontageM', e.target.value === '' ? null : Number(e.target.value))} />
                <span className="pf-sfx">m</span>
              </div>
            </Field>
          </div>
        ))}

        {mySections.includes('contact') && card('contact', (
          <div className="space-y-4">
            <Field label="Tên liên hệ" required error={errors.contactName}>
              <input className="input" value={draft.contactName} onChange={(e) => set('contactName', e.target.value)} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email" error={errors.contactEmail}>
                <input className="input" type="email" value={draft.contactEmail ?? ''}
                       placeholder="Kênh liên lạc thứ hai khi không gọi được điện thoại"
                       onChange={(e) => set('contactEmail', e.target.value)} />
              </Field>
              <Field label="Số điện thoại" required error={errors.contactPhone}>
                <input className="input" inputMode="numeric" value={draft.contactPhone}
                       onChange={(e) => set('contactPhone', e.target.value)} />
              </Field>
            </div>
            <Note tone="info">
              Số điện thoại luôn được ẩn: người xem phải bấm “Xem số”, mỗi lượt đều
              được ghi lại và mỗi tài khoản chỉ xem được 40 số trong 7 ngày. Đây là
              cách sàn chống cào sạch danh bạ, nên không tắt được.
            </Note>
          </div>
        ))}

        {mySections.includes('photos') && card('photos', (
          <div className="space-y-3">
            <Note tone="info">
              Ảnh tải lên được <strong>gỡ dữ liệu vị trí GPS</strong> nhúng trong tệp trước khi lưu,
              và đối chiếu với ảnh của các tin khác trên sàn.
            </Note>
            {errors.photos && <Note tone="danger">{errors.photos}</Note>}
            <ChonAnh
              photos={draft.photos}
              photoPool={photoPool}
              onDoi={(photos) => setDraft((d) => ({ ...d, photos, coverIndex: 0 }))}
            />
          </div>
        ))}

        {mySections.includes('text') && card('text', (
          <div className="space-y-4">
            <Field label="Tiêu đề tin" required error={errors.title}>
              <input className="input" value={draft.title} maxLength={160}
                     placeholder="Ví dụ: Bán căn hộ 2 phòng ngủ 68 m² tại Dịch Vọng, Cầu Giấy"
                     onChange={(e) => set('title', e.target.value)} />
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-meta" style={{ color: 'var(--text-subtle)' }}>{draft.title.length}/160</span>
              </div>
            </Field>

            <Field label="Mô tả" required error={errors.description}>
              <textarea className="textarea min-h-[12rem]" value={draft.description}
                        placeholder="Mô tả tình trạng thực tế của tài sản."
                        onChange={(e) => set('description', e.target.value)} />
            </Field>
          </div>
        ))}

        {mySections.includes('docs') && card('docs', (
          <div className="space-y-4">
            <Note tone="info">
              Bước này <strong>không bắt buộc</strong> — tin của bạn vẫn lên sàn ngay.
              Nộp giấy tờ thì chuyên viên đối chiếu với CCCD chủ sở hữu, và tin được gắn
              nhãn <strong>&ldquo;Đã xác thực&rdquo;</strong>: xếp cao hơn trong kết quả tìm
              kiếm và người mua tin hơn. Nộp sau cũng được: vào <em>Tin đăng của tôi</em> →
              <em> Sửa tin</em> → bước <em>Hồ sơ pháp lý</em>, giấy tờ đính kèm ở đó được lưu
              và hồ sơ vào hàng thẩm định.
            </Note>
            <Field label="Loại giấy tờ pháp lý" error={errors.legalDocType}>
              <select className="select" value={draft.legalDocType ?? ''}
                      onChange={(e) => set('legalDocType', e.target.value || null)}>
                <option value="">Chưa nộp / để sau</option>
                {LEGAL_DOC_TYPES.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}
              </select>
            </Field>
            <Field label="Hồ sơ đính kèm" group error={errors.docs}>
              <ul className="space-y-2">
                {DOC_SLOTS.map((slot, i) => {
                  const got = draft.docs.find((d) => d.docType === slot.docType)
                  return (
                    <li key={slot.docType}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3"
                        style={{ borderColor: got ? 'var(--verified)' : '#e9ecef' }}>
                      <span className="min-w-0 text-base">
                        {slot.label}
                        {slot.required && <span style={{ color: 'var(--pf)' }}> *</span>}
                        {got && <span className="ml-2 badge badge-verified">{got.fileName}</span>}
                      </span>
                      <GhostBtn onClick={() => setDraft((d) => ({
                        ...d,
                        docs: got
                          ? d.docs.filter((x) => x.docType !== slot.docType)
                          : [...d.docs, {
                              docType: slot.docType,
                              fileName: `${slot.docType.toLowerCase()}-mau-demo.jpg`,
                              fileUrl: `/demo/nha/${(i * 7 + 3) % 49 + 1}.jpg`,
                            }],
                      }))}>
                        {got ? 'Bỏ tệp' : 'Chọn tệp (mẫu demo)'}
                      </GhostBtn>
                    </li>
                  )
                })}
              </ul>
            </Field>
          </div>
        ))}

        {mySections.includes('confirm') && card('confirm', (
          <div className="space-y-4">
            <Check on={draft.authorized} onClick={() => set('authorized', !draft.authorized as Draft['authorized'])}
                   label="Tôi là chủ sở hữu hoặc được chủ sở hữu uỷ quyền đăng tài sản này"
                   hint="Khai sai là căn cứ để sàn gỡ tin và khoá tài khoản. Thao tác này được ghi vào sổ audit không sửa được."
                   error={errors.authorized} />
            <div className="h-px" style={{ background: '#e9ecef' }} />
            <Summary draft={draft} address={diaChi} />
            {doiPhapLy && (
              <Note tone="danger">
                Bạn đã sửa <strong>thông tin pháp lý</strong> (loại hình, diện tích, địa chỉ
                hoặc loại giấy tờ). Lưu xong, tin sẽ <strong>mất nhãn &ldquo;Đã xác thực&rdquo;</strong> và
                hồ sơ vào lại hàng thẩm định — nhãn đó nói rằng sàn đã đối chiếu sổ đỏ với
                đúng những thông tin cũ.
              </Note>
            )}
            {result && !result.ok && <Note tone="danger">{result.error}</Note>}
          </div>
        ))}
      </div>

      <div ref={footRef} className="pf-foot">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <button type="button" onClick={goBack} disabled={stepIdx === 0 || pending}
                  className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-body font-semibold transition-colors hover:bg-[#f1f3f5] disabled:opacity-40 disabled:hover:bg-transparent"
                  style={{ color: 'var(--text-muted)' }}>
            <ArrowLeft size={CO_ICON.lon} aria-hidden="true" /> Quay lại
          </button>
          {stepIdx === STEPS.length - 1 ? (
            <button type="button" className="pf-pill" disabled={pending} onClick={onSubmit}>
              {pending ? <Loader2 size={CO_ICON.lon} className="animate-spin" aria-hidden="true" />
                       : <Send size={CO_ICON.lon} aria-hidden="true" />}
              {pending
                ? (dangSua ? 'Đang lưu…' : 'Đang gửi…')
                : (dangSua ? 'Lưu và gửi duyệt lại' : 'Gửi tin đi duyệt')}
            </button>
          ) : (
            <button type="button" className="pf-pill" disabled={pending} onClick={goNext}>
              Tiếp tục <ArrowRight size={CO_ICON.lon} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {addrModal && (
        <Modal title="Xác nhận địa chỉ" maxWidth="40rem" onClose={() => setAddrModal(false)}
               footer={
                 <div className="flex justify-end">
                   <button type="button" className="pf-pill" onClick={() => {
                     const miss: Partial<Record<keyof Draft, string>> = {}
                     if (!draft.wardId) miss.wardId = 'Chọn phường/xã'
                     if (draft.addressLine.trim().length < 3) miss.addressLine = 'Nhập số nhà / ngõ ngách'
                     setErrors((e) => ({ ...e, ...miss, ...(Object.keys(miss).length ? {} : { wardId: undefined, addressLine: undefined }) }))
                     if (Object.keys(miss).length === 0) setAddrModal(false)
                   }}>
                     Xác nhận
                   </button>
                 </div>
               }>
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4 rounded-xl p-3.5" style={{ background: '#f8f9fa' }}>
              <div className="min-w-0">
                <span className="block text-title font-bold">Tìm theo địa chỉ mới</span>
                <span className="mt-0.5 block text-body" style={{ color: 'var(--text-muted)' }}>
                  Cần danh sách 126 phường/xã mới của Hà Nội — chưa có bảng chuyển đổi chính thức
                </span>
              </div>
              <button type="button" role="switch" aria-checked={false} disabled
                      className="pf-switch" aria-label="Tìm theo địa chỉ mới"><span /></button>
            </div>

            <Field label="Tỉnh / Thành phố" required>
              <select className="select" value="HN" disabled><option value="HN">Hà Nội</option></select>
            </Field>
            <Field label="Phường / Xã" required error={errors.wardId}>
              <select className="select" value={draft.wardId}
                      onChange={(e) => {
                        const w = wards.find((x) => x.id === e.target.value)
                        setDraft((d) => ({
                          ...d,
                          wardId: e.target.value,
                          projectId: null,
                          ...(w?.lat != null && w?.lng != null ? { lat: w.lat, lng: w.lng } : {}),
                        }))
                        setErrors((x) => ({ ...x, wardId: undefined }))
                      }}>
                <option value="">Chọn phường/xã</option>
                {wards.map((w) => (
                  <option key={w.id} value={w.id}>{w.kind === 'PHUONG' ? 'Phường' : 'Xã'} {w.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Đường / Phố">
              <input className="input" value={draft.streetName ?? ''} placeholder="Ví dụ: Trần Duy Hưng"
                     onChange={(e) => set('streetName', e.target.value || null)} />
            </Field>
            <Field label="Địa chỉ chi tiết" required error={errors.addressLine}>
              <input className="input" value={draft.addressLine} placeholder="Nhập số nhà, khu phố, ngõ hẻm…"
                     onChange={(e) => { set('addressLine', e.target.value); setTinToaDo(null) }} />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button" className="btn btn-sm btn-outline"
                  disabled={dangTimToaDo || !draft.addressLine.trim()}
                  onClick={async () => {
                    setDangTimToaDo(true); setTinToaDo(null)
                    const phuongHienTai = wards.find((w) => w.id === draft.wardId)
                    const diaChi = [
                      draft.addressLine, draft.streetName,
                      phuongHienTai?.name, 'Hà Nội',
                    ].filter(Boolean).join(', ')
                    const r = await timToaDo(diaChi)
                    setDangTimToaDo(false)
                    if (r.ok) {
                      setDraft((d) => ({ ...d, lat: r.lat, lng: r.lng }))
                      setTinToaDo({ ok: true, text: `Đã ghim theo: ${r.ten}` })
                    } else {
                      setTinToaDo({ ok: false, text: r.loi })
                    }
                  }}>
                  {dangTimToaDo
                    ? <><Loader2 size={CO_ICON.nho} className="animate-spin" aria-hidden="true" /> Đang tìm…</>
                    : <><MapPinned size={CO_ICON.nho} aria-hidden="true" /> Tìm vị trí trên bản đồ</>}
                </button>
                {tinToaDo && (
                  <span role="status" className="text-body"
                        style={{ color: tinToaDo.ok ? 'var(--verified)' : 'var(--danger)' }}>
                    {tinToaDo.text}
                  </span>
                )}
              </div>
            </Field>
            <Field label="Dự án">
              <select className="select" value={draft.projectId ?? ''}
                      onChange={(e) => set('projectId', e.target.value || null)}>
                <option value="">Không thuộc dự án</option>
                {projects.filter((pr) => !phuong || pr.wardName === phuong.name)
                         .map((pr) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}
              </select>
            </Field>

            <div>
              <span className="mb-1.5 block text-body font-semibold">Ghim vị trí trên bản đồ</span>
              <LocationPicker lat={draft.lat} lng={draft.lng}
                              onChange={(lat, lng) => setDraft((d) => ({ ...d, lat, lng }))} />
            </div>

            <Check on={draft.hideExactLocation} onClick={() => set('hideExactLocation', !draft.hideExactLocation)}
                   label="Ẩn địa chỉ chính xác với người xem"
                   hint="Trang tin chỉ vẽ vùng tương đối. Địa chỉ đầy đủ chỉ cung cấp khi khách đặt lịch xem nhà." />

            <div>
              <span className="mb-1.5 block text-body font-semibold">
                Địa chỉ hiển thị trên tin đăng<span style={{ color: 'var(--pf)' }}> *</span>
              </span>
              {addressReady ? (
                <div className="space-y-2.5 rounded-xl p-3.5" style={{ background: 'var(--verified-soft)' }}>
                    <AddressLine label="Địa chỉ" value={diaChi} />
                </div>
              ) : (
                <p className="rounded-xl p-3.5 text-body"
                   style={{ background: '#f8f9fa', color: 'var(--text-muted)' }}>
                  Chọn phường/xã và số nhà để xem địa chỉ sẽ hiển thị.
                </p>
              )}
            </div>
          </div>
        </Modal>
      )}

      {preview && <Preview draft={draft} address={diaChi} onClose={() => setPreview(false)} />}
    </div>
  )
}

function Section({
  label, required, hint, summary, invalid, open, onToggle, innerRef, children,
}: {
  label: string; required: boolean; hint: string; summary: string
  invalid: boolean; open: boolean; onToggle: () => void
  innerRef: (el: HTMLDivElement | null) => void
  children: React.ReactNode
}) {
  return (
    <div ref={innerRef} className="pf-card" data-invalid={invalid ? '1' : '0'}>
      <button type="button" className="pf-head" aria-expanded={open} onClick={onToggle}>
        <span className="min-w-0 flex-1">
          <span className="block text-title font-bold">
            {label}
            {required && <span style={{ color: 'var(--pf)' }}> *</span>}
          </span>
          <span className="mt-0.5 block truncate text-body"
                style={{ color: invalid ? 'var(--pf)' : 'var(--text-muted)' }}>
            {invalid ? 'Còn thiếu thông tin bắt buộc' : (!open && summary ? summary : hint)}
          </span>
        </span>
        <ChevronDown className="pf-chev" size={CO_ICON.lon} aria-hidden="true" />
      </button>
      {open && <div className="pf-body">{children}</div>}
    </div>
  )
}

function AddressRow({ filled, invalid, onClick, children }: {
  filled: boolean; invalid: boolean; onClick: () => void; children: React.ReactNode
}) {
  return (
    <button type="button" onClick={onClick}
            className="pf-rowbtn flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors"
            style={{
              borderColor: invalid ? 'var(--pf)' : '#e3e7ec',
              borderStyle: filled ? 'solid' : 'dashed',
            }}>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full" style={{ background: '#fff5f4' }}>
        {filled
          ? <MapPinned size={CO_ICON.rong} aria-hidden="true" style={{ color: 'var(--pf)' }} />
          : <MapPinPlus size={CO_ICON.rong} aria-hidden="true" style={{ color: 'var(--pf)' }} />}
      </span>
      <span className="min-w-0 flex-1">{children}</span>
      <span aria-hidden="true" className="pf-icon-btn">
        {filled ? <SquarePen size={CO_ICON.vua} /> : <ChevronRight size={CO_ICON.lon} />}
      </span>
    </button>
  )
}

function AddressLine({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex items-start gap-2.5">
      <MapPin size={CO_ICON.lon} aria-hidden="true" className="mt-0.5 shrink-0"
              style={{ color: 'var(--pf)' }} />
      <span className="min-w-0">
        <span className="block text-meta font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-subtle)' }}>{label}</span>
        <span className="block text-base font-bold leading-snug">{value}</span>
      </span>
    </span>
  )
}

function Field({ label, required, error, group, children }: {
  label: string; required?: boolean; error?: string; group?: boolean; children: React.ReactNode
}) {
  const id = useId()
  const inner = (
    <>
      <span className="mb-1.5 block text-body font-semibold" id={group ? id : undefined}
            style={{ color: 'var(--text)' }}>
        {label}
        {required && <span style={{ color: 'var(--pf)' }}> *</span>}
      </span>
      {children}
      {error && <p className="mt-1 text-body font-medium" style={{ color: 'var(--pf)' }}>{error}</p>}
    </>
  )
  return group
    ? <div role="group" aria-labelledby={id}>{inner}</div>
    : <label className="block">{inner}</label>
}

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
            className="rounded-full border px-6 py-2.5 text-base font-semibold transition-colors"
            style={{
              borderColor: on ? 'var(--pf)' : 'var(--border-strong)',
              background: on ? '#fff5f4' : '#fff',
              color: on ? 'var(--pf)' : 'var(--text)',
            }}>
      {children}
    </button>
  )
}

function GhostBtn({ onClick, disabled, children }: {
  onClick: () => void; disabled?: boolean; children: React.ReactNode
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
            className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-body font-semibold transition-colors hover:bg-[#f8f9fa] disabled:opacity-50"
            style={{ borderColor: 'var(--border-strong)' }}>
      {children}
    </button>
  )
}

function Check({ on, onClick, label, hint, error }: {
  on: boolean; onClick: () => void; label: string; hint?: string; error?: string
}) {
  return (
    <div>
      <button type="button" onClick={onClick} aria-pressed={on} className="flex w-full items-start gap-3 text-left">
        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 text-white"
              style={{ borderColor: on ? 'var(--pf)' : 'var(--border-strong)', background: on ? 'var(--pf)' : 'transparent' }}>
          {on && <CheckIcon size={CO_ICON.nho} strokeWidth={NET_ICON_DAM} aria-hidden="true" />}
        </span>
        <span className="min-w-0">
          <span className="block text-base font-semibold">{label}</span>
          {hint && <span className="mt-0.5 block text-body" style={{ color: 'var(--text-muted)' }}>{hint}</span>}
        </span>
      </button>
      {error && <p className="mt-1 text-body font-medium" style={{ color: 'var(--pf)' }}>{error}</p>}
    </div>
  )
}

function Note({ tone, children }: { tone: 'info' | 'danger' | 'pending'; children: React.ReactNode }) {
  const map = {
    info: ['var(--primary-soft)', 'var(--primary-text)'],
    danger: ['#fdeaef', 'var(--pf)'],
    pending: ['var(--pending-soft)', 'var(--pending)'],
  } as const
  const [bg, fg] = map[tone]
  return (
    <div className="rounded-xl p-3.5 text-base leading-relaxed" style={{ background: bg, color: fg }}>
      {children}
    </div>
  )
}

function Summary({ draft, address }: { draft: Draft; address: string }) {
  const type = PROPERTY_TYPES.find((t) => t.code === draft.propertyType)
  const rows: [string, string][] = [
    ['Giao dịch', draft.transactionType === 'SALE' ? 'Bán' : 'Cho thuê'],
    ['Loại hình', type?.label ?? '—'],
    ['Địa chỉ', address],
    ['Diện tích', `${draft.areaSqm} m²`],
    ['Giá', `${formatPrice(draft.priceVnd)}${draft.transactionType === 'RENT' ? '/tháng' : ''}${draft.negotiable ? ' · thương lượng' : ''}`],
    ['Ảnh', `${draft.photos.length} ảnh`],
    ['Giấy tờ', `${LEGAL_DOC_TYPES.find((t) => t.code === draft.legalDocType)?.label ?? '—'} · ${draft.docs.length} tệp`],
    ['Liên hệ', [draft.contactName, draft.contactPhone, draft.contactEmail].filter(Boolean).join(' · ')],
    ['Mô tả', 'Tự viết'],
  ]
  return (
    <div>
      <h3 className="mb-2.5 text-title font-bold">Kiểm tra lại</h3>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k} className="flex gap-2 text-base">
            <dt className="shrink-0" style={{ color: 'var(--text-muted)' }}>{k}:</dt>
            <dd className="min-w-0 font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function Modal({ title, onClose, children, footer, maxWidth = '32rem' }: {
  title: string; onClose: () => void; children: React.ReactNode
  footer?: React.ReactNode; maxWidth?: string
}) {
  const khung = useHopThoai(true, onClose)

  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-center p-0 sm:items-center sm:p-4"
         style={{ background: 'rgba(16,32,58,.5)' }} onClick={onClose}>
      <div ref={khung} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
           className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white sm:rounded-2xl"
           style={{ maxWidth }}>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b px-5 py-4 sm:px-6"
             style={{ borderColor: '#e9ecef' }}>
          <strong className="text-title-lg font-bold">{title}</strong>
          <button type="button" onClick={onClose} aria-label="Đóng"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-[#f1f3f5]">
            <X size={CO_ICON.lon} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="shrink-0 border-t px-5 py-3 sm:px-6" style={{ borderColor: '#e9ecef' }}>{footer}</div>
        )}
      </div>
    </div>
  )
}

function Preview({ draft, address, onClose }: { draft: Draft; address: string; onClose: () => void }) {
  const type = PROPERTY_TYPES.find((t) => t.code === draft.propertyType)
  const cover = draft.photos[0]
  return (
    <Modal title="Xem trước" onClose={onClose} maxWidth="36rem">
      <div className="mb-3"><span className="badge badge-pending">Chưa thẩm định — tin chưa hiển thị công khai</span></div>
      {cover
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={cover} alt="" className="mb-3 aspect-[16/10] w-full rounded-xl object-cover" />
        : <div className="mb-3 grid aspect-[16/10] w-full place-items-center rounded-xl text-base"
               style={{ background: '#f1f3f5', color: 'var(--text-subtle)' }}>Chưa chọn ảnh</div>}
      <h3 className="text-title-lg font-bold leading-snug">{draft.title || 'Chưa có tiêu đề'}</h3>
      <p className="mt-2 text-title-lg font-bold" style={{ color: 'var(--pf)' }}>
        {draft.priceVnd > 0 ? formatPrice(draft.priceVnd) : 'Chưa có giá'}
        {draft.transactionType === 'RENT' && draft.priceVnd > 0 ? '/tháng' : ''}
        {draft.areaSqm > 0 && (
          <span className="ml-3 text-base font-semibold" style={{ color: 'var(--text-muted)' }}>{draft.areaSqm} m²</span>
        )}
      </p>
      <p className="mt-2 flex items-start gap-2 text-base" style={{ color: 'var(--text-muted)' }}>
        <MapPin size={CO_ICON.lon} aria-hidden="true" className="mt-0.5 shrink-0" style={{ color: 'var(--pf)' }} />
        {address}
      </p>
      {type && <p className="mt-2"><span className="badge badge-muted">{type.label}</span></p>}
      {draft.description && (
        <p className="mt-3 whitespace-pre-line text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          {draft.description.slice(0, 400)}{draft.description.length > 400 ? '…' : ''}
        </p>
      )}
    </Modal>
  )
}

function Success({ result, onDangTinKhac }: {
  result: Extract<SubmitResult, { ok: true }>
  onDangTinKhac: () => void
}) {
  return (
    <div data-task-screen className="pf-scope grid min-h-dvh place-items-center px-4" style={{ background: '#f8f9fa' }}>
      <div className="w-full max-w-2xl rounded-2xl bg-white p-8 text-center" style={{ border: '1px solid #e9ecef' }}>
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full" style={{ background: 'var(--verified-soft)' }}>
          <CheckIcon size={CO_ICON.to} strokeWidth={NET_ICON} style={{ color: 'var(--verified)' }} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-head font-bold">
          {result.daSua ? 'Đã nhận bản sửa' : 'Đã nhận tin đăng'}
        </h2>
        <p className="mt-2 text-title leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          {result.daSua ? (
            <>
              Tin <strong>{result.listingCode}</strong> đã tạm rời trang chính thức và đang{' '}
              <strong>chờ sàn duyệt lại nội dung</strong>. Duyệt xong tin hiện lại như cũ, giữ
              nguyên đường dẫn — mọi liên kết bạn đã chia sẻ vẫn dùng được.
            </>
          ) : (
            <>
              Tin <strong>{result.listingCode}</strong> đang <strong>chờ sàn duyệt nội dung</strong> —
              thường trong ngày làm việc. Duyệt xong tin lên trang chính thức và bạn nhận được thông báo.
            </>
          )}
        </p>
        {!result.daSua && result.propertyCode && (
          <p className="mt-3 rounded-[var(--radius)] p-3 text-base leading-relaxed"
             style={{ background: 'var(--verified-soft)', color: 'var(--text)' }}>
            Muốn tin thêm nhãn <strong>&ldquo;Đã xác thực&rdquo;</strong> và xếp cao hơn? Nộp giấy tờ
            cho tài sản <strong>{result.propertyCode}</strong> để chuyên viên đối chiếu với chủ sở hữu.
            Việc này tách riêng, làm lúc nào cũng được và không giữ tin lại.
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/tai-khoan/tin-dang" className="pf-pill">
            Theo dõi tin của tôi <ArrowRight size={CO_ICON.lon} aria-hidden="true" />
          </Link>
          <Link href={`/${result.slug}`}
                className="inline-flex items-center gap-2 rounded-full border px-6 py-3 font-semibold"
                style={{ borderColor: 'var(--border-strong)' }}>
            Xem thử tin của tôi
          </Link>
          <button type="button"
                  onClick={onDangTinKhac}
                  className="inline-flex items-center gap-2 rounded-full border px-6 py-3 font-semibold"
                  style={{ borderColor: 'var(--border-strong)' }}>
            Đăng tin khác
          </button>
        </div>
      </div>
    </div>
  )
}

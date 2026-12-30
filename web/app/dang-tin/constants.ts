import { z } from 'zod'
import { DIRECTIONS, FURNISHING, LEGAL_DOC_TYPES, PROPERTY_TYPES, propertyTypeLabel } from '@/lib/domain/taxonomy'

export const STEPS = [
  { key: 'info',  label: 'Thông tin BĐS',  hint: 'Nhu cầu, địa chỉ, thông số và liên hệ' },
  { key: 'media', label: 'Ảnh & mô tả',    hint: 'Ảnh thật của tài sản, tiêu đề và mô tả' },
  { key: 'legal', label: 'Hồ sơ pháp lý',  hint: 'Giấy tờ (không bắt buộc) rồi gửi tin đi duyệt' },
] as const

export const SECTIONS = [
  { key: 'need',    step: 'info',  label: 'Nhu cầu',           required: true,  hint: 'Bán hay cho thuê' },
  { key: 'address', step: 'info',  label: 'Địa chỉ',           required: true,  hint: 'Phường/xã, đường và số nhà' },
  { key: 'main',    step: 'info',  label: 'Thông tin chính',   required: true,  hint: 'Loại hình, diện tích, mức giá' },
  { key: 'extra',   step: 'info',  label: 'Thông tin khác',    required: false, hint: 'Hướng, mặt tiền, đường vào, nội thất' },
  { key: 'contact', step: 'info',  label: 'Thông tin liên hệ', required: true,  hint: 'Tên, email, số điện thoại' },
  { key: 'photos',  step: 'media', label: 'Ảnh tài sản',       required: true,  hint: 'Tối thiểu 3 ảnh' },
  { key: 'text',    step: 'media', label: 'Tiêu đề và mô tả',  required: true,  hint: 'Mô tả ngắn gọn, đúng thực tế' },
  { key: 'docs',    step: 'legal', label: 'Giấy tờ pháp lý',   required: true,  hint: 'Sổ đỏ, CCCD chủ sở hữu' },
  { key: 'confirm', step: 'legal', label: 'Cam kết và xem lại',required: true,  hint: 'Kiểm tra rồi gửi thẩm định' },
] as const

export type SectionKey = (typeof SECTIONS)[number]['key']

export type StepKey = (typeof STEPS)[number]['key']

export const DOC_SLOTS = [
  { docType: 'SO_DO',        label: 'Giấy chứng nhận quyền sử dụng đất (sổ đỏ/sổ hồng)', required: false },
  { docType: 'CCCD',         label: 'CCCD của chủ sở hữu',                                required: false },
  { docType: 'DONG_SO_HUU',  label: 'Văn bản đồng ý của đồng sở hữu (nếu có)',            required: false },
  { docType: 'GIAY_UY_QUYEN',label: 'Giấy uỷ quyền (nếu môi giới đăng hộ)',               required: false },
] as const

const MA_LOAI = PROPERTY_TYPES.map((x) => x.code) as [string, ...string[]]
const MA_HUONG = DIRECTIONS.map((x) => x.code) as [string, ...string[]]
const MA_NOI_THAT = FURNISHING.map((x) => x.code) as [string, ...string[]]
const MA_GIAY_TO = LEGAL_DOC_TYPES.map((x) => x.code) as [string, ...string[]]

const DUONG_DAN_ANH = z.string().regex(/^\/[\w\-./]+$/, 'Đường dẫn ảnh không hợp lệ')

const KHUNG_HA_NOI = { latMin: 20.50, latMax: 21.45, lngMin: 105.25, lngMax: 106.10 }

const DUONG_DAN_TEP = z.string()
  .regex(/^\/[\w\-./]+$/, 'Giấy tờ phải là tệp tải lên sàn, không nhận liên kết bên ngoài')
  .refine((u) => !u.startsWith('//') && !u.includes('..'), 'Đường dẫn tệp không hợp lệ')

export const draftSchema = z.object({
  transactionType: z.enum(['SALE', 'RENT']),
  propertyType: z.enum(MA_LOAI, { message: 'Chọn loại bất động sản' }),
  wardId: z.string().min(1, 'Chọn phường/xã'),
  streetName: z.string().trim().max(120, 'Tên đường quá dài').nullable(),
  addressLine: z.string().trim().min(3, 'Nhập số nhà / ngõ ngách').max(200, 'Địa chỉ quá dài'),
  projectId: z.string().nullable(),
  lat: z.number()
    .min(KHUNG_HA_NOI.latMin, 'Toạ độ nằm ngoài Hà Nội')
    .max(KHUNG_HA_NOI.latMax, 'Toạ độ nằm ngoài Hà Nội'),
  lng: z.number()
    .min(KHUNG_HA_NOI.lngMin, 'Toạ độ nằm ngoài Hà Nội')
    .max(KHUNG_HA_NOI.lngMax, 'Toạ độ nằm ngoài Hà Nội'),
  hideExactLocation: z.boolean(),

  areaSqm: z.number().positive('Diện tích phải lớn hơn 0').max(100000, 'Diện tích không hợp lệ'),
  bedrooms: z.number().int('Số phòng ngủ phải là số nguyên').min(0, 'Số phòng ngủ không âm').max(50, 'Số phòng ngủ tối đa 50').nullable(),
  bathrooms: z.number().int('Số phòng vệ sinh phải là số nguyên').min(0, 'Số phòng vệ sinh không âm').max(50, 'Số phòng vệ sinh tối đa 50').nullable(),
  floors: z.number().int('Số tầng phải là số nguyên').min(0, 'Số tầng không âm').max(100, 'Số tầng tối đa 100').nullable(),
  direction: z.enum(MA_HUONG).nullable(),
  furnishing: z.enum(MA_NOI_THAT).nullable(),
  frontageM: z.number().min(0, 'Mặt tiền không âm').max(500, 'Mặt tiền tối đa 500 m').nullable(),
  roadWidthM: z.number().min(0, 'Đường vào không âm').max(200, 'Đường vào tối đa 200 m').nullable(),

  priceVnd: z.number().positive('Nhập giá')
    .max(1e13, 'Giá vượt mức hợp lý — kiểm tra lại đơn vị (tỷ / triệu / VND)'),
  priceUnit: z.enum(['TOTAL', 'PER_MONTH']),
  priceInputUnit: z.enum(['DONG', 'TRIEU', 'TY']),
  negotiable: z.boolean(),

  title: z.string().trim().min(12, 'Tiêu đề tối thiểu 12 ký tự').max(160, 'Tiêu đề tối đa 160 ký tự'),
  description: z.string().trim().min(30, 'Mô tả tối thiểu 30 ký tự').max(5000, 'Mô tả tối đa 5.000 ký tự'),
  descriptionDraft: z.string().nullable(),

  photos: z.array(DUONG_DAN_ANH).min(1, 'Cần ít nhất 1 ảnh').max(30, 'Tối đa 30 ảnh'),
  coverIndex: z.number().int('Ảnh bìa không hợp lệ').min(0, 'Ảnh bìa không hợp lệ'),

  legalDocType: z.enum(MA_GIAY_TO).nullable(),
  docs: z.array(z.object({
    docType: z.enum(DOC_SLOTS.map((x) => x.docType) as [string, ...string[]], {
      message: 'Loại giấy tờ không có trong danh mục',
    }),
    fileName: z.string().trim().min(1, 'Thiếu tên tệp').max(200, 'Tên tệp quá dài'),
    fileUrl: DUONG_DAN_TEP,
  })).max(DOC_SLOTS.length, 'Thừa giấy tờ so với danh mục'),
  authorized: z.literal(true, { message: 'Phải xác nhận bạn có quyền đăng tài sản này' }),

  contactName: z.string().trim().min(2, 'Nhập tên liên hệ').max(80, 'Tên liên hệ quá dài'),
  contactPhone: z.string().regex(/^0\d{9}$/, 'Số điện thoại 10 số, bắt đầu bằng 0'),
  contactEmail: z.string().email('Email không hợp lệ').or(z.literal('')).nullable(),
  hidePhone: z.boolean(),
})
  .superRefine((d, ctx) => {
    const loai = PROPERTY_TYPES.find((t) => t.code === d.propertyType)
    if (loai) {
      const duoc = d.transactionType === 'SALE' ? loai.forSale : loai.forRent
      if (!duoc) {
        ctx.addIssue({
          code: 'custom',
          path: ['propertyType'],
          message: `${propertyTypeLabel(d.propertyType)} không ${d.transactionType === 'SALE' ? 'bán' : 'cho thuê'} được trên sàn`,
        })
      }
    }

    const donViDung = d.transactionType === 'SALE' ? 'TOTAL' : 'PER_MONTH'
    if (d.priceUnit !== donViDung) {
      ctx.addIssue({
        code: 'custom',
        path: ['priceUnit'],
        message: d.transactionType === 'SALE'
          ? 'Tin bán phải ghi giá tổng, không phải giá theo tháng'
          : 'Tin cho thuê phải ghi giá theo tháng',
      })
    }

    if (d.photos.length > 0 && d.coverIndex > d.photos.length - 1) {
      ctx.addIssue({ code: 'custom', path: ['coverIndex'], message: 'Ảnh bìa không nằm trong số ảnh đã chọn' })
    }

    const loaiTep = d.docs.map((x) => x.docType)
    if (new Set(loaiTep).size !== loaiTep.length) {
      ctx.addIssue({ code: 'custom', path: ['docs'], message: 'Mỗi loại giấy tờ chỉ nộp một tệp' })
    }
  })

export type Draft = z.infer<typeof draftSchema>

export const EMPTY_DRAFT = {
  transactionType: 'SALE',
  propertyType: '', wardId: '', streetName: null, addressLine: '', projectId: null,
  lat: 21.0278, lng: 105.8342, hideExactLocation: false,
  areaSqm: 0, bedrooms: null, bathrooms: null, floors: null,
  direction: null, furnishing: null, frontageM: null, roadWidthM: null,
  priceVnd: 0, priceUnit: 'TOTAL', priceInputUnit: 'TY', negotiable: false,
  title: '', description: '', descriptionDraft: null,
  photos: [], coverIndex: 0,
  legalDocType: null, docs: [], authorized: false,
  contactName: '', contactPhone: '', contactEmail: '', hidePhone: true,
} as unknown as Draft

export const FIELDS_BY_SECTION: Record<SectionKey, (keyof Draft)[]> = {
  need:    ['transactionType'],
  address: ['wardId', 'streetName', 'addressLine', 'projectId', 'lat', 'lng', 'hideExactLocation'],
  main:    ['propertyType', 'areaSqm', 'bedrooms', 'bathrooms', 'floors',
            'priceVnd', 'priceUnit', 'priceInputUnit', 'negotiable'],
  extra:   ['direction', 'furnishing', 'frontageM', 'roadWidthM'],
  contact: ['contactName', 'contactPhone', 'contactEmail', 'hidePhone'],
  photos:  ['photos', 'coverIndex'],
  text:    ['title', 'description'],
  docs:    ['legalDocType', 'docs'],
  confirm: ['authorized'],
}

const FIELDS_BY_STEP: Record<StepKey, (keyof Draft)[]> = {
  info:  sectionsOf('info').flatMap((k) => FIELDS_BY_SECTION[k]),
  media: sectionsOf('media').flatMap((k) => FIELDS_BY_SECTION[k]),
  legal: sectionsOf('legal').flatMap((k) => FIELDS_BY_SECTION[k]),
}

export function sectionsOf(step: StepKey): SectionKey[] {
  return SECTIONS.filter((s) => s.step === step).map((s) => s.key)
}

export function sectionOfField(field: keyof Draft): SectionKey | null {
  for (const s of SECTIONS) {
    if (FIELDS_BY_SECTION[s.key].includes(field)) return s.key
  }
  return null
}

export function validateStep(step: StepKey, draft: Draft): Partial<Record<keyof Draft, string>> {
  const res = draftSchema.safeParse(draft)
  const out: Partial<Record<keyof Draft, string>> = {}
  if (res.success) return out

  const mine = new Set<string>(FIELDS_BY_STEP[step] as string[])
  for (const issue of res.error.issues) {
    const field = issue.path[0]
    if (typeof field === 'string' && mine.has(field) && !out[field as keyof Draft]) {
      out[field as keyof Draft] = issue.message
    }
  }

  if (step === 'legal') {
    for (const slot of DOC_SLOTS) {
      if (slot.required && !draft.docs.some((d) => d.docType === slot.docType)) {
        out.docs = 'Còn thiếu giấy tờ bắt buộc'
        break
      }
    }
  }
  return out
}

export type SubmitResult =
  | { ok: true; caseId?: string; listingCode: string; propertyCode?: string; slug: string; daSua?: boolean }
  | { ok: false; error: string }

export type DraftDescriptionResult =
  | { ok: true; text: string; warnings: string[]; poisUsed: { name: string; distanceM: number }[] }
  | { ok: false; error: string }

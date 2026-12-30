export const TRANSACTION_TYPES = {
  SALE: { code: 'SALE', label: 'Nhà đất bán', slug: 'nha-dat-ban' },
  RENT: { code: 'RENT', label: 'Nhà đất cho thuê', slug: 'nha-dat-cho-thue' },
} as const
export type TransactionType = keyof typeof TRANSACTION_TYPES

export const PROPERTY_TYPES = [
  { code: 'CAN_HO',      label: 'Căn hộ chung cư',    slugSale: 'ban-can-ho-chung-cu',  slugRent: 'cho-thue-can-ho-chung-cu', forSale: true,  forRent: true,  hasRooms: true,  icon: 'building-2' },
  { code: 'NHA_RIENG',   label: 'Nhà riêng',          slugSale: 'ban-nha-rieng',        slugRent: 'cho-thue-nha-rieng',       forSale: true,  forRent: true,  hasRooms: true,  icon: 'home' },
  { code: 'NHA_PHO',     label: 'Nhà mặt phố',        slugSale: 'ban-nha-mat-pho',      slugRent: 'cho-thue-nha-mat-pho',     forSale: true,  forRent: true,  hasRooms: true,  icon: 'store' },
  { code: 'BIET_THU',    label: 'Biệt thự, liền kề',  slugSale: 'ban-biet-thu-lien-ke', slugRent: 'cho-thue-biet-thu',        forSale: true,  forRent: true,  hasRooms: true,  icon: 'castle' },
  { code: 'SHOPHOUSE',   label: 'Shophouse',          slugSale: 'ban-shophouse',        slugRent: 'cho-thue-shophouse',       forSale: true,  forRent: true,  hasRooms: false, icon: 'shopping-bag' },
  { code: 'DAT_NEN',     label: 'Đất nền dự án',      slugSale: 'ban-dat-nen-du-an',    slugRent: null,                        forSale: true,  forRent: false, hasRooms: false, icon: 'land-plot' },
  { code: 'DAT',         label: 'Đất',                slugSale: 'ban-dat',              slugRent: 'cho-thue-dat',              forSale: true,  forRent: true,  hasRooms: false, icon: 'trees' },
  { code: 'KHO_XUONG',   label: 'Kho, nhà xưởng',     slugSale: 'ban-kho-nha-xuong',    slugRent: 'cho-thue-kho-nha-xuong',   forSale: true,  forRent: true,  hasRooms: false, icon: 'warehouse' },
  { code: 'VAN_PHONG',   label: 'Văn phòng',          slugSale: null,                    slugRent: 'cho-thue-van-phong',       forSale: false, forRent: true,  hasRooms: false, icon: 'briefcase' },
  { code: 'PHONG_TRO',   label: 'Nhà trọ, phòng trọ', slugSale: null,                    slugRent: 'cho-thue-phong-tro',       forSale: false, forRent: true,  hasRooms: true,  icon: 'bed-single' },
] as const
export type PropertyTypeCode = (typeof PROPERTY_TYPES)[number]['code']

export const propertyTypeLabel = (code: string) =>
  PROPERTY_TYPES.find((t) => t.code === code)?.label ?? code

export const propertyTypesFor = (tx: TransactionType) =>
  PROPERTY_TYPES.filter((t) => (tx === 'SALE' ? t.forSale : t.forRent))

export const DIRECTIONS = [
  { code: 'DONG', label: 'Đông' }, { code: 'TAY', label: 'Tây' },
  { code: 'NAM', label: 'Nam' }, { code: 'BAC', label: 'Bắc' },
  { code: 'DONG_BAC', label: 'Đông Bắc' }, { code: 'DONG_NAM', label: 'Đông Nam' },
  { code: 'TAY_BAC', label: 'Tây Bắc' }, { code: 'TAY_NAM', label: 'Tây Nam' },
] as const
export const directionLabel = (c?: string | null) =>
  DIRECTIONS.find((d) => d.code === c)?.label ?? '—'

export const LEGAL_DOC_TYPES = [
  { code: 'SO_DO',   label: 'Sổ đỏ' },
  { code: 'SO_HONG', label: 'Sổ hồng' },
  { code: 'HDMB',    label: 'Hợp đồng mua bán' },
  { code: 'CHO_SO',  label: 'Đang chờ sổ' },
  { code: 'KHAC',    label: 'Giấy tờ khác' },
] as const
export const legalDocLabel = (c?: string | null) =>
  LEGAL_DOC_TYPES.find((d) => d.code === c)?.label ?? '—'

export const FURNISHING = [
  { code: 'NONE',  label: 'Không nội thất' },
  { code: 'BASIC', label: 'Nội thất cơ bản' },
  { code: 'FULL',  label: 'Nội thất đầy đủ' },
] as const
export const furnishingLabel = (c?: string | null) =>
  FURNISHING.find((f) => f.code === c)?.label ?? '—'

export const PRICE_BANDS_SALE = [
  { slug: 'duoi-1-ty',    label: 'Dưới 1 tỷ',      min: 0,              max: 1_000_000_000 },
  { slug: 'tu-1-2-ty',    label: '1 - 2 tỷ',       min: 1_000_000_000,  max: 2_000_000_000 },
  { slug: 'tu-2-3-ty',    label: '2 - 3 tỷ',       min: 2_000_000_000,  max: 3_000_000_000 },
  { slug: 'tu-3-5-ty',    label: '3 - 5 tỷ',       min: 3_000_000_000,  max: 5_000_000_000 },
  { slug: 'tu-5-7-ty',    label: '5 - 7 tỷ',       min: 5_000_000_000,  max: 7_000_000_000 },
  { slug: 'tu-7-10-ty',   label: '7 - 10 tỷ',      min: 7_000_000_000,  max: 10_000_000_000 },
  { slug: 'tren-10-ty',   label: 'Trên 10 tỷ',     min: 10_000_000_000, max: null },
] as const

export const PRICE_BANDS_RENT = [
  { slug: 'duoi-5-trieu',   label: 'Dưới 5 triệu',  min: 0,          max: 5_000_000 },
  { slug: 'tu-5-10-trieu',  label: '5 - 10 triệu',  min: 5_000_000,  max: 10_000_000 },
  { slug: 'tu-10-20-trieu', label: '10 - 20 triệu', min: 10_000_000, max: 20_000_000 },
  { slug: 'tu-20-40-trieu', label: '20 - 40 triệu', min: 20_000_000, max: 40_000_000 },
  { slug: 'tren-40-trieu',  label: 'Trên 40 triệu', min: 40_000_000, max: null },
] as const

export const AREA_BANDS = [
  { slug: 'duoi-30-m2',  label: 'Dưới 30 m²',  min: 0,   max: 30 },
  { slug: 'tu-30-50-m2', label: '30 - 50 m²',  min: 30,  max: 50 },
  { slug: 'tu-50-80-m2', label: '50 - 80 m²',  min: 50,  max: 80 },
  { slug: 'tu-80-100-m2',label: '80 - 100 m²', min: 80,  max: 100 },
  { slug: 'tren-100-m2', label: 'Trên 100 m²', min: 100, max: null },
] as const

export const SORT_OPTIONS = [
  { code: 'RELEVANT',   label: 'Liên quan nhất' },
  { code: 'NEWEST',     label: 'Tin mới nhất' },
  { code: 'PRICE_ASC',  label: 'Giá thấp đến cao' },
  { code: 'PRICE_DESC', label: 'Giá cao đến thấp' },
  { code: 'AREA_DESC',  label: 'Diện tích lớn nhất' },
  { code: 'PPSM_ASC',   label: 'Giá/m² thấp nhất' },
] as const
export type SortCode = (typeof SORT_OPTIONS)[number]['code']

export const LEGAL_STATUS: Record<string, { label: string; tone: string; short: string }> = {
  DRAFT:           { label: 'Nháp',                   tone: 'muted',    short: 'Nháp' },
  DOCS_PENDING:    { label: 'Chờ nộp giấy tờ',        tone: 'muted',    short: 'Chờ giấy tờ' },
  SUBMITTED:       { label: 'Đã nộp hồ sơ',           tone: 'info',     short: 'Đã nộp' },
  AUTO_CHECKING:   { label: 'Đang kiểm tra tự động',  tone: 'info',     short: 'Kiểm tra tự động' },
  AUTO_REJECTED:   { label: 'Không qua kiểm tra',     tone: 'danger',   short: 'Bị loại' },
  MANUAL_REVIEW:   { label: 'Đang thẩm định',         tone: 'pending',  short: 'Đang thẩm định' },
  INFO_REQUESTED:  { label: 'Cần bổ sung giấy tờ',    tone: 'pending',  short: 'Cần bổ sung' },
  ESCALATED:       { label: 'Chờ phê duyệt cấp cao',  tone: 'pending',  short: 'Chờ cấp cao' },
  VERIFIED:        { label: 'Đã xác thực pháp lý',    tone: 'verified', short: 'Đã xác thực' },
  REVERIFY_NEEDED: { label: 'Cần thẩm định lại',      tone: 'pending',  short: 'Thẩm định lại' },
  REJECTED:        { label: 'Bị từ chối',             tone: 'danger',   short: 'Từ chối' },
  SUSPENDED:       { label: 'Tạm đình chỉ',           tone: 'danger',   short: 'Đình chỉ' },
  EXPIRED_REQUEST: { label: 'Quá hạn phản hồi',       tone: 'muted',    short: 'Quá hạn' },
  ARCHIVED:        { label: 'Đã lưu trữ',             tone: 'muted',    short: 'Lưu trữ' },
}

export const LISTING_STATUS: Record<string, { label: string; tone: string }> = {
  DRAFT:             { label: 'Nháp',                tone: 'muted' },
  WAITING_PROPERTY:  { label: 'Chờ xác thực tài sản',tone: 'info' },
  CONTENT_REVIEW:    { label: 'Chờ duyệt nội dung',  tone: 'pending' },
  CONTENT_REJECTED:  { label: 'Nội dung bị từ chối', tone: 'danger' },
  PUBLISHED:         { label: 'Đang hiển thị',       tone: 'verified' },
  HIDDEN:            { label: 'Đã tạm ẩn',           tone: 'muted' },
  REPORTED_HOLD:     { label: 'Tạm ẩn do bị báo cáo',tone: 'danger' },
  TAKEN_DOWN:        { label: 'Đã bị gỡ',            tone: 'danger' },
  RESERVED:          { label: 'Đã có cọc',           tone: 'accent' },
  SOLD:              { label: 'Đã bán / đã thuê',    tone: 'muted' },
  EXPIRED:           { label: 'Hết hạn hiển thị',    tone: 'muted' },
}

export const UNIT_STATUS: Record<string, { label: string; tone: string }> = {
  AVAILABLE:     { label: 'Còn hàng',      tone: 'verified' },
  HELD:          { label: 'Đang giữ chỗ',  tone: 'pending' },
  BOOKED:        { label: 'Đã booking',    tone: 'accent' },
  DEPOSITED:     { label: 'Đã đặt cọc',    tone: 'info' },
  SOLD:          { label: 'Đã bán',        tone: 'muted' },
  LOCKED_BY_DEV: { label: 'CĐT khoá hàng', tone: 'muted' },
}

export const DEAL_STAGES = [
  { code: 'NEW',             label: 'Khách mới' },
  { code: 'CONTACTED',       label: 'Đã liên hệ' },
  { code: 'QUALIFIED',       label: 'Đã sàng lọc' },
  { code: 'VIEWING',         label: 'Đang dẫn xem' },
  { code: 'NEGOTIATING',     label: 'Đang đàm phán' },
  { code: 'DEPOSIT_AGREED',  label: 'Thống nhất cọc' },
  { code: 'DEPOSIT_PAID',    label: 'Đã đặt cọc' },
  { code: 'CONTRACT_SIGNED', label: 'Đã ký hợp đồng' },
  { code: 'COMPLETED',       label: 'Hoàn tất' },
] as const

export const RISK_FLAGS: Record<string, { label: string; desc: string }> = {
  PRICE_ANOMALY:       { label: 'Giá bất thường',        desc: 'Giá lệch đáng kể so với mặt bằng khu vực' },
  NAME_MISMATCH:       { label: 'Tên không khớp',        desc: 'Tên trên giấy tờ khác với CCCD đã xác thực' },
  DUPLICATE_SUSPECT:   { label: 'Nghi trùng lặp',        desc: 'Có tài sản khác trùng số sổ hoặc địa chỉ' },
  IMAGE_REUSED:        { label: 'Ảnh dùng lại',          desc: 'Ảnh đã xuất hiện ở tin đăng khác' },
  NATIONAL_NOT_FOUND:  { label: 'Không có mã quốc gia',  desc: 'Chưa tìm thấy trong hệ thống thông tin quốc gia' },
}

export const REJECT_REASONS = [
  { code: 'DOC_MISSING',    label: 'Thiếu giấy tờ bắt buộc' },
  { code: 'DOC_INVALID',    label: 'Giấy tờ không đọc được / không hợp lệ' },
  { code: 'OWNER_MISMATCH', label: 'Chủ sở hữu không khớp' },
  { code: 'DUPLICATE',      label: 'Tài sản đã tồn tại trên hệ thống' },
  { code: 'AREA_MISMATCH',  label: 'Diện tích không khớp giấy tờ' },
  { code: 'LEGAL_ISSUE',    label: 'Có vấn đề pháp lý (thế chấp, tranh chấp, quy hoạch)' },
  { code: 'FRAUD_SUSPECT',  label: 'Nghi ngờ giả mạo giấy tờ' },
  { code: 'OTHER',          label: 'Lý do khác' },
] as const

export const INFO_REASONS = [
  { code: 'DOC_MISSING',    label: 'Thiếu giấy tờ bắt buộc' },
  { code: 'DOC_UNREADABLE', label: 'Ảnh giấy tờ mờ, không đọc được' },
  { code: 'DOC_PARTIAL',    label: 'Thiếu mặt sau / thiếu trang' },
  { code: 'NEED_COOWNER',   label: 'Cần văn bản đồng ý của đồng sở hữu' },
  { code: 'NEED_MARRIAGE',  label: 'Cần giấy xác nhận tình trạng hôn nhân' },
  { code: 'OTHER',          label: 'Lý do khác' },
] as const

export function nhanLyDo(code: string | null | undefined): string | null {
  if (!code) return null
  return [...REJECT_REASONS, ...INFO_REASONS].find((r) => r.code === code)?.label ?? code
}

export const badgeClass = (tone: string) => `badge badge-${tone}`

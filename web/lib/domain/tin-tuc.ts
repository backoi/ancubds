export const DANH_MUC_BAI = [
  {
    code: 'WIKI',
    ten: 'Kiến thức pháp lý',
    nhan: 'Kiến thức',
    mo: 'Hướng dẫn thủ tục sang tên, kiểm tra sổ đỏ, thuế phí, đặt cọc và quy hoạch — biên soạn bởi bộ phận thẩm định pháp lý của sàn.',
  },
  {
    code: 'PHAN_TICH',
    ten: 'Phân tích thị trường',
    nhan: 'Phân tích',
    mo: 'Phân tích dựa trên dữ liệu tin đăng và giao dịch thật trên sàn, không lấy lại từ nguồn khác.',
  },
  {
    code: 'TIN_TUC',
    ten: 'Tin tức',
    nhan: 'Tin tức',
    mo: 'Tin thị trường và chính sách ảnh hưởng tới người mua, người bán nhà đất.',
  },
] as const

export type MaDanhMucBai = (typeof DANH_MUC_BAI)[number]['code']

export function timDanhMuc(code?: string | null) {
  return DANH_MUC_BAI.find((d) => d.code === code)
}

export const tenDanhMuc = (code?: string | null) => timDanhMuc(code)?.ten ?? 'Tin tức'

export const nhanDanhMuc = (code?: string | null) => timDanhMuc(code)?.nhan ?? 'Tin tức'

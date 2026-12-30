export const SU_KIEN_TIN_KHONG_CON = 'ancu:tin-khong-con'

export function baoTinKhongCon() {
  window.dispatchEvent(new Event(SU_KIEN_TIN_KHONG_CON))
}

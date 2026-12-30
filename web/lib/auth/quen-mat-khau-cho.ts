import 'server-only'
import { cookies } from 'next/headers'
import { docVe, taoVe } from './ve-xac-thuc'

const CHO_MA = 'bds_quen_cho_ma'
const DA_XAC_THUC = 'bds_quen_ok'

const HAN_CHO_MA_GIAY = 10 * 60
const HAN_XAC_THUC_GIAY = 15 * 60

async function dat(ten: string, giaTri: string, hanGiay: number) {
  const store = await cookies()
  store.set(ten, giaTri, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: hanGiay,
    secure: process.env.NODE_ENV === 'production',
  })
}

export async function datChoNhapMa(email: string) {
  await dat(CHO_MA, taoVe(email, 'quen-cho-ma'), HAN_CHO_MA_GIAY)
}

export async function docChoNhapMa(): Promise<string | null> {
  const store = await cookies()
  return docVe(store.get(CHO_MA)?.value, 'quen-cho-ma')
}

export async function datDaXacThuc(email: string): Promise<string> {
  const ve = taoVe(email, 'quen-da-xac-thuc')
  await dat(DA_XAC_THUC, ve, HAN_XAC_THUC_GIAY)
  const store = await cookies()
  store.delete(CHO_MA)
  return ve
}

export async function docDaXacThuc(): Promise<string | null> {
  const store = await cookies()
  return docVe(store.get(DA_XAC_THUC)?.value, 'quen-da-xac-thuc')
}

export async function veDaXacThuc(): Promise<string | null> {
  const store = await cookies()
  const v = store.get(DA_XAC_THUC)?.value ?? null
  return v && docVe(v, 'quen-da-xac-thuc') ? v : null
}

export async function xoaDoDang() {
  const store = await cookies()
  store.delete(CHO_MA)
  store.delete(DA_XAC_THUC)
}

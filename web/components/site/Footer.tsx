import Link from 'next/link'
import { Phone, Mail, LifeBuoy, MapPin, ShieldCheck, FileText } from 'lucide-react'
import { Logo } from './Logo'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

const DON_VI: {
  ten: string
  phapNhan: string | null
  diaChi: string | null
  maSo: string | null
  daiDien: string | null
  hotline: string | null
  hotlineRaw: string | null
  email: string | null
  banDo: string | null
} = {
  ten: 'Sàn giao dịch bất động sản An Cư',
  phapNhan: 'Công ty Cổ phần Giáo dục số Đại Việt',
  diaChi: 'Lô 5, số 49 ngõ 15 phố An Dương Vương, P. Phú Thượng, TP. Hà Nội',
  maSo: '0111608499',
  daiDien: 'Ông Vũ Bắc Hà — Tổng Giám đốc',
  hotline: null,
  hotlineRaw: null,
  email: null,
  banDo: null,
}

const MANG_XA_HOI: { ten: string; href: string; qr: string; mo: string }[] = []

const COLS = [
  {
    title: 'Nhà đất bán',
    links: [
      { href: '/ban-can-ho-chung-cu', label: 'Bán căn hộ chung cư' },
      { href: '/ban-nha-rieng', label: 'Bán nhà riêng' },
      { href: '/ban-nha-mat-pho', label: 'Bán nhà mặt phố' },
      { href: '/ban-biet-thu-lien-ke', label: 'Bán biệt thự, liền kề' },
      { href: '/ban-dat', label: 'Bán đất' },
    ],
  },
  {
    title: 'Nhà đất cho thuê',
    links: [
      { href: '/cho-thue-can-ho-chung-cu', label: 'Cho thuê căn hộ' },
      { href: '/cho-thue-nha-rieng', label: 'Cho thuê nhà riêng' },
      { href: '/cho-thue-van-phong', label: 'Cho thuê văn phòng' },
      { href: '/cho-thue-phong-tro', label: 'Cho thuê phòng trọ' },
    ],
  },
  {
    title: 'Hướng dẫn',
    links: [
      { href: '/gioi-thieu', label: 'Về chúng tôi' },
      { href: '/tin-tuc?danh-muc=WIKI', label: 'Kiến thức pháp lý' },
      { href: '/gia-nha-dat', label: 'Tra mặt bằng giá' },
      { href: '/cong-cu/tinh-khoan-vay', label: 'Tính khoản vay' },
      { href: '/lien-he', label: 'Liên hệ' },
    ],
  },
  {
    title: 'Quy định',
    links: [
      { href: '/quy-che-hoat-dong', label: 'Quy chế hoạt động sàn' },
      { href: '/chinh-sach-bao-mat', label: 'Chính sách bảo vệ dữ liệu' },
      { href: '/xac-thuc-nghia-la-gi', label: 'Nhãn xác thực nghĩa là gì?' },
    ],
  },
]

function OLienHe({ icon: I, nhan, giaTri, href }: {
  icon: typeof Phone; nhan: string; giaTri: string; href: string
}) {
  return (
    <a href={href} className="flex items-center gap-3 transition-opacity hover:opacity-80">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full"
            style={{ background: 'var(--primary-soft)', color: 'var(--primary-text)' }}>
        <I size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-caption" style={{ color: 'var(--text-subtle)' }}>{nhan}</span>
        <span className="block truncate text-body font-bold" style={{ color: 'var(--text)' }}>{giaTri}</span>
      </span>
    </a>
  )
}

export function Footer() {
  return (
    <footer className="border-t" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border)' }}>
      <div className="container-page py-10">
        <div className="flex flex-col gap-6 border-b pb-7 lg:flex-row lg:items-center lg:justify-between"
             style={{ borderColor: 'var(--border)' }}>
          <Logo />
          <div className="grid gap-5 sm:grid-cols-3 lg:gap-8">
            {DON_VI.hotline && DON_VI.hotlineRaw && (
              <OLienHe icon={Phone} nhan="Hotline" giaTri={DON_VI.hotline} href={`tel:${DON_VI.hotlineRaw}`} />
            )}
            {DON_VI.email && (
              <OLienHe icon={Mail} nhan="Email hỗ trợ" giaTri={DON_VI.email} href={`mailto:${DON_VI.email}`} />
            )}
            <OLienHe icon={LifeBuoy} nhan="Trung tâm trợ giúp" giaTri="Gửi yêu cầu" href="/lien-he" />
          </div>
        </div>

        <div className="grid gap-8 pt-7 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-body font-bold uppercase tracking-wide" style={{ color: 'var(--text)' }}>
              {DON_VI.ten}
            </h2>
            {DON_VI.diaChi && (
              <p className="mt-3 flex items-start gap-2 text-body" style={{ color: 'var(--text)' }}>
                <MapPin size={CO_ICON.vua} strokeWidth={NET_ICON} aria-hidden="true" className="mt-0.5 shrink-0" />
                <span>{DON_VI.diaChi}</span>
              </p>
            )}
            {DON_VI.banDo && (
              <a href={DON_VI.banDo} target="_blank" rel="noopener noreferrer"
                 className="mt-3 flex items-start gap-2 text-body transition-colors hover:text-[var(--primary-text)]"
                 style={{ color: 'var(--text)' }}>
                <MapPin size={CO_ICON.vua} strokeWidth={NET_ICON} aria-hidden="true" className="mt-0.5 shrink-0" />
                Văn phòng tại Hà Nội — xem vị trí trên bản đồ
              </a>
            )}
            {DON_VI.hotline && DON_VI.hotlineRaw && (
              <a href={`tel:${DON_VI.hotlineRaw}`}
                 className="mt-2 flex items-center gap-2 text-body transition-colors hover:text-[var(--primary-text)]"
                 style={{ color: 'var(--text)' }}>
                <Phone size={CO_ICON.vua} strokeWidth={NET_ICON} aria-hidden="true" className="shrink-0" />
                {DON_VI.hotline}
              </a>
            )}
            {!DON_VI.hotline && !DON_VI.email && (
              <p className="mt-3 text-body" style={{ color: 'var(--text-muted)' }}>
                Chưa công bố hotline và email hỗ trợ. Mọi yêu cầu xin gửi
                qua <Link href="/lien-he" className="link">Trung tâm trợ giúp</Link>.
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="badge badge-verified flex items-center gap-1">
                <ShieldCheck size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
                Đã kiểm tra pháp lý
              </span>
              <span className="badge badge-info flex items-center gap-1">
                <FileText size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
                Lưu vết giao dịch
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-4">
              {MANG_XA_HOI.map((m) => (
                <a key={m.ten} href={m.href} target="_blank" rel="noopener noreferrer"
                   className="flex items-center gap-2.5 transition-opacity hover:opacity-80">
                  <span className="grid shrink-0 place-items-center rounded-md p-1"
                        style={{ background: '#fff', border: '1px solid var(--border)' }}>
                    <img src={m.qr} alt={`Mã QR ${m.mo}`} width={64} height={64} loading="lazy" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-body font-bold" style={{ color: 'var(--text)' }}>{m.ten}</span>
                    <span className="block text-caption" style={{ color: 'var(--text-subtle)' }}>Quét mã để mở</span>
                  </span>
                </a>
              ))}
            </div>
          </div>

          {COLS.map((c) => (
            <nav key={c.title} aria-label={c.title} className="lg:col-span-2">
              <h3 className="mb-3 text-body font-bold uppercase tracking-wide" style={{ color: 'var(--text)' }}>
                {c.title}
              </h3>
              <ul className="space-y-2">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-body transition-colors hover:text-[var(--primary-text)]"
                          style={{ color: 'var(--text)' }}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="border-t" style={{ background: 'var(--bg-muted)', borderColor: 'var(--border)' }}>
        <div className="container-page flex flex-col gap-2 py-5 text-meta leading-relaxed lg:flex-row lg:justify-between"
             style={{ color: 'var(--text-muted)' }}>
          <div>
            {DON_VI.phapNhan && <p>Đơn vị vận hành: {DON_VI.phapNhan}</p>}
            {DON_VI.maSo
              ? <p className="so-cot">Mã số doanh nghiệp: {DON_VI.maSo}</p>
              : <p>Mã số doanh nghiệp: chưa công bố (bản demo)</p>}
            {DON_VI.daiDien
              ? <p>Người đại diện theo pháp luật: {DON_VI.daiDien}</p>
              : <p>Người đại diện theo pháp luật: chưa công bố (bản demo)</p>}
          </div>
          <div className="lg:text-right">
            <p>© 2026 An Cư — Sàn giao dịch bất động sản.</p>
            <p>Dữ liệu trong bản demo là dữ liệu mẫu, không phải tin đăng thật.</p>
          </div>
        </div>
      </div>
    </footer>
  )
}

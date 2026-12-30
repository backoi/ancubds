import Link from 'next/link'
import { getSessionUser, hasRole } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { Logo } from './Logo'
import { HeaderSearch } from './HeaderSearch'
import { UserMenu } from './UserMenu'
import { NotificationBell } from './NotificationBell'
import { MobileNav } from './MobileNav'
import { Heart } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'
import { AnTrongNoiBo } from './AnTrongNoiBo'
import { NavDropdown, type MucCon } from './NavDropdown'
import { PROPERTY_TYPES } from '@/lib/domain/taxonomy'
import { DANH_MUC_BAI } from '@/lib/domain/tin-tuc'

const MUC_BAN: MucCon[] = PROPERTY_TYPES
  .filter((t) => t.forSale && t.slugSale)
  .map((t) => ({ href: `/${t.slugSale}`, label: `Bán ${t.label.toLowerCase()}` }))

const MUC_THUE: MucCon[] = PROPERTY_TYPES
  .filter((t) => t.forRent && t.slugRent)
  .map((t) => ({ href: `/${t.slugRent}`, label: `Cho thuê ${t.label.toLowerCase()}` }))

const MUC_TIN: MucCon[] = DANH_MUC_BAI
  .map((d) => ({ href: `/tin-tuc?danh-muc=${d.code}`, label: d.ten }))

const NAV: { href: string; label: string; muc?: MucCon[] }[] = [
  { href: '/nha-dat-ban', label: 'Nhà đất bán', muc: MUC_BAN },
  { href: '/nha-dat-cho-thue', label: 'Nhà đất cho thuê', muc: MUC_THUE },
  { href: '/ban-do', label: 'Bản đồ' },
  { href: '/du-an', label: 'Dự án' },
  { href: '/tin-tuc', label: 'Tin tức', muc: MUC_TIN },
  { href: '/gia-nha-dat', label: 'Mặt bằng giá' },
  { href: '/moi-gioi', label: 'Danh bạ' },
]

export async function Header() {
  const user = await getSessionUser()
  const isInternal = hasRole(user, 'VERIFIER', 'VERIFIER_SENIOR', 'OPS_ADMIN', 'DPO', 'AUDITOR')

  const savedCount = user
    ? await db.savedItem.count({ where: { userId: user.id } })
    : 0

  const thongBao = user
    ? (await db.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: { id: true, kind: true, title: true, body: true, link: true, readAt: true, createdAt: true },
      })).map((n) => ({
        ...n,
        readAt: n.readAt?.toISOString() ?? null,
        createdAt: n.createdAt.toISOString(),
      }))
    : []

  const tongChuaDoc = user
    ? await db.notification.count({ where: { userId: user.id, readAt: null } })
    : 0

  return (
    <header
      className="nen-header sticky top-0 z-50 border-b backdrop-blur"
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="container-bleed flex h-[4.5rem] items-center gap-2">
        <Link href="/" aria-label="Trang chủ">
          <Logo />
        </Link>

        <AnTrongNoiBo>
          <nav className="ml-2 hidden items-center lg:flex" style={{ transform: 'translateY(4.5px)' }}>
            {NAV.map((n, i) => {
              const kieuChu = 'whitespace-nowrap rounded-md px-2 py-2 min-[1280px]:px-3 text-body font-semibold transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text)]'
              const theoBeRong = [
                i >= 5 ? 'hidden min-[1120px]:block' : '',
                i >= 6 ? 'min-[1120px]:hidden min-[1180px]:block' : '',
              ].filter(Boolean).join(' ')
              return (
                <div key={n.href} className={theoBeRong}>
                  {n.muc
                    ? <NavDropdown href={n.href} label={n.label} muc={n.muc}
                                   className={`${kieuChu} inline-flex items-center`}
                                   style={{ color: 'var(--text-muted)' }} />
                    : <Link href={n.href} className={`${kieuChu} block`} style={{ color: 'var(--text-muted)' }}>
                        {n.label}
                      </Link>}
                </div>
              )
            })}
          </nav>
        </AnTrongNoiBo>

        <div className="ml-auto flex items-center gap-2">
          <div className="hidden min-[1280px]:block">
            <HeaderSearch />
          </div>

          {isInternal && (
            <AnTrongNoiBo>
              <Link href="/quan-tri" className="btn btn-outline hidden md:inline-flex">
                Nội bộ sàn
              </Link>
            </AnTrongNoiBo>
          )}

          {user && (
          <Link
            href="/tai-khoan/da-luu"
            aria-label={`Tin đã lưu${savedCount ? ` (${savedCount})` : ''}`}
            title="Tin đã lưu"
            className="relative hidden h-10 w-10 place-items-center rounded-full transition-colors hover:bg-[var(--bg-muted)] sm:grid"
            style={{ color: 'var(--text-muted)' }}
          >
            <Heart size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />
            {savedCount > 0 && (
              <span
                className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full px-1 text-micro font-bold text-white"
                style={{ background: 'var(--accent)' }}
              >
                {savedCount > 99 ? '99+' : savedCount}
              </span>
            )}
          </Link>
          )}

          {user ? (
            <>
              <NotificationBell items={thongBao} tongChuaDoc={tongChuaDoc} />
              <UserMenu user={user} />
              <Link href="/dang-tin" className="btn btn-primary hidden px-6 sm:inline-flex">
                Đăng tin
              </Link>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/dang-nhap" className="btn btn-outline whitespace-nowrap">
                Đăng nhập
              </Link>
              <Link href="/dang-ky" className="btn btn-primary whitespace-nowrap px-5">
                Đăng ký
              </Link>
            </div>
          )}

          <MobileNav nav={NAV} user={user} isInternal={isInternal} />
        </div>
      </div>
    </header>
  )
}

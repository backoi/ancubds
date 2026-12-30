'use client'
import { useActionState } from 'react'
import { datMatKhauMoi, doiEmailQuen, guiLaiMaQuen, guiMaQuen, xacThucMaQuen } from './actions'
import { cauDaXinMa, EMPTY_QUEN, type QuenState } from './constants'

export function QuenForm({ banDau }: { banDau?: QuenState }) {
  const kd = banDau ?? EMPTY_QUEN
  if (kd.step === 'MAT_KHAU') return <BuocMatKhau banDau={kd} />
  if (kd.step === 'MA') return <BuocMa banDau={kd} />
  return <BuocEmail banDau={kd} />
}

function Loi({ children }: { children: React.ReactNode }) {
  return <p role="alert" className="mt-1.5 text-body font-medium" style={{ color: 'var(--danger)' }}>{children}</p>
}

function HopTin({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-sm)] border p-3 text-base"
         style={{ background: 'var(--info-soft)', borderColor: 'var(--info)', color: 'var(--info)' }}>
      {children}
    </div>
  )
}

function BuocEmail({ banDau }: { banDau: QuenState }) {
  const [state, action, pending] = useActionState<QuenState, FormData>(guiMaQuen, banDau)
  if (state.step === 'MA') return <BuocMa banDau={state} />

  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="qmk-email">Email của tài khoản</label>
        <input id="qmk-email" name="email" type="email" className="input" required autoFocus
               autoComplete="email" autoCapitalize="none" spellCheck={false}
               placeholder="ban@gmail.com" defaultValue={state.email ?? ''} />
        <p className="mt-1.5 text-body" style={{ color: 'var(--text-subtle)' }}>
          Sàn gửi mã 6 số tới hộp thư này để xác nhận đúng là bạn.
        </p>
        {state.error && <Loi>{state.error}</Loi>}
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
        {pending ? 'Đang gửi mã…' : 'Gửi mã đặt lại mật khẩu'}
      </button>
    </form>
  )
}

function BuocMa({ banDau }: { banDau: QuenState }) {
  const [state, action, pending] = useActionState<QuenState, FormData>(xacThucMaQuen, banDau)
  const [guiLai, guiLaiAction, guiLaiPending] = useActionState<QuenState, FormData>(guiLaiMaQuen, banDau)

  if (state.step === 'MAT_KHAU') return <BuocMatKhau banDau={state} />
  if (state.step === 'EMAIL') return <BuocEmail banDau={state} />

  return (
    <div className="space-y-3">
      <form action={action} className="space-y-4">
        <HopTin>{guiLai.thongBao ?? state.thongBao ?? cauDaXinMa(state.emailChe ?? 'địa chỉ này')}</HopTin>
        <div>
          <label className="label" htmlFor="qmk-ma">Mã xác thực (6 số)</label>
          <input id="qmk-ma" name="ma" inputMode="numeric" maxLength={6} autoComplete="one-time-code"
                 placeholder="000000" required autoFocus
                 className="input h-12 text-center font-mono text-head tracking-[0.35em]" />
          {state.error && <Loi>{state.error}</Loi>}
        </div>
        <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
          {pending ? 'Đang xác thực…' : 'Xác thực'}
        </button>
      </form>
      <div className="flex items-center justify-between gap-3">
        <form action={guiLaiAction}>
          <button type="submit" disabled={guiLaiPending} className="link text-body font-semibold">
            {guiLaiPending ? 'Đang gửi lại…' : 'Gửi lại mã'}
          </button>
        </form>
        <form action={doiEmailQuen}>
          <button type="submit" className="link text-body font-semibold">Dùng email khác</button>
        </form>
      </div>
      {guiLai.error && <Loi>{guiLai.error}</Loi>}
    </div>
  )
}

function BuocMatKhau({ banDau }: { banDau: QuenState }) {
  const [state, action, pending] = useActionState<QuenState, FormData>(datMatKhauMoi, banDau)
  if (state.step === 'EMAIL') {
    return (
      <div className="space-y-4">
        <Loi>{state.error}</Loi>
        <a href="/quen-mat-khau" className="btn btn-primary btn-lg w-full">Nhập lại email</a>
      </div>
    )
  }

  return (
    <form action={action} className="space-y-4">
      <HopTin>{state.thongBao ?? 'Xác thực xong.'} Mật khẩu mới áp dụng cho <strong>{state.emailChe}</strong>.</HopTin>
      <div>
        <label className="label" htmlFor="qmk-mk">Mật khẩu mới</label>
        <input id="qmk-mk" name="password" type="password" className="input" required autoFocus
               autoComplete="new-password" minLength={8} />
        <p className="mt-1.5 text-body" style={{ color: 'var(--text-subtle)' }}>
          Tối thiểu 8 ký tự. Câu dài dễ nhớ an toàn hơn chuỗi ngắn rối rắm.
        </p>
      </div>
      <div>
        <label className="label" htmlFor="qmk-mk2">Nhập lại mật khẩu mới</label>
        <input id="qmk-mk2" name="password2" type="password" className="input" required
               autoComplete="new-password" minLength={8} />
        {state.error && <Loi>{state.error}</Loi>}
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
        {pending ? 'Đang lưu…' : 'Đặt mật khẩu và đăng nhập'}
      </button>
    </form>
  )
}

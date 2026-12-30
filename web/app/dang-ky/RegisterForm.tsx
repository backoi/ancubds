'use client'
import { useActionState } from 'react'
import { guiMaDangKy, guiLaiMaDangKy, hoanTatDangKy, huyDangKy, xacThucMaDangKy } from './actions'
import { EMPTY_REGISTER, type RegisterState } from './constants'

export function RegisterForm({ next, banDau }: { next: string; banDau?: RegisterState }) {
  const khoiDau = banDau ?? EMPTY_REGISTER
  if (khoiDau.step === 'SDT') return <BuocSdt next={next} banDau={khoiDau} />
  if (khoiDau.step === 'MA') return <BuocMa next={next} banDau={khoiDau} />
  return <BuocThongTin next={next} banDau={khoiDau} />
}

function BuocThongTin({ next, banDau }: { next: string; banDau: RegisterState }) {
  const [state, action, pending] = useActionState<RegisterState, FormData>(guiMaDangKy, banDau)
  const e = state.errors

  if (state.step === 'MA') return <BuocMa next={next} banDau={state} />

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <TienTrinh buoc={1} />

      <Field label="Họ và tên" htmlFor="fullName" error={e?.fullName}>
        <input
          id="fullName" name="fullName" className="input" required autoFocus
          autoComplete="name" placeholder="Nguyễn Văn An"
          defaultValue={state.values.fullName}
        />
      </Field>

      <Field label="Tài khoản" htmlFor="username" error={e?.username}
             hint="4–32 ký tự, chỉ chữ thường, số, dấu chấm và gạch dưới. Đây là thứ bạn gõ để đăng nhập.">
        <input
          id="username" name="username" className="input" required
          autoComplete="username" autoCapitalize="none" spellCheck={false}
          placeholder="nguyenvanan"
          defaultValue={state.values.username}
        />
      </Field>

      <Field label="Mật khẩu" htmlFor="password" error={e?.password}
             hint={e && !e.password
               ? 'Nhập lại mật khẩu — vì lý do an toàn, ô này không được giữ lại.'
               : 'Tối thiểu 8 ký tự. Câu dài dễ nhớ an toàn hơn chuỗi ngắn rối rắm.'}>
        <input
          id="password" name="password" type="password" className="input" required
          autoComplete="new-password" minLength={8}
        />
      </Field>

      <Field label="Nhập lại mật khẩu" htmlFor="password2" error={e?.password2}>
        <input
          id="password2" name="password2" type="password" className="input" required
          autoComplete="new-password" minLength={8}
        />
      </Field>

      <Field label="Email" htmlFor="email" error={e?.email}
             hint="Sàn gửi một mã 6 số tới đây để xác thực. Email dùng để khôi phục tài khoản và nhận thông báo.">
        <input
          id="email" name="email" type="email" className="input" required
          autoComplete="email" autoCapitalize="none" spellCheck={false}
          placeholder="ban@gmail.com"
          defaultValue={state.values.email}
        />
      </Field>

      {e?.form && <LoiForm>{e.form}</LoiForm>}

      <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
        {pending ? 'Đang gửi mã…' : 'Gửi mã xác thực'}
      </button>
    </form>
  )
}

function BuocMa({ next, banDau }: { next: string; banDau: RegisterState }) {
  const [state, action, pending] = useActionState<RegisterState, FormData>(xacThucMaDangKy, banDau)
  const [guiLai, guiLaiAction, guiLaiPending] = useActionState<RegisterState, FormData>(
    guiLaiMaDangKy, banDau
  )

  if (state.step === 'SDT') return <BuocSdt next={next} banDau={state} />
  if (state.step === 'THONG_TIN') return <BuocThongTin next={next} banDau={state} />

  const e = state.errors

  return (
    <div className="space-y-3">
      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <TienTrinh buoc={2} />

        <HopTin>
          {guiLai.thongBao ?? state.thongBao ?? <>Đã gửi mã 6 số tới <strong>{state.emailChe}</strong>.</>}
        </HopTin>

        <Field label="Mã xác thực (6 số)" htmlFor="ma" error={e?.ma}>
          <input
            id="ma" name="ma" inputMode="numeric" maxLength={6} autoComplete="one-time-code"
            placeholder="000000"
            className="input h-12 text-center font-mono text-head tracking-[0.35em]"
            required autoFocus
          />
        </Field>

        <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
          {pending ? 'Đang xác thực…' : 'Xác thực email'}
        </button>
      </form>

      <div className="flex items-center justify-between gap-3">
        <form action={guiLaiAction}>
          <button type="submit" disabled={guiLaiPending} className="link text-body font-semibold">
            {guiLaiPending ? 'Đang gửi lại…' : 'Gửi lại mã'}
          </button>
        </form>
        <form action={huyDangKy}>
          <button type="submit" className="link text-body font-semibold">Sửa lại thông tin</button>
        </form>
      </div>
      {guiLai.errors?.ma && <LoiForm>{guiLai.errors.ma}</LoiForm>}
    </div>
  )
}

function BuocSdt({ next, banDau }: { next: string; banDau: RegisterState }) {
  const [state, action, pending] = useActionState<RegisterState, FormData>(hoanTatDangKy, banDau)

  if (state.step === 'THONG_TIN') return <BuocThongTin next={next} banDau={state} />

  const e = state.errors

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <TienTrinh buoc={3} />

      <HopTin>{state.thongBao ?? 'Đã xác thực email.'} Còn số điện thoại là xong.</HopTin>

      <Field label="Số điện thoại" htmlFor="phone" error={e?.phone}
             hint="Để người mua liên hệ với bạn. Sàn không gửi mã đăng nhập qua số điện thoại.">
        <input
          id="phone" name="phone" type="tel" inputMode="numeric" className="input" required autoFocus
          autoComplete="tel" placeholder="0912345678"
          defaultValue={state.phone ?? ''}
        />
      </Field>

      {e?.form && <LoiForm>{e.form}</LoiForm>}

      <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
        {pending ? 'Đang tạo tài khoản…' : 'Hoàn tất đăng ký'}
      </button>
    </form>
  )
}

function TienTrinh({ buoc }: { buoc: 1 | 2 | 3 }) {
  const ten = ['Thông tin', 'Xác thực email', 'Số điện thoại']
  return (
    <ol className="flex items-center gap-2 text-body" aria-label={`Bước ${buoc} trên 3`}>
      {ten.map((t, i) => {
        const n = (i + 1) as 1 | 2 | 3
        const xong = n < buoc
        const dang = n === buoc
        return (
          <li key={t} className="flex items-center gap-2">
            <span
              className="grid h-6 w-6 place-items-center rounded-full text-meta font-bold"
              style={{
                background: dang ? 'var(--primary)' : xong ? 'var(--verified-soft)' : 'var(--bg-muted)',
                color: dang ? '#fff' : xong ? 'var(--verified)' : 'var(--text-subtle)',
              }}
              aria-hidden="true"
            >
              {xong ? '✓' : n}
            </span>
            <span
              className="hidden sm:inline"
              style={{ color: dang ? 'var(--text)' : 'var(--text-subtle)', fontWeight: dang ? 600 : 400 }}
            >
              {t}
            </span>
            {n < 3 && <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>—</span>}
          </li>
        )
      })}
    </ol>
  )
}

function HopTin({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="rounded-[var(--radius-sm)] border p-3 text-base"
      style={{ background: 'var(--info-soft)', borderColor: 'var(--info)', color: 'var(--info)' }}
    >
      {children}
    </div>
  )
}

function LoiForm({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="text-body font-medium" style={{ color: 'var(--danger)' }}>{children}</p>
  )
}

function Field({
  label, htmlFor, hint, error, children,
}: {
  label: string; htmlFor: string; hint?: string; error?: string; children: React.ReactNode
}) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>{label}</label>
      {children}
      {error
        ? <p role="alert" className="mt-1.5 text-body font-medium" style={{ color: 'var(--danger)' }}>{error}</p>
        : hint
          ? <p className="mt-1.5 text-body" style={{ color: 'var(--text-subtle)' }}>{hint}</p>
          : null}
    </div>
  )
}

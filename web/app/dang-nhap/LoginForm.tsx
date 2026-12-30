'use client'
import Link from 'next/link'
import { useActionState } from 'react'
import { loginWithPassword } from './actions'
import type { PasswordState } from './constants'

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<PasswordState, FormData>(loginWithPassword, {})

  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <div>
          <label className="label" htmlFor="login-username">Tài khoản</label>
          <input
            id="login-username" name="username" className="input" required autoFocus
            autoComplete="username" autoCapitalize="none" spellCheck={false}
            defaultValue={state.username ?? ''}
          />
        </div>
        <div>
          <label className="label" htmlFor="login-password">Mật khẩu</label>
          <input
            id="login-password" name="password" type="password" className="input" required
            autoComplete="current-password"
          />
          {state.error && (
            <p role="alert" className="mt-1.5 text-body font-medium" style={{ color: 'var(--danger)' }}>
              {state.error}
            </p>
          )}
        </div>
        <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
          {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>

      <p className="text-base">
        <Link href="/quen-mat-khau" className="link">Quên mật khẩu?</Link>
      </p>

      <p className="text-base" style={{ color: 'var(--text-muted)' }}>
        Chưa có tài khoản?{' '}
        <Link href={`/dang-ky${next && next !== '/' ? `?tiep=${encodeURIComponent(next)}` : ''}`} className="link">
          Tạo tài khoản mới
        </Link>
      </p>
    </div>
  )
}

'use client'

import * as React from 'react'
import Link from 'next/link'
import { useSupabaseAuth } from '@/shared/hooks/useSupabaseAuth'

type AuthMode = 'sign-in' | 'sign-up'

// 登录/注册页：使用 Supabase email+password，并提示用户确认邮箱。
export function GoalPlannerLoginView() {
  const auth = useSupabaseAuth()
  const [authMode, setAuthMode] = React.useState<AuthMode>('sign-in')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')

  const handleAuthSubmit = React.useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      auth.clearError()

      const normalizedEmail = email.trim()
      if (!normalizedEmail || !password) {
        return
      }

      if (authMode === 'sign-in') {
        await auth.signIn(normalizedEmail, password)
        return
      }

      await auth.signUp(normalizedEmail, password)
    },
    [auth, authMode, email, password],
  )

  return (
    <main className="mx-auto flex min-h-[calc(100vh-120px)] w-full max-w-xl flex-col justify-center gap-5 px-4 py-8 sm:px-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-semibold">登录 / 注册</h1>
        <p className="text-sm opacity-80">注册后请检查邮箱并点击确认链接，系统会自动跳转到 Form 页面。</p>
      </section>

      {!auth.configured ? (
        <section className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-300">
          未检测到 Supabase 配置。请设置 NEXT_PUBLIC_SUPABASE_URL 与 NEXT_PUBLIC_SUPABASE_ANON_KEY。
        </section>
      ) : null}

      {auth.user ? (
        <section className="rounded-xl border border-black/10 p-4 dark:border-white/15">
          <p className="text-sm">当前已登录：{auth.user.email || auth.user.id}</p>
          <p className="mt-1 text-xs opacity-80">user_id: {auth.user.id}</p>
          <div className="mt-4 flex gap-2">
            <Link href="/form" className="inline-flex h-9 items-center rounded-lg bg-foreground px-3 text-sm text-background">
              去 Form
            </Link>
            <button
              type="button"
              onClick={auth.signOut}
              disabled={auth.submitting}
              className="inline-flex h-9 items-center rounded-lg border border-black/15 px-3 text-sm dark:border-white/20"
            >
              退出登录
            </button>
          </div>
        </section>
      ) : (
        <form onSubmit={handleAuthSubmit} className="space-y-3 rounded-xl border border-black/10 p-4 dark:border-white/15">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAuthMode('sign-in')}
              className={`rounded-md px-3 py-1 text-sm ${authMode === 'sign-in' ? 'bg-foreground text-background' : 'border border-black/15 dark:border-white/20'}`}
            >
              登录
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('sign-up')}
              className={`rounded-md px-3 py-1 text-sm ${authMode === 'sign-up' ? 'bg-foreground text-background' : 'border border-black/15 dark:border-white/20'}`}
            >
              注册
            </button>
          </div>

          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="email@example.com"
            className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-black/20 dark:border-white/20 dark:focus:ring-white/20"
          />
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-black/20 dark:border-white/20 dark:focus:ring-white/20"
          />

          {auth.error ? <p className="text-sm text-red-600 dark:text-red-400">{auth.error}</p> : null}

          <button
            type="submit"
            disabled={auth.submitting || auth.loading}
            className="inline-flex h-9 items-center rounded-lg bg-foreground px-3 text-sm text-background disabled:cursor-not-allowed disabled:opacity-60"
          >
            {auth.submitting ? '处理中...' : authMode === 'sign-in' ? '登录' : '注册'}
          </button>

          {authMode === 'sign-up' ? (
            <p className="text-xs opacity-80">请务必完成邮箱确认，否则无法走完整流程。</p>
          ) : null}
        </form>
      )}
    </main>
  )
}

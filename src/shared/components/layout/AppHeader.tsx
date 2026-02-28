'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSupabaseAuth } from '@/shared/hooks/useSupabaseAuth'

const navItems = [
  { href: '/', label: 'Home' },
  { href: '/form', label: 'Form' },
  { href: '/results', label: '生成结果' },
]

// 全局导航：提供路由入口、登录入口和邮箱确认提示。
export function AppHeader() {
  const pathname = usePathname()
  const auth = useSupabaseAuth()
  const [isMenuOpen, setIsMenuOpen] = React.useState(false)

  return (
    <header className="border-b border-black/10 bg-background/90 backdrop-blur dark:border-white/15">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <nav className="flex flex-wrap items-center gap-2 sm:gap-3">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3 py-1.5 text-sm ${isActive ? 'bg-foreground text-background' : 'border border-black/15 dark:border-white/20'}`}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex flex-wrap items-center justify-end gap-2 text-right">
          {!auth.configured ? <p className="text-xs opacity-80">请配置 Supabase 环境变量。</p> : null}

          {auth.user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsMenuOpen((prev) => !prev)}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-foreground px-3 text-sm text-background"
              >
                {auth.user.email || auth.user.id}
              </button>

              {isMenuOpen ? (
                <div className="absolute right-0 z-20 mt-2 w-48 rounded-lg border border-black/10 bg-background p-1 shadow-sm dark:border-white/15">
                  <Link
                    href="/user_profile"
                    onClick={() => setIsMenuOpen(false)}
                    className="block rounded-md px-3 py-2 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    User Profile
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      await auth.signOut()
                      setIsMenuOpen(false)
                    }}
                    className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    Signout
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-foreground px-3 text-sm text-background"
            >
              Login/Register
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}

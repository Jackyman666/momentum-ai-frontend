'use client'

import Link from 'next/link'
import { useSupabaseAuth } from '@/shared/hooks/useSupabaseAuth'

export default function UserProfilePage() {
  const auth = useSupabaseAuth()

  return (
    <main className="mx-auto flex min-h-[calc(100vh-72px)] w-full max-w-3xl flex-col gap-5 px-4 py-10 sm:px-6 lg:px-8">
      <section className="space-y-2">
        <h1 className="text-2xl font-semibold">User Profile</h1>
        <p className="text-sm opacity-80">这里展示当前登录用户的信息。</p>
      </section>

      {!auth.user ? (
        <section className="rounded-xl border border-black/10 p-4 text-sm dark:border-white/15">
          <p>当前未登录，请先前往登录页面。</p>
          <Link href="/login" className="mt-3 inline-flex rounded-lg border border-black/15 px-3 py-2 text-sm dark:border-white/20">
            去登录
          </Link>
        </section>
      ) : (
        <section className="rounded-xl border border-black/10 p-4 dark:border-white/15">
          <div className="space-y-2 text-sm">
            <p>
              <span className="font-medium">Email:</span> {auth.user.email || '-'}
            </p>
            <p>
              <span className="font-medium">User ID:</span> {auth.user.id}
            </p>
            <p>
              <span className="font-medium">Email Confirmed:</span> {auth.isEmailConfirmed ? 'Yes' : 'No'}
            </p>
          </div>
        </section>
      )}
    </main>
  )
}

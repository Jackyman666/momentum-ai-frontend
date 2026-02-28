import Link from 'next/link'

export default function Home() {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-72px)] w-full max-w-4xl flex-col justify-center gap-6 px-4 py-10 sm:px-6 lg:px-8">
      <section className="space-y-3">
        <h1 className="text-3xl font-semibold">Anti-Procrastination Planner</h1>
        <p className="text-sm opacity-85">从登录到填写目标，再到查看生成结果，流程已拆分为独立页面。</p>
      </section>

      <section className="flex flex-wrap gap-3">
        <Link href="/login" className="rounded-lg border border-black/15 px-4 py-2 text-sm dark:border-white/20">
          去登录/注册
        </Link>
        <Link href="/form" className="rounded-lg border border-black/15 px-4 py-2 text-sm dark:border-white/20">
          去 Form 页面
        </Link>
        <Link href="/results" className="rounded-lg border border-black/15 px-4 py-2 text-sm dark:border-white/20">
          去生成结果页
        </Link>
      </section>
    </main>
  )
}

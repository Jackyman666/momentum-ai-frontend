'use client'

import * as React from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useSupabaseAuth } from '@/shared/hooks/useSupabaseAuth'
import { getGeneratedResultsByUser } from '@/features/GoalPlanner/services/generatedResultsStore'
import type { GeneratedResultListItem } from '@/features/GoalPlanner/types/goalPlanner'

export default function ResultsPage() {
  const auth = useSupabaseAuth()
  const searchParams = useSearchParams()
  const selectedGoalId = searchParams.get('goalId')
  const [items, setItems] = React.useState<GeneratedResultListItem[]>([])

  React.useEffect(() => {
    if (!auth.user?.id) {
      setItems([])
      return
    }

    setItems(getGeneratedResultsByUser(auth.user.id))
  }, [auth.user?.id])

  if (auth.loading) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-72px)] w-full max-w-4xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <p className="text-sm opacity-80">正在读取登录状态...</p>
      </main>
    )
  }

  if (!auth.user?.id) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-72px)] w-full max-w-4xl flex-col items-center justify-center gap-4 px-4 py-10 text-center sm:px-6 lg:px-8">
        <h1 className="text-2xl font-semibold">请先登录查看结果</h1>
        <Link href="/login" className="inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-sm text-background">
          前往登录/注册
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-72px)] w-full max-w-5xl flex-col gap-4 px-4 py-10 sm:px-6 lg:px-8">
      <section className="space-y-2">
        <h1 className="text-2xl font-semibold">生成结果</h1>
        <p className="text-sm opacity-80">以下是当前账号已生成的计划列表。点击每项可查看任务细节并进入递交页。</p>
      </section>

      {!items.length ? (
        <section className="rounded-xl border border-black/10 p-4 text-sm opacity-85 dark:border-white/15">
          暂无结果。请先前往 Form 页面生成计划。
        </section>
      ) : (
        <section className="space-y-4">
          {items.map((item) => {
            const isSelected = selectedGoalId === item.goal_id
            const tasks = item.data.tasks_content || []

            return (
              <article
                key={item.goal_id}
                className={`rounded-xl border p-4 dark:border-white/15 ${isSelected ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-black/10'}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold">Goal ID: {item.goal_id}</h2>
                    <p className="mt-1 text-xs opacity-75">生成时间：{new Date(item.created_at).toLocaleString()}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/results/${encodeURIComponent(item.goal_id)}/edit`}
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-black/15 px-3 text-xs dark:border-white/20"
                    >
                      Edit
                    </Link>
                    <Link
                      href={`/results/${encodeURIComponent(item.goal_id)}/submit`}
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-black/15 px-3 text-xs dark:border-white/20"
                    >
                      去递交
                    </Link>
                  </div>
                </div>

                <div className="mt-3 space-y-3">
                  {tasks.slice().sort((a, b) => a.start_at.localeCompare(b.start_at)).map((task) => (
                    <div key={task.task_id} className="rounded-lg border border-black/10 p-3 text-sm dark:border-white/15">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="font-medium">{task.title}</h3>
                        <span className="text-xs opacity-80">{task.complete ? '已完成' : '未完成'}</span>
                      </div>
                      <p className="mt-1 text-xs opacity-80">
                        {task.start_at} → {task.end_at}
                      </p>
                      <p className="mt-2 text-sm">Action plan：{task.action_plan}</p>
                      <p className="mt-1 text-sm">Expected outcome：{task.expected_outcome}</p>
                    </div>
                  ))}
                </div>
              </article>
            )
          })}
        </section>
      )}
    </main>
  )
}

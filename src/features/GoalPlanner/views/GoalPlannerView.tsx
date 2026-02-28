'use client'

import * as React from 'react'
import Link from 'next/link'
import { useSupabaseAuth } from '@/shared/hooks/useSupabaseAuth'
import { loadIntakeDraft } from '../services/intakeDraftStore'
import { GoalForm } from '../components/GoalForm'
import { useGoalPlanner } from '../hooks/useGoalPlanner'

// 将内部 phase 映射成人类可读的状态文案。
function getPhaseText(phase: string) {
  switch (phase) {
    case 'uploading-attachment':
      return '正在上传附件到 S3...'
    case 'triggering-plan':
      return '已提交目标 JSON 到后端，准备生成计划...'
    case 'streaming':
      return '正在监听后端 SSE 生成状态...'
    case 'completed':
      return '任务计划生成完成'
    case 'failed':
      return '任务计划生成失败'
    default:
      return '等待输入'
  }
}

// 目标计划主视图：输入、状态、错误、结果展示都在这里聚合。
export function GoalPlannerView() {
  const { phase, submit, error, status, goalId, isBusy, reset } = useGoalPlanner()
  const auth = useSupabaseAuth()
  const [draft, setDraft] = React.useState<{
    goal: string
    durationDays: string
    currentSituation: string
  }>()

  const currentUserId = auth.user?.id

  const handleSubmit = React.useCallback(
    async (values: Parameters<typeof submit>[0]) => {
      if (!currentUserId) {
        return
      }

      await submit(values, currentUserId)
    },
    [submit, currentUserId],
  )

  React.useEffect(() => {
    setDraft(loadIntakeDraft())
  }, [])

  if (auth.loading) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-72px)] w-full max-w-3xl items-center justify-center px-4 py-10 sm:px-6">
        <p className="text-sm opacity-80">正在检查登录状态...</p>
      </main>
    )
  }

  if (!currentUserId) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-72px)] w-full max-w-3xl flex-col items-center justify-center gap-4 px-4 py-10 text-center sm:px-6">
        <h1 className="text-2xl font-semibold">请先登录</h1>
        <p className="text-sm opacity-80">你需要先登录账号后才能访问 Form 页面。</p>
        <Link href="/login" className="inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-sm text-background">
          前往登录/注册
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <section className="space-y-2">
        <h1 className="text-2xl font-semibold sm:text-3xl">Anti-Procrastination Goal Planner</h1>
        <p className="text-sm opacity-80">
          输入目标信息后，前端会上传 attachment 到 S3，goal JSON 直接交给后端，并通过 SSE 监听最终结果。
        </p>
        <Link href="/form/chat" className="inline-flex text-sm underline opacity-85">
          使用 Chat Mode（只描述 goal，AI 自动补全细节）
        </Link>
      </section>

      <GoalForm
        onSubmit={handleSubmit}
        disabled={isBusy || !currentUserId || !auth.isEmailConfirmed}
        initialValues={draft}
      />

      {!currentUserId || !auth.isEmailConfirmed ? (
        <p className="-mt-2 text-sm opacity-80">
          请先登录并确认邮箱，之后才能提交 goal 并生成计划。可前往
          <Link href="/login" className="mx-1 underline">
            登录/注册页面
          </Link>
          完成认证。
        </p>
      ) : null}

      {phase !== 'completed' ? (
        <section className="rounded-2xl border border-black/10 p-5 dark:border-white/15">
          <h2 className="text-base font-semibold">生成状态</h2>
          <div className="mt-3 space-y-1 text-sm">
            <p>阶段：{getPhaseText(phase)}</p>
            <p>goal_id：{goalId || '-'}</p>
            <p>后端状态：{status?.status || '-'}</p>
            <p>进度：{status?.progress != null ? `${status.progress}%` : '-'}</p>
            {status?.message ? <p>消息：{status.message}</p> : null}
          </div>
          {phase === 'failed' && !isBusy ? (
            <button
              type="button"
              onClick={reset}
              className="mt-4 inline-flex h-9 items-center justify-center rounded-lg border border-black/15 px-3 text-sm dark:border-white/20"
            >
              开始新的 goal
            </button>
          ) : null}
        </section>
      ) : null}

      {error ? (
        <section className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5">
          <h2 className="text-base font-semibold text-red-700 dark:text-red-300">错误信息</h2>
          <p className="mt-2 text-sm text-red-700/90 dark:text-red-300/90">{error.message || '未知错误'}</p>
        </section>
      ) : null}

      {phase === 'completed' && goalId ? (
        <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
          <h2 className="text-base font-semibold text-emerald-700 dark:text-emerald-300">计划已生成</h2>
          <p className="mt-2 text-sm text-emerald-700/90 dark:text-emerald-300/90">
            结果已迁移到生成结果页面，可在列表中查看并继续递交。
          </p>
          <Link
            href={`/results?goalId=${encodeURIComponent(goalId)}`}
            className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-foreground px-3 text-sm text-background"
          >
            查看该结果
          </Link>
        </section>
      ) : null}
    </main>
  )
}

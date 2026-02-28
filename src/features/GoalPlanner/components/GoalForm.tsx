'use client'

import * as React from 'react'
import type { GoalFormValues } from '../types/goalPlanner'

type GoalFormProps = {
  onSubmit: (values: GoalFormValues) => Promise<void> | void
  disabled?: boolean
  initialValues?: Partial<Omit<GoalFormValues, 'attachment'>>
}

// 负责采集用户目标输入（含可选单附件）并做基础前端校验。
export function GoalForm({ onSubmit, disabled = false, initialValues }: GoalFormProps) {
  const [durationDays, setDurationDays] = React.useState<string>(initialValues?.durationDays ?? '14')
  const [currentSituation, setCurrentSituation] = React.useState(initialValues?.currentSituation ?? '')
  const [goal, setGoal] = React.useState(initialValues?.goal ?? '')
  const [attachment, setAttachment] = React.useState<File | null>(null)
  const [localError, setLocalError] = React.useState<string>()

  React.useEffect(() => {
    if (!initialValues) {
      return
    }

    if (initialValues.durationDays != null) {
      setDurationDays(initialValues.durationDays)
    }
    if (initialValues.currentSituation != null) {
      setCurrentSituation(initialValues.currentSituation)
    }
    if (initialValues.goal != null) {
      setGoal(initialValues.goal)
    }
  }, [initialValues, initialValues?.durationDays, initialValues?.currentSituation, initialValues?.goal])

  // 仅保留一个附件，符合当前产品约束。
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) {
      setAttachment(null)
      return
    }

    setAttachment(files[0])
  }

  // 提交前做最小必要校验，避免无效请求进入流程。
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLocalError(undefined)

    const normalizedGoal = goal.trim()
    const normalizedSituation = currentSituation.trim()
    if (!normalizedGoal) {
      setLocalError('请填写你的 goal')
      return
    }
    if (!normalizedSituation) {
      setLocalError('请填写 current situation')
      return
    }

    await onSubmit({
      durationDays,
      currentSituation: normalizedSituation,
      goal: normalizedGoal,
      attachment,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-black/10 p-5 dark:border-white/15">
      <div className="space-y-2">
        <label htmlFor="durationDays" className="block text-sm font-medium">
          How long user want to take (1-30 天)
        </label>
        <input
          id="durationDays"
          type="number"
          min={1}
          max={30}
          value={durationDays}
          onChange={(e) => setDurationDays(e.target.value)}
          disabled={disabled}
          className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-black/20 dark:border-white/20 dark:focus:ring-white/20"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="currentSituation" className="block text-sm font-medium">
          Current situation
        </label>
        <textarea
          id="currentSituation"
          value={currentSituation}
          onChange={(e) => setCurrentSituation(e.target.value)}
          disabled={disabled}
          rows={4}
          placeholder="比如：是否有基础、最近是否很忙、每周可投入时间"
          className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-black/20 dark:border-white/20 dark:focus:ring-white/20"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="goal" className="block text-sm font-medium">
          Goal
        </label>
        <textarea
          id="goal"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          disabled={disabled}
          rows={4}
          placeholder="比如：30 天内完成 xx 技能入门并产出一个 demo"
          className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-black/20 dark:border-white/20 dark:focus:ring-white/20"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="attachment" className="block text-sm font-medium">
          Attachment (可选，仅 1 个)
        </label>
        <input
          id="attachment"
          type="file"
          onChange={handleFileChange}
          disabled={disabled}
          className="block w-full text-sm"
        />
        {attachment ? <p className="text-xs opacity-80">已选择：{attachment.name}</p> : null}
      </div>

      {localError ? <p className="text-sm text-red-600 dark:text-red-400">{localError}</p> : null}

      <button
        type="submit"
        disabled={disabled}
        className="inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-background disabled:cursor-not-allowed disabled:opacity-60"
      >
        {disabled ? '生成中...' : '生成可执行计划'}
      </button>
    </form>
  )
}

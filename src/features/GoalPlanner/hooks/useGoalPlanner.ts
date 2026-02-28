'use client'

import * as React from 'react'
import { normalizeError, type NormalizedError } from '@/shared/utils/errors/normalizeError'
import { upsertGeneratedResult } from '../services/generatedResultsStore'
import { goalPlannerApi } from '../services/goalPlannerApi'
import type {
  EnrichedGoalBlob,
  GoalBlobPayload,
  GoalFormValues,
  PlanStatusResponse,
  PlannerPhase,
} from '../types/goalPlanner'

// 轮询间隔等待函数。
function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// 生成前端侧的业务 id（goal_id / attachment_id）。
function createId(prefix: 'goal' | 'attachment') {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID()}`
  }

  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`
}

// 将表单值映射为上传到 blob 的 json 数据。
function buildGoalPayload(args: {
  userId: string
  goalId: string
  attachmentId?: string
  values: GoalFormValues
}): GoalBlobPayload {
  return {
    user_id: args.userId,
    goal_id: args.goalId,
    goal_content: {
      duration: args.values.durationDays,
      current_situation: args.values.currentSituation.trim(),
      goal: args.values.goal.trim(),
      attachment_id: args.attachmentId,
    },
  }
}

export function useGoalPlanner() {
  const [phase, setPhase] = React.useState<PlannerPhase>('idle')
  const [error, setError] = React.useState<NormalizedError>()
  const [status, setStatus] = React.useState<PlanStatusResponse>()
  const [goalId, setGoalId] = React.useState<string>()
  const [result, setResult] = React.useState<EnrichedGoalBlob>()
  const isMountedRef = React.useRef(true)

  React.useEffect(() => {
    isMountedRef.current = true

    return () => {
      isMountedRef.current = false
    }
  }, [])

  const reset = React.useCallback(() => {
    if (!isMountedRef.current) {
      return
    }

    setPhase('idle')
    setError(undefined)
    setStatus(undefined)
    setResult(undefined)
  }, [])

  // 处理完整流程：
  // 1) 生成 id
  // 2) 前端直传 attachment / goal json 到 blob
  // 3) 调后端开始生成计划
  // 4) 轮询状态直到完成
  // 5) 前端从 blob 拉取最新 json 结果
  const submit = React.useCallback(async (values: GoalFormValues, userId: string) => {
    try {
      setError(undefined)
      setResult(undefined)
      setStatus(undefined)

      const trimmedGoal = values.goal.trim()
      const trimmedSituation = values.currentSituation.trim()
      if (!trimmedGoal) {
        throw new Error('Goal 不能为空')
      }
      if (!trimmedSituation) {
        throw new Error('Current situation 不能为空')
      }
      if (values.durationDays < 1 || values.durationDays > 30) {
        throw new Error('Duration 必须在 1 到 30 天之间')
      }

      const newGoalId = createId('goal')
      setGoalId(newGoalId)

      let attachmentId: string | undefined
      if (values.attachment) {
        setPhase('uploading-attachment')
        attachmentId = createId('attachment')
        await goalPlannerApi.uploadAttachment(attachmentId, values.attachment)
      }

      const payload = buildGoalPayload({
        userId,
        goalId: newGoalId,
        attachmentId,
        values,
      })

      setPhase('uploading-goal-json')
      await goalPlannerApi.uploadGoalBlob(payload)

      setPhase('triggering-plan')
      await goalPlannerApi.triggerPlanGeneration(payload)

      setPhase('polling')
      const maxPollCount = 120
      for (let i = 0; i < maxPollCount; i++) {
        const pollStatus = await goalPlannerApi.getPlanStatus(newGoalId)
        if (pollStatus) {
          setStatus(pollStatus)
        }

        if (pollStatus?.status === 'completed') {
          const enrichedGoalBlob = await goalPlannerApi.getEnrichedGoalBlob(userId, newGoalId)
          if (!enrichedGoalBlob) {
            throw new Error('任务结果为空，请稍后重试')
          }

          if (isMountedRef.current) {
            setResult(enrichedGoalBlob)
            setPhase('completed')
          }

          upsertGeneratedResult({
            goalId: newGoalId,
            userId,
            data: enrichedGoalBlob,
          })

          return
        }

        if (pollStatus?.status === 'failed') {
          throw new Error(pollStatus.message || '后端生成计划失败')
        }

        await sleep(2_000)
      }

      throw new Error('轮询超时，请稍后再试')
    } catch (err) {
      if (isMountedRef.current) {
        setError(normalizeError(err))
        setPhase('failed')
      }
    }
  }, [])

  return {
    phase,
    error,
    status,
    goalId,
    result,
    submit,
    reset,
    isBusy: phase !== 'idle' && phase !== 'completed' && phase !== 'failed',
  }
}

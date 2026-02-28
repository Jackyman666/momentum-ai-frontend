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

// 生成前端侧的业务 id（goal_id / attachment_id）。
function createId(prefix: 'goal' | 'attachment') {
  return `${crypto.randomUUID()}`

}

// 将表单值映射为后端需要的 goal json 数据。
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
      task: args.values.goal.trim(),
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
  // 2) 前端直传 attachment 到 S3
  // 3) goal json 直接交给后端并长等待最终结果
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

      setPhase('triggering-plan')
      if (isMountedRef.current) {
        setStatus({
          goal_id: newGoalId,
          status: 'processing',
          message: '后端正在生成计划，请稍候...',
        })
      }

      const enrichedGoalBlob = await goalPlannerApi.generatePlan(payload)
      if (!enrichedGoalBlob) {
        throw new Error('任务结果为空，请稍后重试')
      }

      if (isMountedRef.current) {
        setStatus({
          goal_id: newGoalId,
          status: 'completed',
          progress: 100,
          message: '计划生成完成',
        })
        setResult(enrichedGoalBlob)
        setPhase('completed')
      }

      upsertGeneratedResult({
        goalId: newGoalId,
        userId,
        data: enrichedGoalBlob,
      })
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

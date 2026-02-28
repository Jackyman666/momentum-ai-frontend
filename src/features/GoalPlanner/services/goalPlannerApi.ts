import { apiFetch, isMockApiEnabled } from '@/shared/utils/api(sample)/client'
import { ApiError } from '@/shared/utils/api(sample)/types'
import type {
  EnrichedGoalBlob,
  GoalBlobPayload,
  PlanTask,
  PlanStatusResponse,
} from '../types/goalPlanner'

const BASE_PATH = '/api/proxy/goals'
const BLOB_BASE_URL = process.env.NEXT_PUBLIC_BLOB_BASE_URL || process.env.BLOB_BASE_URL || ''

type MockGoalState = {
  pollCount: number
  blobPayload: GoalBlobPayload
  enrichedGoalBlob: EnrichedGoalBlob
}

const mockGoalStore = new Map<string, MockGoalState>()

function normalizeBaseUrl(baseUrl: string) {
  return baseUrl.replace(/\/$/, '')
}

function sanitizeFileName(fileName: string) {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
}

function buildBlobUrl(relativePath: string) {
  const normalizedBaseUrl = normalizeBaseUrl(BLOB_BASE_URL)
  if (!normalizedBaseUrl) {
    throw new Error('缺少 BLOB_BASE_URL 或 NEXT_PUBLIC_BLOB_BASE_URL 环境变量')
  }

  return `${normalizedBaseUrl}/${relativePath.replace(/^\//, '')}`
}

function getGoalBlobPath(userId: string, goalId: string) {
  return `${userId}_${goalId}.json`
}

function getAttachmentBlobPath(attachmentId: string, fileName: string) {
  return `${attachmentId}.${fileName.split('.').slice(-1)[0]}`
}

function buildMockTasks(payload: GoalBlobPayload): PlanTask[] {
  const startDate = new Date()
  const totalDays = Math.max(1, Math.min(payload.goal_content.duration, 30))
  const phaseDays = Math.max(1, Math.floor(totalDays / 3))
  const dayMs = 24 * 60 * 60 * 1000

  const makeDate = (offsetDays: number) => new Date(startDate.getTime() + offsetDays * dayMs).toISOString()

  return [
    {
      task_id: `task_${payload.goal_id}_1`,
      start_at: makeDate(0),
      end_at: makeDate(phaseDays),
      title: '澄清目标与可投入时间',
      action_plan: `拆解目标「${payload.goal_content.goal}」，明确每天可投入时长，列出最小可执行动作。`,
      expected_outcome: '形成一份清晰的执行边界和每日最低行动标准。',
      complete: false,
    },
    {
      task_id: `task_${payload.goal_id}_2`,
      start_at: makeDate(phaseDays),
      end_at: makeDate(phaseDays * 2),
      title: '执行核心训练与复盘',
      action_plan: '按天执行关键任务，记录阻碍点，并在每 3 天进行一次小复盘。',
      expected_outcome: '建立连续行动节奏，显著降低拖延启动成本。',
      complete: false,
    },
    {
      task_id: `task_${payload.goal_id}_3`,
      start_at: makeDate(phaseDays * 2),
      end_at: makeDate(totalDays),
      title: '产出结果并固化习惯',
      action_plan: '完成最终产出，提炼可复用模板，并制定下一阶段计划。',
      expected_outcome: '拿到可展示成果，并沉淀一套可复用的抗拖延流程。',
      complete: false,
    },
  ]
}

function parseApiErrorPayload(payload: unknown) {
  if (payload && typeof payload === 'object') {
    return payload
  }

  return undefined
}

async function uploadToSignedUrl(uploadUrl: string, body: BodyInit, contentType?: string) {
  const headers = new Headers()
  if (contentType) {
    headers.set('content-type', contentType)
  }

  const res = await fetch(uploadUrl, {
    method: 'PUT',
    headers,
    body,
  })

  if (!res.ok) {
    let payload: unknown
    try {
      payload = await res.json()
    } catch {
      payload = await res.text()
    }

    throw new ApiError(`Upload failed: ${res.status}`, {
      status: res.status,
      payload: parseApiErrorPayload(payload) ?? payload,
    })
  }
}

async function getBlobJson<T>(blobUrl: string): Promise<T> {
  const response = await fetch(blobUrl, { method: 'GET' })

  if (!response.ok) {
    const text = await response.text()
    throw new ApiError(`Blob download failed: ${response.status}`, {
      status: response.status,
      payload: text,
    })
  }

  return (await response.json()) as T
}

export const goalPlannerApi = {
  // 直接由前端上传附件到 blob（不经过后端）。
  async uploadAttachment(attachmentId: string, file: File) {
    if (isMockApiEnabled()) {
      return
    }

    const attachmentBlobPath = getAttachmentBlobPath(attachmentId, sanitizeFileName(file.name))
    const attachmentBlobUrl = buildBlobUrl(attachmentBlobPath)
    await uploadToSignedUrl(attachmentBlobUrl, file, file.type || 'application/octet-stream')
  },

  // 直接由前端上传 goal json 到 blob（不经过后端）。
  async uploadGoalBlob(payload: GoalBlobPayload) {
    if (isMockApiEnabled()) {
      const tasks = buildMockTasks(payload)
      mockGoalStore.set(payload.goal_id, {
        pollCount: 0,
        blobPayload: payload,
        enrichedGoalBlob: {
          ...payload,
          tasks_content: tasks,
        },
      })
      return
    }

    const goalBlobPath = getGoalBlobPath(payload.user_id, payload.goal_id)
    const goalBlobUrl = buildBlobUrl(goalBlobPath)
    await uploadToSignedUrl(goalBlobUrl, JSON.stringify(payload), 'application/json')
  },

  // 让后端开始生成计划（后端读取你已上传到 blob 的 json）。
  triggerPlanGeneration(payload: GoalBlobPayload) {
    if (isMockApiEnabled()) {
      return Promise.resolve({ job_id: `mock_job_${payload.goal_id}` })
    }

    return apiFetch<{ job_id?: string }>(`${BASE_PATH}/plan`, {
      method: 'POST',
      body: payload,
    })
  },

  // 状态轮询：mock 模式下按轮询次数推进状态。
  getPlanStatus(goalId: string) {
    if (isMockApiEnabled()) {
      const existing = mockGoalStore.get(goalId)
      if (!existing) {
        return Promise.resolve<PlanStatusResponse>({
          goal_id: goalId,
          status: 'failed',
          progress: 0,
          message: 'mock 数据不存在，请先提交一次 goal',
        })
      }

      existing.pollCount += 1

      if (existing.pollCount <= 1) {
        return Promise.resolve<PlanStatusResponse>({
          goal_id: goalId,
          status: 'queued',
          progress: 15,
          message: 'mock: 排队中',
        })
      }

      if (existing.pollCount <= 2) {
        return Promise.resolve<PlanStatusResponse>({
          goal_id: goalId,
          status: 'processing',
          progress: 60,
          message: 'mock: 生成中',
        })
      }

      return Promise.resolve<PlanStatusResponse>({
        goal_id: goalId,
        status: 'completed',
        progress: 100,
        message: 'mock: 已完成',
      })
    }

    return apiFetch<PlanStatusResponse>(`${BASE_PATH}/plan/status`, {
      method: 'GET',
      query: { goal_id: goalId },
      timeoutMs: 15_000,
    })
  },

  // 直接从 blob 下载最新 goal json（应包含后端补全的 tasks_content）。
  async getEnrichedGoalBlob(userId: string, goalId: string) {
    if (isMockApiEnabled()) {
      const existing = mockGoalStore.get(goalId)
      if (!existing) {
        throw new Error('mock 结果不存在，请先提交 goal')
      }

      return existing.enrichedGoalBlob
    }

    const goalBlobPath = getGoalBlobPath(userId, goalId)
    const goalBlobUrl = buildBlobUrl(goalBlobPath)
    return getBlobJson<EnrichedGoalBlob>(goalBlobUrl)
  },
}

import { apiFetch, isMockApiEnabled } from '@/shared/utils/api(sample)/client'
import { ApiError } from '@/shared/utils/api(sample)/types'
import type {
  EnrichedGoalBlob,
  GoalBlobPayload,
  PlanTask,
} from '../types/goalPlanner'

const BASE_PATH = '/api/proxy/'
const ATTACHMENT_UPLOAD_ROUTE = process.env.NEXT_PUBLIC_ATTACHMENT_UPLOAD_ROUTE || '/api/attachments/upload'

type MockGoalState = {
  enrichedGoalBlob: EnrichedGoalBlob
}

type TriggerPlanResponse = {
  goal_content?: unknown
  tasks_content?: unknown
  result?: unknown
  data?: unknown
}

const mockGoalStore = new Map<string, MockGoalState>()

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function buildMockTasks(payload: GoalBlobPayload) {
  // const startDate = new Date()
  // const totalDays = Math.max(1, Math.min(payload.goal_content.duration, 30))
  // const phaseDays = Math.max(1, Math.floor(totalDays / 3))
  // const dayMs = 24 * 60 * 60 * 1000

  // const makeDate = (offsetDays: number) => new Date(startDate.getTime() + offsetDays * dayMs).toISOString()

  // return [
  //   {
  //     task_id: `task_${payload.goal_id}_1`,
  //     start_at: makeDate(0),
  //     end_at: makeDate(phaseDays),
  //     title: '澄清目标与可投入时间',
  //     action_plan: `拆解目标「${payload.goal_content.task}」，明确每天可投入时长，列出最小可执行动作。`,
  //     expected_outcome: '形成一份清晰的执行边界和每日最低行动标准。',
  //     complete: false,
  //   },
  //   {
  //     task_id: `task_${payload.goal_id}_2`,
  //     start_at: makeDate(phaseDays),
  //     end_at: makeDate(phaseDays * 2),
  //     title: '执行核心训练与复盘',
  //     action_plan: '按天执行关键任务，记录阻碍点，并在每 3 天进行一次小复盘。',
  //     expected_outcome: '建立连续行动节奏，显著降低拖延启动成本。',
  //     complete: false,
  //   },
  //   {
  //     task_id: `task_${payload.goal_id}_3`,
  //     start_at: makeDate(phaseDays * 2),
  //     end_at: makeDate(totalDays),
  //     title: '产出结果并固化习惯',
  //     action_plan: '完成最终产出，提炼可复用模板，并制定下一阶段计划。',
  //     expected_outcome: '拿到可展示成果，并沉淀一套可复用的抗拖延流程。',
  //     complete: false,
  //   },
  // ]
}

function parseApiErrorPayload(payload: unknown) {
  if (payload && typeof payload === 'object') {
    return payload
  }

  return undefined
}

function toEnrichedGoalBlob(value: unknown): EnrichedGoalBlob | undefined {
  if (!value || typeof value !== 'object') {
    return undefined
  }

  const candidate = value as Record<string, unknown>
  if ('goal_content' in candidate && 'tasks_content' in candidate) {
    return candidate as EnrichedGoalBlob
  }

  if ('result' in candidate) {
    return toEnrichedGoalBlob(candidate.result)
  }

  if ('data' in candidate) {
    return toEnrichedGoalBlob(candidate.data)
  }

  return undefined
}

async function uploadAttachmentViaNextRoute(attachmentId: string, file: File) {
  const formData = new FormData()
  formData.set('attachment_id', attachmentId)
  formData.set('file', file)

  const response = await fetch(ATTACHMENT_UPLOAD_ROUTE, {
    method: 'POST',
    body: formData,
    credentials: 'include',
  })

  if (!response.ok) {
    let payload: unknown
    try {
      payload = await response.json()
    } catch {
      payload = await response.text()
    }

    throw new ApiError(`Attachment upload failed: ${response.status}`, {
      status: response.status,
      payload: parseApiErrorPayload(payload) ?? payload,
    })
  }
}

export const goalPlannerApi = {
  // 前端先把文件发到 Next.js route，由 route 使用 AWS SDK 上传到 S3。
  async uploadAttachment(attachmentId: string, file: File) {
    await uploadAttachmentViaNextRoute(attachmentId, file)
  },

  // 让后端直接接收 goal json，并在该请求内长时间等待，最终直接返回完整结果 JSON。
  async generatePlan(payload: GoalBlobPayload) {
    // if (isMockApiEnabled()) {
    //   const tasks = buildMockTasks(payload)
    //   const enrichedGoalBlob: EnrichedGoalBlob = {
    //     ...payload,
    //     tasks_content: tasks,
    //   }
    //   mockGoalStore.set(payload.goal_id, { enrichedGoalBlob })
    //   await sleep(1200)
    //   return enrichedGoalBlob
    // }

    console.log('Triggering plan generation with payload:', payload)

    const response = await apiFetch<TriggerPlanResponse>(`${BASE_PATH}/plans/generate`, {
      method: 'POST',
      body: payload,
      timeoutMs: 180_000,
    })

    const result = toEnrichedGoalBlob(response)
    if (!result) {
      throw new Error('后端响应中未找到有效的计划结果 JSON')
    }

    return result
  },
}

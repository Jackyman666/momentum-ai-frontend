// 前端流程状态机：用于 UI 展示当前阶段。
export type PlannerPhase =
  | 'idle'
  | 'uploading-attachment'
  | 'uploading-goal-json'
  | 'triggering-plan'
  | 'polling'
  | 'completed'
  | 'failed'

// 表单输入模型。
export type GoalFormValues = {
  durationDays: number
  currentSituation: string
  goal: string
  attachment: File | null
}

// 上传到 blob 的目标内容。
export type GoalContent = {
  duration: number
  current_situation: string
  goal: string
  attachment_id?: string
}

// 存储在 blob 中的 goal json 主结构。
export type GoalBlobPayload = {
  user_id: string
  goal_id: string
  goal_content: GoalContent
}

// 任务子项结构（由后端生成）。
export type PlanTask = {
  task_id: string
  start_at: string
  end_at: string
  title: string
  action_plan: string
  expected_outcome: string
  complete: boolean
}

// 后端补全后的完整 goal json。
export type EnrichedGoalBlob = GoalBlobPayload & {
  tasks_content: PlanTask[]
}

// 前端结果列表项（用于 results 页面展示与本地持久化）。
export type GeneratedResultListItem = {
  goal_id: string
  user_id: string
  created_at: string
  data: EnrichedGoalBlob
}

export type PlanStatus = 'queued' | 'processing' | 'completed' | 'failed'

// 后端轮询接口响应。
export type PlanStatusResponse = {
  goal_id: string
  status: PlanStatus
  progress?: number
  message?: string
}

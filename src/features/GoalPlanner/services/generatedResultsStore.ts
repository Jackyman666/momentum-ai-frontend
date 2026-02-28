import type { EnrichedGoalBlob, GeneratedResultListItem } from '../types/goalPlanner'

const STORAGE_KEY = 'goal_planner_generated_results'

function isBrowser() {
  return typeof window !== 'undefined'
}

function readAll(): GeneratedResultListItem[] {
  if (!isBrowser()) {
    return []
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return []
    }

    const parsed = JSON.parse(raw) as GeneratedResultListItem[]
    if (!Array.isArray(parsed)) {
      return []
    }

    return parsed
  } catch {
    return []
  }
}

function writeAll(items: GeneratedResultListItem[]) {
  if (!isBrowser()) {
    return
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

// 写入一条生成结果（临时数据模式）：每个用户仅保留最新一条。
export function upsertGeneratedResult(payload: {
  goalId: string
  userId: string
  data: EnrichedGoalBlob
}) {
  const current = readAll()
  const nextItem: GeneratedResultListItem = {
    goal_id: payload.goalId,
    user_id: payload.userId,
    created_at: new Date().toISOString(),
    data: payload.data,
  }

  const next = [
    nextItem,
    ...current.filter((item) => item.user_id !== payload.userId),
  ]

  writeAll(next)
}

// 读取当前用户的结果列表（按时间倒序）。
export function getGeneratedResultsByUser(userId: string) {
  return readAll()
    .filter((item) => item.user_id === userId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export function getGeneratedResultByGoal(userId: string, goalId: string) {
  return getGeneratedResultsByUser(userId).find((item) => item.goal_id === goalId)
}

// 更新已存在的结果项（编辑模式使用）。
export function updateGeneratedResult(payload: {
  userId: string
  originalGoalId: string
  data: EnrichedGoalBlob
}) {
  const current = readAll()
  const target = current.find((item) => item.user_id === payload.userId && item.goal_id === payload.originalGoalId)

  if (!target) {
    return
  }

  const nextItem: GeneratedResultListItem = {
    ...target,
    goal_id: payload.data.goal_id,
    data: payload.data,
  }

  const next = [
    nextItem,
    ...current.filter(
      (item) => !(item.user_id === payload.userId && item.goal_id === payload.originalGoalId),
    ),
  ]

  writeAll(next)
}

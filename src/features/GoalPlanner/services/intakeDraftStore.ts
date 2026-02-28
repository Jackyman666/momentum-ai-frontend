type IntakeDraft = {
  goal: string
  durationDays: string
  currentSituation: string
}

const STORAGE_KEY = 'goal_planner_intake_draft'

function inBrowser() {
  return typeof window !== 'undefined'
}

export function saveIntakeDraft(draft: IntakeDraft) {
  if (!inBrowser()) {
    return
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
}

export function loadIntakeDraft(): IntakeDraft | undefined {
  if (!inBrowser()) {
    return undefined
  }

  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return undefined
  }

  try {
    const parsed = JSON.parse(raw) as IntakeDraft
    if (!parsed.goal || !parsed.currentSituation || !parsed.durationDays) {
      return undefined
    }

    return parsed
  } catch {
    return undefined
  }
}

export function clearIntakeDraft() {
  if (!inBrowser()) {
    return
  }

  window.localStorage.removeItem(STORAGE_KEY)
}

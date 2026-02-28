import { ApiError } from './types'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

type RequestOptions = {
  method?: HttpMethod
  query?: Record<string, string | number | boolean | undefined | null>
  body?: unknown
  headers?: Record<string, string>
  signal?: AbortSignal
  timeoutMs?: number
  mockData?: unknown | (() => unknown | Promise<unknown>)
}

function parseBooleanLike(value: string | undefined): boolean {
  if (!value) {
    return false
  }

  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase())
}

// 统一读取 mock 开关：优先前端可见变量，其次普通环境变量。
export function isMockApiEnabled(): boolean {
  return parseBooleanLike(process.env.NEXT_PUBLIC_MOCK_API) || parseBooleanLike(process.env.MOCK_API)
}

function buildQuery(query?: RequestOptions['query']): string {
  if (!query) {
    return '';
  }

  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null) {
      continue
    }

    sp.set(k, String(v))
  }

  const s = sp.toString() // sample: 'a=1&b=2'

  return s ? `?${s}` : '' // convient for appending to path
}

async function safeReadJson(res: Response) {
  const ct = res.headers.get('content-type') || ''

  if (!ct.includes('application/json')) {
    return undefined
  }

  try {
    return await res.json()
  } catch {
    return undefined
  }
}

async function resolveMockData<T>(mockData: RequestOptions['mockData']): Promise<T | undefined> {
  if (mockData === undefined) {
    return undefined
  }

  if (typeof mockData === 'function') {
    return (await mockData()) as T
  }

  return mockData as T
}

export async function apiFetch<T>(path: string, opts: RequestOptions = {}): Promise<T | undefined> {
  // 当开启 MOCK_API 时，优先返回 mockData，完全跳过网络请求。
  if (isMockApiEnabled()) {
    return resolveMockData<T>(opts.mockData)
  }

  const queryString = buildQuery(opts.query)  // may be empty
  const url = `${path}${queryString}`

  const method = opts.method ?? 'GET'
  const body = opts.body ? JSON.stringify(opts.body) : undefined
  const headers = {
    ...(body ? { 'content-type': 'application/json' } : {}),
    ...(opts.headers ?? {}),
  }
  
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), opts.timeoutMs ?? 30_000)
  const signal = opts.signal ?? controller.signal

  const credentials = 'include' // 同域 BFF 场景下让 cookie 生效（若你们用 cookie 会话）

  console.log(`[API] ${method} ${url} - body: ${body ?? '[no body]'} - headers: ${JSON.stringify(headers)} - timeout: ${opts.timeoutMs ?? 30000}ms`)
  try {
    const res = await fetch(url, {
      method,
      body,
      headers,
      signal,
      credentials,
    })

    if (!res.ok) {
      const payload = await safeReadJson(res)
      const err = new ApiError(`HTTP ${res.status}`, { status: res.status, payload: payload }) // , requestId })
      if (process.env.NODE_ENV !== 'production') {
        console.groupCollapsed(`[API] ${method} ${url} -> ${res.status}`)
        console.error(err)
        console.log('payload:', payload)
        // console.log('requestId:', requestId)
        console.groupEnd()
      }

      throw err
    }

    // 约定：非流式接口返回 JSON
    const data = (await safeReadJson(res)) as T | undefined

    return data
  } finally {
    clearTimeout(timeout)
  }
}

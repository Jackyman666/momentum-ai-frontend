// lib/errors/normalizeError.ts
export type NormalizedError = {
  name?: string
  message?: string
  stack?: string
  digest?: string
  status?: number
  code?: string
  requestId?: string
  raw?: unknown
}

export function normalizeError(err: unknown): NormalizedError {
  // 常见：Error 实例
  if (err instanceof Error) {
    const anyErr = err as any
    return {
      name: err.name,
      message: err.message,
      stack: err.stack,
      digest: anyErr?.digest,
      status: anyErr?.status,
      code: anyErr?.code,
      requestId: anyErr?.requestId,
      raw: anyErr?.payload ?? undefined,
    }
  }

  // 常见：你自己 throw 的对象
  if (err && typeof err === 'object') {
    const e = err as any
    return {
      name: e.name,
      message: e.message ?? JSON.stringify(err),
      stack: e.stack,
      digest: e.digest,
      status: e.status,
      code: e.code,
      requestId: e.requestId,
      raw: e.payload ?? err,
    }
  }

  // 字符串 / 其它原始类型
  return { message: String(err), raw: err }
}

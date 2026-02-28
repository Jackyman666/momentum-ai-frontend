export class ApiError extends Error {
  status: number
  payload?: unknown
  requestId?: string

  constructor(message: string, args: { status: number; payload?: unknown; requestId?: string }) {
    super(message)
    this.name = 'ApiError'
    this.status = args.status
    this.payload = args.payload
    this.requestId = args.requestId
  }
}

export type ApiResult<T> = { data: T }

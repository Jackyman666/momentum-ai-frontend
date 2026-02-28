import { apiFetch } from '../client'


const BASE_PATH = '/api/proxy/chat'

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }

export interface ChatCreateResponse {
  id: string
}

// TODO：临时示例，按需调整接口设计
export interface ChatStreamResponse {
  id: string
  choices: {
    delta: { content?: string }
    done: boolean
  }[]
}

// TODO：临时示例，按需调整接口设计
export const chatApi = {
  create: (
    payload: {
      messages: ChatMessage[];
      model?: string;
    },
  ) => {
    return apiFetch<ChatCreateResponse>(
      BASE_PATH,
      { method: 'POST', body: payload },
    )
  },

  // 如果你们后端提供 SSE：前端可单独写一个 stream 读取器（不走 apiFetch 的 JSON 逻辑）
  stream: (
    payload: {
      messages: ChatMessage[]
    },
    signal?: AbortSignal,
  ) => {
    fetch(`${BASE_PATH}/stream`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
      credentials: 'include',
    })
  },
}

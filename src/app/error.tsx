// app/error.tsx
'use client'

import * as React from 'react'
import { normalizeError } from '@/shared/utils/errors/normalizeError'

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const isDev = process.env.NODE_ENV !== 'production'
  const n = React.useMemo(() => normalizeError(error), [error])

  React.useEffect(() => {
    // 开发期：让你在 console 一眼看到完整错误对象
    console.groupCollapsed('[Route Error Boundary] error.tsx')
    console.error(error)
    console.log('normalized:', n)
    console.groupEnd()
  }, [error, n])

  return (
    <div style={{ padding: 24 }}>
      <h2>页面出错了</h2>

      <p style={{ opacity: 0.8 }}>
        {n.message || 'Unknown error'}
        {n.digest ? ` (digest: ${n.digest})` : null}
      </p>

      <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
        <button onClick={() => reset()}>重试</button>
        <button onClick={() => window.location.assign('/')}>回到首页</button>
        <button
          onClick={() => {
            const text = [
              `name: ${n.name ?? ''}`,
              `message: ${n.message ?? ''}`,
              `digest: ${n.digest ?? ''}`,
              `stack:\n${n.stack ?? ''}`,
            ].join('\n')
            navigator.clipboard?.writeText(text)
          }}
        >
          复制错误信息
        </button>
      </div>

      {isDev && (n.stack || n.raw) ? (
        <pre
          style={{
            marginTop: 16,
            padding: 12,
            background: '#111',
            color: '#eee',
            overflow: 'auto',
            borderRadius: 8,
            maxHeight: 360,
          }}
        >
          {n.stack ?? JSON.stringify(n.raw, null, 2)}
        </pre>
      ) : null}
    </div>
  )
}

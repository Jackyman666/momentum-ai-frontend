// components/error/ErrorCardFallback.tsx
'use client'

import * as React from 'react'


export function ErrorCardFallback({
  error,
  resetErrorBoundary,
  title = '这个区域出错了',
}: {
  error: Error
  resetErrorBoundary: () => void
  title?: string
}) {
  const isDev = process.env.NODE_ENV !== 'production'
  const [showDetail, setShowDetail] = React.useState(false)

  return (
    <section
      role="alert"
      style={{
        border: '1px solid rgba(255,0,0,0.35)',
        background: 'rgba(255,0,0,0.06)',
        borderRadius: 12,
        padding: 12,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div style={{ fontWeight: 700 }}>{title}</div>
          <div style={{ opacity: 0.85, marginTop: 6 }}>
            {error?.message || 'Unknown error'}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          <button onClick={resetErrorBoundary}>重试</button>
          {isDev ? (
            <button onClick={() => setShowDetail((v) => !v)}>
              {showDetail ? '收起' : '详情'}
            </button>
          ) : null}
        </div>
      </div>

      {isDev && showDetail ? (
        <pre
          style={{
            marginTop: 10,
            padding: 10,
            background: '#111',
            color: '#eee',
            borderRadius: 10,
            overflow: 'auto',
            maxHeight: 240,
            fontSize: 12,
          }}
        >
          {error?.stack || String(error)}
        </pre>
      ) : null}
    </section>
  )
}

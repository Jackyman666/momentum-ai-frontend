// components/error/SafeSection.tsx
'use client'

import * as React from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { ErrorCardFallback } from './ErrorCardFallback'


export function SafeSection({
  children,
  title,
}: {
  children: React.ReactNode
  title?: string
}) {
  return (
    <ErrorBoundary
      FallbackComponent={(p) => <ErrorCardFallback {...p as any} title={title} />}  // TODO: may error
    >
      {children}
    </ErrorBoundary>
  )
}

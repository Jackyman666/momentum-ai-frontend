'use client'

import { SafeSection } from '@/shared/components/error/SafeSection'
import { useEffect } from 'react'
import { useErrorBoundary } from 'react-error-boundary'

function SampleErrorComponent() {
  // if not async, no need showBoundary, just throw error directly in component body
  const { showBoundary } = useErrorBoundary();

  useEffect(() => {
    const t = setTimeout(() => {
      showBoundary(new Error('测试错误边界'))
    }, 2000)
    return () => clearTimeout(t)
  }, [showBoundary])

  return <div>123</div>
}


export default function SampleErrorBoundary() {

  return (
    <div>
      <SafeSection title="数据集列表">
        <SampleErrorComponent />
      </SafeSection>

      <SafeSection title="图表区域">
        <div>123</div>
      </SafeSection>
    </div>
  )
}
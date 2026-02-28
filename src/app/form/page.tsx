import { GoalPlannerView } from '@/features/GoalPlanner'
import { SafeSection } from '@/shared/components/error/SafeSection'

export default function FormPage() {
  return (
    <SafeSection title="目标表单模块发生错误">
      <GoalPlannerView />
    </SafeSection>
  )
}

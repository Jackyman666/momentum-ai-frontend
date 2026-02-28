import { GoalPlannerLoginView } from '@/features/GoalPlanner'
import { SafeSection } from '@/shared/components/error/SafeSection'

export default function LoginPage() {
  return (
    <SafeSection title="登录模块发生错误">
      <GoalPlannerLoginView />
    </SafeSection>
  )
}

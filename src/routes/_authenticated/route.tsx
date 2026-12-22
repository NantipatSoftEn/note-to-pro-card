import { createFileRoute } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { MemberGate } from '@/features/account/member-gate'

export const Route = createFileRoute('/_authenticated')({
  component: () => (
    <MemberGate>
      <AuthenticatedLayout />
    </MemberGate>
  ),
})

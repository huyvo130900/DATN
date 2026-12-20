import { AppShell } from './app-shell'
import { deptManagerNavItems } from './nav-config'
import { useAppSelector } from '@/app/hooks'

export function DeptManagerLayout() {
  const { user } = useAppSelector((state) => state.auth)
  const department = user?.department || ''

  return <AppShell items={deptManagerNavItems} subtitle="Quản lý Khoa" departmentLabel={department} />
}

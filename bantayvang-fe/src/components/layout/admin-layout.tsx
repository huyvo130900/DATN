import { AppShell } from './app-shell'
import { adminNavItems } from './nav-config'

export function AdminLayout() {
  return <AppShell items={adminNavItems} subtitle="Kiểm tra nội bộ" />
}

import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './sidebar'
import { Header } from './header'
import { cn } from '@/lib/utils'
import type { NavItem } from './nav-config'

interface AppShellProps {
  items: NavItem[]
  subtitle?: string
  departmentLabel?: string
}

/**
 * Khung layout dùng chung cho Admin và DeptManager - trước đây 2 layout này copy-paste
 * ~90% JSX sidebar/header của nhau (dept-manager-layout.tsx tự dựng lại <aside> + mobile
 * header riêng thay vì tái dùng Sidebar/Header). Khác biệt giữa 2 vai trò giờ chỉ còn là
 * dữ liệu (menu, subtitle, tên khoa) truyền qua props, không phải code lặp lại.
 */
export function AppShell({ items, subtitle, departmentLabel }: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="min-h-screen bg-background flex">
      {/* Backdrop for mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden backdrop-blur-xs transition-opacity duration-300"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <Sidebar
        items={items}
        subtitle={subtitle}
        departmentLabel={departmentLabel}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-300',
          sidebarCollapsed ? 'md:pl-16' : 'md:pl-64'
        )}
      >
        <Header onMenuToggle={() => setMobileOpen(!mobileOpen)} />
        <main className="p-4 sm:p-6 flex-1 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

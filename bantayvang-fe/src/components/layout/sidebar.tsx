import { NavLink, useNavigate } from 'react-router-dom'
import { ChevronLeft, LogOut, Building2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { logout } from '@/features/auth/slice'
import type { NavItem } from './nav-config'

interface SidebarProps {
  items: NavItem[]
  collapsed: boolean
  onToggle: () => void
  mobileOpen?: boolean
  onMobileClose?: () => void
  /** Dòng phụ dưới tên bệnh viện, vd "Kiểm tra nội bộ" / "Quản lý Khoa". */
  subtitle?: string
  /** Khối "Khoa: X" hiển thị riêng cho DeptManager - bỏ trống thì không hiện. */
  departmentLabel?: string
}

export function Sidebar({
  items,
  collapsed,
  onToggle,
  mobileOpen,
  onMobileClose,
  subtitle = 'Kiểm tra nội bộ',
  departmentLabel,
}: SidebarProps) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { user } = useAppSelector((state) => state.auth)

  const displayName = user?.fullName || user?.username || ''
  const displayRole = user?.roleName || user?.role || ''

  async function handleLogout() {
    await dispatch(logout())
    navigate('/login')
  }

  return (
    <aside className={cn(
      'fixed left-0 top-0 z-40 h-screen border-r border-white/10 bg-primary text-white transition-all duration-300 flex flex-col',
      collapsed ? 'md:w-16' : 'md:w-64',
      'w-64',
      mobileOpen ? 'translate-x-0' : 'max-md:-translate-x-full'
    )}>
      {/* Logo */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4 shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/logoBVND2.png"
              alt="BVND2"
              className="h-9 w-9 object-contain shrink-0"
            />
            <div className="min-w-0">
              <span className="text-xs font-bold text-white block leading-tight truncate">BỆNH VIỆN NHI ĐỒNG 2</span>
              <span className="text-[10px] text-white/75 leading-tight">{subtitle}</span>
            </div>
          </div>
        )}
        {collapsed && (
          <img
            src="/logoBVND2.png"
            alt="BVND2"
            className="h-8 w-8 object-contain mx-auto"
          />
        )}
        <Button variant="ghost" size="icon" onClick={mobileOpen ? onMobileClose : onToggle} className="ml-auto text-white hover:bg-white/10 hover:text-white">
          <ChevronLeft className={cn('h-4 w-4 transition-transform duration-300', collapsed && 'rotate-180', mobileOpen && 'rotate-0')} />
        </Button>
      </div>

      {/* Khoa info (chỉ DeptManager truyền departmentLabel) */}
      {!collapsed && departmentLabel && (
        <div className="px-4 py-3 border-b border-white/10 bg-white/5">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-white/90 shrink-0" />
            <span className="text-sm text-white font-medium truncate">{departmentLabel}</span>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex flex-col gap-0.5 p-2 overflow-y-auto flex-1">
        {items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onMobileClose}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-base font-semibold transition-colors',
                isActive ? 'bg-white/20 text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'
              )
            }
            title={collapsed ? item.label : undefined}
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User info */}
      <div className={cn('border-t border-white/10 p-3 shrink-0', collapsed ? 'flex justify-center' : '')}>
        {!collapsed ? (
          <div className="space-y-2">
            <div className="text-xs truncate">
              <p className="font-semibold text-white truncate">{displayName}</p>
              <p className="text-white/60 truncate">{displayRole}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout}
              className="w-full justify-start text-white/85 hover:text-red-200 hover:bg-white/10 gap-2 h-9 text-base">
              <LogOut className="h-4 w-4" /> Đăng xuất
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="icon" onClick={handleLogout} title="Đăng xuất"
            className="h-8 w-8 text-white/85 hover:text-red-200 hover:bg-white/10">
            <LogOut className="h-4 w-4" />
          </Button>
        )}
      </div>
    </aside>
  )
}

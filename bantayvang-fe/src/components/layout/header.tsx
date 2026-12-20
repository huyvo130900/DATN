import { useCallback, useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { logout } from '@/features/auth/slice'
import { useNavigate, useLocation } from 'react-router-dom'
import { useUnreadNotificationCount } from '@/features/notifications/use-unread-count'
import { LogOut, User, Bell, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/theme/theme-toggle'

export function Header({ onMenuToggle }: { onMenuToggle?: () => void }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAppSelector((state) => state.auth)
  // Số chưa đọc + poll 60s + lắng nghe event realtime: dùng hook chung với student-layout
  const { unreadCount, refresh: refreshUnreadCount } = useUnreadNotificationCount()

  const navigateToNotifications = useCallback(() => {
    const role = user?.roleName || user?.role || ''
    if (role === 'DeptManager' || role === 'Quản lý Khoa') {
      navigate('/dept-manager/notifications')
    } else {
      navigate('/admin/notifications')
    }
  }, [user, navigate])

  // Bấm vào toast thông báo realtime -> mở trang thông báo đúng theo vai trò
  useEffect(() => {
    const handleNotificationClick = () => navigateToNotifications()
    window.addEventListener('notification:click', handleNotificationClick)
    return () => window.removeEventListener('notification:click', handleNotificationClick)
  }, [navigateToNotifications])

  // Rời trang thông báo thì đếm lại (vừa đọc xong thì số phải giảm)
  useEffect(() => {
    if (!location.pathname.includes('notifications')) {
      refreshUnreadCount()
    }
  }, [location.pathname, refreshUnreadCount])

  async function handleLogout() {
    await dispatch(logout())
    navigate('/login')
  }

  const displayName = user?.fullName || user?.username || 'User'
  const displayRole = user?.roleName || user?.role || ''
  // BUG FIX: the old dept-manager-layout.tsx mobile topbar always showed the department name next
  // to the logo, even on narrow screens. After consolidating onto this shared Header (which hides
  // the greeting/role badge below `sm:`), a DeptManager on mobile had no way to see which department
  // they were managing without opening the sidebar drawer. Surface it here too, unconditionally.
  const isDeptManagerRole = displayRole === 'DeptManager' || displayRole === 'Quản lý Khoa'

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card px-4 sm:px-6 shadow-sm">
      {/* Logo + greeting */}
      <div className="flex items-center gap-2 sm:gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuToggle}
          className="md:hidden text-muted-foreground hover:text-primary hover:bg-muted"
          title="Mở menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <img
          src="/logoBVND2.png"
          alt="Bệnh Viện Nhi Đồng 2"
          className="h-8 w-8 sm:h-10 sm:w-10 object-contain shrink-0"
        />
        <div className="text-sm text-muted-foreground hidden sm:block">
          Xin chào,{' '}
          <span className="font-semibold text-foreground">{displayName}</span>
        </div>
        {isDeptManagerRole && (
          <span className="sm:hidden text-xs font-semibold text-primary truncate max-w-[120px]">
            {user?.department || 'Quản lý Khoa'}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {displayRole && (
          <div className="hidden sm:flex items-center gap-1.5 text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full font-medium">
            <User className="h-3.5 w-3.5" />
            <span>{displayRole}</span>
          </div>
        )}

        <ThemeToggle />

        {/* Notification bell */}
        <Button
          variant="ghost"
          size="icon"
          title="Thông báo"
          className="relative text-muted-foreground hover:text-primary"
          onClick={navigateToNotifications}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-4 w-4 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="text-muted-foreground hover:text-destructive gap-1.5 px-2 sm:px-3 h-8 sm:h-9"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Đăng xuất</span>
        </Button>
      </div>
    </header>
  )
}

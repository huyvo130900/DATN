import { Outlet, useNavigate, NavLink } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { logout } from '@/features/auth/slice'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { LogOut, Home, ClipboardList, Bell, X, CheckCheck, KeyRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { notificationsApi, type NotificationDto } from '@/features/notifications/api'
import { useUnreadNotificationCount } from '@/features/notifications/use-unread-count'
import { formatDate } from '@/lib/utils'

const TYPE_STYLE: Record<string, string> = {
  Info: 'bg-info/10 text-info',
  Warning: 'bg-warning/15 text-warning-text',
  Success: 'bg-success/10 text-success',
  Error: 'bg-destructive/10 text-destructive',
}
const TYPE_LABEL: Record<string, string> = {
  Info: 'Thông tin',
  Warning: 'Cảnh báo',
  Success: 'Thành công',
  Error: 'Lỗi',
}

function StudentNotificationBell() {
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationDto[]>([])
  // Số chưa đọc + poll 60s + lắng nghe event realtime: dùng hook chung với header.tsx
  const { unreadCount, setUnreadCount } = useUnreadNotificationCount()
  const [loading, setLoading] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  // Load full notification list
  async function loadNotifications() {
    setLoading(true)
    try {
      const res = await notificationsApi.getMyNotifications()
      if (res.data.success && res.data.data) {
        setNotifications(res.data.data)
        setUnreadCount(res.data.data.filter((n) => !n.isRead).length)
      }
    } catch { /* silent */ }
    finally { setLoading(false) }
  }

  // Open panel → load full list
  useEffect(() => {
    if (open) loadNotifications()
  }, [open])

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    if (open) document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  async function handleMarkRead(id: number) {
    try {
      await notificationsApi.markAsRead(id)
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
      setUnreadCount((c) => Math.max(0, c - 1))
    } catch { /* silent */ }
  }

  async function handleMarkAllRead() {
    try {
      await notificationsApi.markAllAsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
      setUnreadCount(0)
    } catch { /* silent */ }
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative flex items-center justify-center h-9 w-9 rounded-lg text-white/85 hover:text-white hover:bg-white/15 transition-colors"
        title="Thông báo"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 h-4 w-4 flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute -right-12 sm:right-0 top-11 w-[320px] max-w-[calc(100vw-2rem)] bg-popover border border-border rounded-xl shadow-xl z-50 flex flex-col max-h-[480px]">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <span className="font-semibold text-popover-foreground text-sm">Thông báo</span>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="flex items-center gap-1 text-xs text-primary hover:underline px-2 py-1 rounded"
                  title="Đánh dấu tất cả đã đọc"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Đọc tất cả
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="overflow-y-auto flex-1">
            {loading ? (
              <div className="space-y-2 p-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-muted rounded-lg animate-pulse" />
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                <Bell className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-sm">Không có thông báo nào</p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    className={`flex items-start gap-3 px-4 py-3 transition-colors ${
                      n.isRead ? 'bg-popover' : 'bg-info/5'
                    }`}
                  >
                    <div className={`shrink-0 h-2 w-2 rounded-full mt-1.5 ${n.isRead ? 'bg-muted' : 'bg-info'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className={`text-sm font-semibold truncate ${n.isRead ? 'text-muted-foreground' : 'text-popover-foreground'}`}>
                          {n.title}
                        </p>
                        {n.type && TYPE_LABEL[n.type] && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium shrink-0 ${TYPE_STYLE[n.type] ?? ''}`}>
                            {TYPE_LABEL[n.type]}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 whitespace-pre-wrap line-clamp-2">{n.message}</p>
                      <p className="text-[10px] text-muted-foreground/70 mt-1">{formatDate(n.createdAt)}</p>
                    </div>
                    {!n.isRead && (
                      <button
                        onClick={() => handleMarkRead(n.id)}
                        className="shrink-0 text-info hover:text-info/70 p-1 rounded"
                        title="Đánh dấu đã đọc"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function StudentLayout() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { user } = useAppSelector((state) => state.auth)

  async function handleLogout() {
    await dispatch(logout())
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-background flex flex-col pb-16 md:pb-0">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-primary/20 bg-primary px-4 sm:px-6 shadow-md text-white">
        <div className="flex items-center gap-3">
          <img
            src="/logoBVND2.png"
            alt="Bệnh Viện Nhi Đồng 2"
            className="h-9 w-9 shrink-0 object-contain bg-white rounded-md p-0.5"
          />
          <span className="text-sm font-bold text-white leading-tight hidden sm:inline">BỆNH VIỆN NHI ĐỒNG 2</span>
          <span className="text-xs font-bold text-white leading-tight inline sm:hidden">BV Nhi Đồng 2</span>
          <nav className="hidden md:flex items-center gap-1">
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg transition-colors ${
                  isActive ? 'bg-white/25 text-white font-medium' : 'text-white/85 hover:bg-white/15 hover:text-white'
                }`
              }
            >
              <Home className="h-4 w-4" />
              Trang chủ
            </NavLink>
            <NavLink
              to="/exam-waiting"
              className={({ isActive }) =>
                `flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg transition-colors ${
                  isActive ? 'bg-white/25 text-white font-medium' : 'text-white/85 hover:bg-white/15 hover:text-white'
                }`
              }
            >
              <ClipboardList className="h-4 w-4" />
              Phòng chờ thi
            </NavLink>
            <NavLink
              to="/doi-mat-khau"
              className={({ isActive }) =>
                `flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg transition-colors ${
                  isActive ? 'bg-white/25 text-white font-medium' : 'text-white/85 hover:bg-white/15 hover:text-white'
                }`
              }
            >
              <KeyRound className="h-4 w-4" />
              Đổi mật khẩu
            </NavLink>
          </nav>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle className="text-white/85 hover:bg-white/15 hover:text-white" />

          {/* Notification Bell */}
          <StudentNotificationBell />

          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-white">{user?.fullName || user?.username}</p>
            {user?.department && (
              <p className="text-xs text-white/75">{user.department}</p>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-white/85 hover:text-red-200 hover:bg-white/15 px-2 sm:px-3 h-8 sm:h-9">
            <LogOut className="h-4 w-4 sm:mr-1" />
            <span className="hidden sm:inline">Đăng xuất</span>
          </Button>
        </div>
      </header>
      <main className="max-w-3xl w-full mx-auto px-4 py-6 flex-1">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-20 flex h-16 items-center justify-around border-t border-border bg-card shadow-lg pb-safe">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 text-[11px] w-20 py-1 transition-colors ${
              isActive ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground'
            }`
          }
        >
          <Home className="h-5 w-5" />
          <span>Trang chủ</span>
        </NavLink>
        <NavLink
          to="/exam-waiting"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 text-[11px] w-20 py-1 transition-colors ${
              isActive ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground'
            }`
          }
        >
          <ClipboardList className="h-5 w-5" />
          <span>Phòng chờ</span>
        </NavLink>
        <NavLink
          to="/doi-mat-khau"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 text-[11px] w-20 py-1 transition-colors ${
              isActive ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground'
            }`
          }
        >
          <KeyRound className="h-5 w-5" />
          <span>Đổi mật khẩu</span>
        </NavLink>
      </nav>
    </div>
  )
}

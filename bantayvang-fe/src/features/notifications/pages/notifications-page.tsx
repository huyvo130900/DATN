import { useEffect, useState } from 'react'
import { notificationsApi, type NotificationDto, type CreateNotificationDto } from '../api'
import { usersApi } from '@/features/users/api'
import type { UserDto } from '@/features/users/types'
import { departmentApi } from '@/features/departments/api'
import type { DepartmentDto } from '@/features/departments/types'
import { useAppSelector, useIsDeptManager } from '@/app/hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Bell, BellOff, CheckCheck, Trash2, Send, X, RefreshCw, Filter } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import { toast } from '@/lib/toast'
import { PageHeader } from '@/components/ui/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogClose, DialogTitle } from '@/components/ui/dialog'

const TYPE_OPTIONS = [
  { value: 'Info', label: 'Thông tin', cls: 'bg-info/10 text-info' },
  { value: 'Warning', label: 'Cảnh báo', cls: 'bg-warning/15 text-warning-text' },
  { value: 'Success', label: 'Thành công', cls: 'bg-success/10 text-success' },
  { value: 'Error', label: 'Lỗi', cls: 'bg-destructive/10 text-destructive' },
]

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationDto[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [unreadOnly, setUnreadOnly] = useState(false)

  useEffect(() => {
    loadNotifications()
  }, [unreadOnly]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const handleNotificationReceived = () => {
      loadNotifications()
    }
    window.addEventListener('notification:received', handleNotificationReceived)
    return () => {
      window.removeEventListener('notification:received', handleNotificationReceived)
    }
  }, [])

  async function loadNotifications() {
    setIsLoading(true)
    try {
      const response = await notificationsApi.getMyNotifications(unreadOnly || undefined)
      if (response.data.success && response.data.data) {
        setNotifications(response.data.data)
      }
    } catch {
      // silent
    } finally {
      setIsLoading(false)
    }
  }

  async function handleMarkAllRead() {
    try {
      await notificationsApi.markAllAsRead()
      toast.success('Đã đánh dấu tất cả là đã đọc')
      loadNotifications()
    } catch { /* silent */ }
  }

  async function handleDelete(id: number) {
    try {
      await notificationsApi.delete(id)
      setNotifications((prev) => prev.filter((n) => n.id !== id))
    } catch { /* silent */ }
  }

  async function handleMarkRead(id: number) {
    try {
      await notificationsApi.markAsRead(id)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      )
    } catch { /* silent */ }
  }

  async function handleCreateNotification(data: CreateNotificationDto) {
    try {
      if (data.userId || data.department) {
        await notificationsApi.create(data)
      } else {
        await notificationsApi.broadcast(data)
      }
      toast.success('Đã gửi thông báo thành công')
      setShowCreate(false)
      loadNotifications()
    } catch {
      toast.error('Gửi thông báo thất bại')
    }
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length

  return (
    <div>
      <PageHeader
        className="mb-6"
        title="Thông báo"
        description={
          unreadCount > 0 && (
            <span><span className="text-primary font-semibold">{unreadCount}</span> chưa đọc</span>
          )
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={loadNotifications} disabled={isLoading}>
              <RefreshCw className={`h-4 w-4 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
              Làm mới
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setUnreadOnly(!unreadOnly)}
              className={unreadOnly ? 'border-primary text-primary bg-primary/5' : ''}
            >
              <Filter className="h-4 w-4 mr-1" />
              {unreadOnly ? 'Tất cả' : 'Chưa đọc'}
            </Button>
            {unreadCount > 0 && (
              <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
                <CheckCheck className="h-4 w-4 mr-1" />
                Đọc tất cả
              </Button>
            )}
            <Button size="sm" onClick={() => setShowCreate(true)}>
              <Send className="h-4 w-4 mr-1" />
              Gửi thông báo
            </Button>
          </>
        }
      />

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground border-2 border-dashed rounded-xl">
          <BellOff className="h-12 w-12 mb-3 opacity-30" />
          <p className="font-medium text-muted-foreground">
            {unreadOnly ? 'Không có thông báo chưa đọc' : 'Không có thông báo nào'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => {
            const typeInfo = TYPE_OPTIONS.find((t) => t.value === n.type)
            return (
              <div
                key={n.id}
                className={`flex items-start gap-3 p-4 rounded-xl border transition-colors ${
                  n.isRead
                    ? 'bg-card border-border'
                    : 'bg-info/10 border-info/30'
                }`}
              >
                <div className={`shrink-0 p-1.5 rounded-lg ${n.isRead ? 'bg-muted' : 'bg-info/15'}`}>
                  <Bell className={`h-4 w-4 ${n.isRead ? 'text-muted-foreground' : 'text-info'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className={`text-sm font-semibold ${n.isRead ? 'text-foreground/80' : 'text-foreground'}`}>
                      {n.title}
                    </p>
                    {typeInfo && (
                      <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${typeInfo.cls}`}>
                        {typeInfo.label}
                      </span>
                    )}
                    {!n.isRead && (
                      <span className="h-2 w-2 rounded-full bg-info shrink-0" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5 whitespace-pre-wrap">{n.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">{formatDate(n.createdAt)}</p>
                </div>
                <div className="flex gap-1 shrink-0">
                  {!n.isRead && (
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Đánh dấu đã đọc"
                      onClick={() => handleMarkRead(n.id)}
                      className="h-8 w-8 text-info/70 hover:text-info"
                    >
                      <CheckCheck className="h-4 w-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Xóa thông báo"
                    onClick={() => handleDelete(n.id)}
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showCreate && (
        <BroadcastDialog onClose={() => setShowCreate(false)} onSubmit={handleCreateNotification} />
      )}
    </div>
  )
}

function BroadcastDialog({
  onClose,
  onSubmit,
}: {
  onClose: () => void
  onSubmit: (data: CreateNotificationDto) => Promise<void>
}) {
  const { user } = useAppSelector((state) => state.auth)
  const isDeptManager = useIsDeptManager()

  const [submitting, setSubmitting] = useState(false)
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [type, setType] = useState('Info')
  const [targetType, setTargetType] = useState<'all' | 'user' | 'dept'>(isDeptManager ? 'dept' : 'all')
  const [users, setUsers] = useState<UserDto[]>([])
  const [selectedUserId, setSelectedUserId] = useState<number | ''>('')
  const [loadingUsers, setLoadingUsers] = useState(false)
  
  const [departments, setDepartments] = useState<DepartmentDto[]>([])
  const [selectedKhoaPhong, setSelectedKhoaPhong] = useState<string>('')
  const [loadingDepts, setLoadingDepts] = useState(false)

  useEffect(() => {
    if (targetType === 'user') {
      setLoadingUsers(true)
      const params: any = { pageNumber: 1, pageSize: 500, status: true }
      if (isDeptManager && user?.department) {
        params.department = user.department
        params.roleId = 3
      }
      usersApi.list(params)
        .then((res) => {
          if (res.data.success && res.data.data) setUsers(res.data.data)
        })
        .catch(() => {})
        .finally(() => setLoadingUsers(false))
    }
  }, [targetType, isDeptManager, user?.department])

  useEffect(() => {
    if (targetType === 'dept') {
      if (isDeptManager) {
        setSelectedKhoaPhong(user?.department || '')
      } else {
        setLoadingDepts(true)
        departmentApi.getAll({ status: true, pageSize: 100 })
          .then((res) => {
            if (res.data.success && res.data.data) {
              setDepartments(res.data.data)
            }
          })
          .catch(() => {})
          .finally(() => setLoadingDepts(false))
      }
    }
  }, [targetType, isDeptManager, user?.department])

  const handleSubmit = async () => {
    if (!title.trim() || !message.trim()) return
    const data: CreateNotificationDto = {
      title: title.trim(),
      message: message.trim(),
      type,
      userId: targetType === 'user' && selectedUserId ? selectedUserId : null,
      department: targetType === 'dept' ? selectedKhoaPhong : null,
    }
    setSubmitting(true)
    try {
      await onSubmit(data)
    } finally {
      setSubmitting(false)
    }
  }

  const valid = title.trim().length > 0 && message.trim().length > 0
    && (targetType === 'all' 
        || (targetType === 'user' && selectedUserId !== '')
        || (targetType === 'dept' && selectedKhoaPhong !== ''))

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !submitting) onClose() }}>
      <DialogContent className="max-w-md p-0 gap-0" hideClose>
        <div className="flex items-center justify-between p-4 border-b">
          <DialogTitle className="text-lg font-semibold">Gửi thông báo</DialogTitle>
          <DialogClose asChild>
            <Button variant="ghost" size="icon"><X className="h-4 w-4" /></Button>
          </DialogClose>
        </div>
        <div className="p-4 space-y-4">
          {/* Target */}
          <div className="grid grid-cols-3 gap-2">
            {!isDeptManager && (
              <button
                onClick={() => setTargetType('all')}
                className={`border rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  targetType === 'all' ? 'border-primary bg-primary/5 text-primary' : 'border-input text-muted-foreground hover:border-border'
                }`}
              >
                📢 Tất cả
              </button>
            )}
            <button
              onClick={() => setTargetType('dept')}
              className={`border rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                targetType === 'dept' ? 'border-primary bg-primary/5 text-primary' : 'border-input text-muted-foreground hover:border-border'
              } ${isDeptManager ? 'col-span-1.5' : ''}`}
            >
              🏢 Theo khoa
            </button>
            <button
              onClick={() => setTargetType('user')}
              className={`border rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                targetType === 'user' ? 'border-primary bg-primary/5 text-primary' : 'border-input text-muted-foreground hover:border-border'
              } ${isDeptManager ? 'col-span-1.5' : ''}`}
            >
              👤 Người dùng
            </button>
          </div>

          {targetType === 'user' && (
            <div className="space-y-1">
              <label className="text-sm font-medium text-foreground">Chọn người nhận</label>
              <Select
                value={selectedUserId !== '' ? String(selectedUserId) : '__none__'}
                onValueChange={(v) => setSelectedUserId(v === '__none__' ? '' : Number(v))}
                disabled={loadingUsers}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="-- Chọn người dùng --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">-- Chọn người dùng --</SelectItem>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.fullName || u.username} ({u.department || 'N/A'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {targetType === 'dept' && (
            <div className="space-y-1">
              <label className="text-sm font-medium text-foreground">Chọn khoa nhận</label>
              {isDeptManager ? (
                <div className="h-10 w-full rounded-md border border-input bg-muted px-3 flex items-center text-sm font-medium text-foreground">
                  {user?.department || 'Chưa gán khoa'}
                </div>
              ) : (
                <Select
                  value={selectedKhoaPhong || '__none__'}
                  onValueChange={(v) => setSelectedKhoaPhong(v === '__none__' ? '' : v)}
                  disabled={loadingDepts}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="-- Chọn khoa/phòng ban --" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">-- Chọn khoa/phòng ban --</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={d.departmentName}>
                        {d.departmentName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          )}

          {/* Type */}
          <div className="space-y-1">
            <label className="text-sm font-medium text-foreground">Loại thông báo</label>
            <div className="flex gap-2 flex-wrap">
              {TYPE_OPTIONS.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setType(t.value)}
                  className={`text-xs px-3 py-1.5 rounded-full font-medium border transition-colors ${
                    type === t.value ? t.cls + ' border-transparent' : 'bg-card border-input text-muted-foreground'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-foreground">Tiêu đề *</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tiêu đề thông báo" />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-foreground">Nội dung *</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              placeholder="Nội dung thông báo..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button variant="outline" onClick={onClose} disabled={submitting}>Hủy</Button>
            <Button onClick={handleSubmit} disabled={!valid || submitting}>
              <Send className="h-4 w-4 mr-1" />
              {submitting ? 'Đang gửi...' : 'Gửi'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

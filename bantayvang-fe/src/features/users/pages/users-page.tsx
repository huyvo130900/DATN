import { useEffect, useState, useCallback } from 'react'
import { useAppDispatch, useAppSelector, useIsDeptManager } from '@/app/hooks'
import { fetchUsers, createUser, updateUser, toggleUserStatus, setFilter, deleteUser, restoreUser, hardDeleteUser, bulkDeleteUsers, bulkHardDeleteUsers } from '../slice'
import { usersApi } from '../api'
import { UserFilter } from '../components/user-filter'
import { UserTable } from '../components/user-table'
import { UserFormDialog } from '../components/user-form-dialog'
import { ResetPasswordDialog } from '../components/reset-password-dialog'
import { ImportUsersDialog } from '../components/import-users-dialog'
import type { UserDto, UserFilterDto } from '../types'
import type { CreateUserFormData, UpdateUserFormData } from '../schemas'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight, RefreshCw, FileSpreadsheet } from 'lucide-react'
import { toast } from '@/lib/toast'
import { useConfirm } from '@/components/ui/confirm-dialog'
import { PageHeader } from '@/components/ui/page-header'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'

export function UsersPage() {
  const dispatch = useAppDispatch()
  const { users, isLoading, filter } = useAppSelector((state) => state.users)
  const currentUser = useAppSelector((state) => state.auth.user)

  const isDeptManager = useIsDeptManager()
  const myKhoa = currentUser?.deptManagerDeptName || currentUser?.department || null

  const confirm = useConfirm()
  const [formOpen, setFormOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserDto | null>(null)
  const [resetPwUser, setResetPwUser] = useState<UserDto | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  useEffect(() => {
    if (isDeptManager && myKhoa) {
      dispatch(setFilter({ department: myKhoa, roleId: 3, pageNumber: 1 }))
    }
  }, [isDeptManager, myKhoa, dispatch])

  useEffect(() => {
    dispatch(fetchUsers(filter))
    setTimeout(() => setSelectedIds([]), 0)
  }, [dispatch, filter])

  const hasNextPage = users.length === filter.pageSize

  const handleFilterChange = useCallback(
    (changes: Partial<UserFilterDto>) => {
      if (isDeptManager && myKhoa) {
        changes = { ...changes, department: myKhoa, roleId: 3 }
      }
      dispatch(setFilter({ ...changes, pageNumber: 1 }))
    },
    [dispatch, isDeptManager, myKhoa]
  )

  const handleCreate = () => { setEditingUser(null); setFormOpen(true) }
  const handleEdit = (user: UserDto) => { setEditingUser(user); setFormOpen(true) }

  async function handleFormSubmit(data: CreateUserFormData | UpdateUserFormData) {
    setSubmitting(true)
    try {
      const sanitizedData: Record<string, unknown> = {
        ...data,
        deptManagerDeptId: data.deptManagerDeptId || undefined
      } as any

      if (isDeptManager && myKhoa) {
        sanitizedData.roleId = 3
        sanitizedData.department = myKhoa
      }

      if (editingUser) {
        await dispatch(updateUser({ id: editingUser.id, data: sanitizedData as any })).unwrap()
        toast.success('Cập nhật người dùng thành công')
      } else {
        await dispatch(createUser(sanitizedData as any)).unwrap()
        toast.success('Tạo tài khoản thành công')
      }
      setFormOpen(false)
      dispatch(fetchUsers(filter))
    } catch (err: any) {
      const errorMessage = typeof err === 'string' ? err : (err as { message?: string })?.message || 'Có lỗi xảy ra'
      toast.error(errorMessage)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(user: UserDto) {
    const ok = await confirm({
      title: `Xóa tài khoản "${user.fullName || user.username}"?`,
      description: 'Tài khoản sẽ được đưa vào Thùng rác và có thể khôi phục lại sau.',
      variant: 'destructive',
      confirmText: 'Xóa',
    })
    if (!ok) return

    setSubmitting(true)
    try {
      await dispatch(deleteUser(user.id)).unwrap()
      toast.success('Xóa tài khoản thành công')
      dispatch(fetchUsers(filter))
    } catch (err: any) {
      const errorMessage = typeof err === 'string' ? err : (err as { message?: string })?.message || 'Có lỗi xảy ra khi xóa'
      toast.error(errorMessage)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRestore(user: UserDto) {
    const ok = await confirm({
      title: `Khôi phục tài khoản "${user.fullName || user.username}"?`,
      confirmText: 'Khôi phục',
    })
    if (!ok) return

    setSubmitting(true)
    try {
      await dispatch(restoreUser(user.id)).unwrap()
      toast.success('Khôi phục tài khoản thành công')
      dispatch(fetchUsers(filter))
    } catch (err: any) {
      const errorMessage = typeof err === 'string' ? err : (err as { message?: string })?.message || 'Có lỗi xảy ra khi khôi phục'
      toast.error(errorMessage)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleHardDelete(user: UserDto) {
    const ok = await confirm({
      title: `Xóa vĩnh viễn tài khoản "${user.fullName || user.username}"?`,
      description: 'Toàn bộ bài thi, điểm số và dữ liệu liên quan sẽ bị xóa sạch và KHÔNG THỂ HOÀN TÁC.',
      variant: 'destructive',
      confirmText: 'Xóa vĩnh viễn',
    })
    if (!ok) return

    setSubmitting(true)
    try {
      await dispatch(hardDeleteUser(user.id)).unwrap()
      toast.success('Xóa vĩnh viễn tài khoản thành công')
      dispatch(fetchUsers(filter))
    } catch (err: any) {
      const errorMessage = typeof err === 'string' ? err : (err as { message?: string })?.message || 'Có lỗi xảy ra khi xóa vĩnh viễn'
      toast.error(errorMessage)
    } finally {
      setSubmitting(false)
    }
  }

  const handleSelectId = useCallback((id: number, selected: boolean) => {
    setSelectedIds(prev => selected ? [...prev, id] : prev.filter(x => x !== id))
  }, [])

  const handleSelectAll = useCallback((selected: boolean) => {
    setSelectedIds(selected ? users.map(u => u.id) : [])
  }, [users])

  async function handleBulkDelete() {
    const isTrashMode = !!filter.includeDeleted

    if (isTrashMode) {
      const ok = await confirm({
        title: `Xóa vĩnh viễn ${selectedIds.length} tài khoản đã chọn?`,
        description: 'Hành động này không thể hoàn tác và sẽ xóa tất cả dữ liệu bài thi liên quan!',
        variant: 'destructive',
        confirmText: 'Xóa vĩnh viễn',
      })
      if (!ok) return
    } else {
      const ok = await confirm({
        title: `Đưa ${selectedIds.length} tài khoản đã chọn vào Thùng rác?`,
        variant: 'destructive',
        confirmText: 'Xóa',
      })
      if (!ok) return
    }

    setSubmitting(true)
    try {
      if (isTrashMode) {
        const message = await dispatch(bulkHardDeleteUsers(selectedIds)).unwrap()
        toast.success(message || `Đã xóa vĩnh viễn ${selectedIds.length} tài khoản thành công`)
      } else {
        const message = await dispatch(bulkDeleteUsers(selectedIds)).unwrap()
        toast.success(message || `Đã xóa ${selectedIds.length} tài khoản thành công`)
      }
      setSelectedIds([])
      dispatch(fetchUsers(filter))
    } catch (err: any) {
      const errorMessage = typeof err === 'string' ? err : (err as { message?: string })?.message || 'Có lỗi xảy ra khi xóa hàng loạt'
      toast.error(errorMessage)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleToggleStatus(user: UserDto) {
    const activate = !user.status
    const ok = await confirm({
      title: activate
        ? `Kích hoạt tài khoản "${user.fullName || user.username}"?`
        : `Vô hiệu hóa tài khoản "${user.fullName || user.username}"?`,
    })
    if (!ok) return
    try {
      await dispatch(toggleUserStatus({ id: user.id, activate })).unwrap()
      toast.success(activate ? 'Đã kích hoạt tài khoản' : 'Đã vô hiệu hóa tài khoản')
    } catch {
      toast.error('Không thể thay đổi trạng thái')
    }
  }

  async function handleResetPassword(userId: number, newPassword: string) {
    setSubmitting(true)
    try {
      await usersApi.resetPassword(userId, newPassword)
      setResetPwUser(null)
      toast.success('Đã đặt lại mật khẩu thành công')
    } catch (err: any) {
      const data = err?.response?.data as { message?: string; errors?: string[] } | undefined
      const detail = data?.errors?.length ? data.errors.join(', ') : data?.message
      toast.error(detail || 'Không thể đặt lại mật khẩu')
    } finally {
      setSubmitting(false)
    }
  }

  const currentPage = filter.pageNumber

  return (
    <div>
      <PageHeader
        title="Quản lý người dùng"
        className="mb-6"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => dispatch(fetchUsers(filter))}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Làm mới
            </Button>
            {/* Nhập từ Excel gọi UserController.ImportUsers, hiện chỉ AdminOnly ở backend -
                Quản lý khoa bấm vào sẽ luôn nhận lỗi 403, nên ẩn hẳn thay vì để nút chết. */}
            {!isDeptManager && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setImportOpen(true)}
                className="text-success border-success/30 hover:bg-success/10"
              >
                <FileSpreadsheet className="h-4 w-4 mr-1" />
                Nhập từ Excel
              </Button>
            )}
          </>
        }
      />

      <UserFilter
        filter={filter}
        onFilterChange={handleFilterChange}
        onCreateClick={handleCreate}
        hideRoleFilter={isDeptManager}
      />

      <div className="flex items-center justify-between mb-4 min-h-[40px]">
        <div>
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-3 bg-destructive/10 border border-destructive/30 px-4 py-1.5 rounded-lg animate-in fade-in slide-in-from-left-4">
              <span className="text-sm font-medium text-destructive">Đã chọn {selectedIds.length} dòng</span>
              <Button variant="destructive" size="sm" onClick={handleBulkDelete} disabled={submitting} className="h-7 text-xs">
                Xóa hàng loạt
              </Button>
            </div>
          )}
        </div>
        {/* Thùng rác chỉ có ý nghĩa khi có thể khôi phục/xóa vĩnh viễn - cả hai đều AdminOnly
            ở backend, nên ẩn luôn mục này với Quản lý khoa thay vì cho vào xem rồi bấm gì cũng lỗi. */}
        {!isDeptManager && (
          <label className="flex items-center gap-2 cursor-pointer">
            <Checkbox
              checked={!!filter.includeDeleted}
              onCheckedChange={(checked) => dispatch(setFilter({ includeDeleted: checked === true, pageNumber: 1 }))}
            />
            <span className="text-sm font-medium text-foreground/80">Hiển thị tài khoản đã xóa (Thùng rác)</span>
          </label>
        )}
      </div>

      <UserTable
        users={users}
        isLoading={isLoading}
        onEdit={handleEdit}
        onToggleStatus={handleToggleStatus}
        onResetPassword={(user) => setResetPwUser(user)}
        // DeleteUser/RestoreUser/HardDeleteUser đều AdminOnly ở backend - Quản lý khoa chỉ có
        // ManagementOnly (Create/Update/ToggleStatus/ResetPassword/bulk-delete mềm), nên không
        // truyền 3 handler này xuống bảng để UserTable tự ẩn nút tương ứng (đã là prop optional).
        onDelete={isDeptManager ? undefined : handleDelete}
        onRestore={isDeptManager ? undefined : handleRestore}
        onHardDelete={isDeptManager ? undefined : handleHardDelete}
        selectedIds={selectedIds}
        onSelectId={handleSelectId}
        onSelectAll={handleSelectAll}
      />

      {/* Pagination */}
      <div className="flex items-center justify-between mt-4 flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Hiển thị</span>
          <Select
            value={String(filter.pageSize)}
            onValueChange={(v) => dispatch(setFilter({ pageSize: Number(v), pageNumber: 1 }))}
          >
            <SelectTrigger className="h-9 w-auto text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[10, 20, 50, 100].map((size) => (
                <SelectItem key={size} value={String(size)}>{size} dòng</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-sm text-muted-foreground">
            · Trang {currentPage} · {users.length} người dùng
          </span>
        </div>
        {(currentPage > 1 || hasNextPage) && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => dispatch(setFilter({ pageNumber: currentPage - 1 }))}
              disabled={currentPage <= 1 || isLoading}
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Trước
            </Button>
            <span className="text-sm font-medium w-8 text-center">{currentPage}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => dispatch(setFilter({ pageNumber: currentPage + 1 }))}
              disabled={!hasNextPage || isLoading}
            >
              Sau
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        )}
      </div>


      <UserFormDialog
        open={formOpen}
        user={editingUser}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
        isLoading={submitting}
      />

      <ResetPasswordDialog
        open={!!resetPwUser}
        user={resetPwUser}
        onClose={() => setResetPwUser(null)}
        onSubmit={handleResetPassword}
        isLoading={submitting}
      />

      <ImportUsersDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={() => {
          dispatch(fetchUsers(filter))
          toast.success('Nhập tài khoản thành công!')
        }}
      />
    </div>
  )
}

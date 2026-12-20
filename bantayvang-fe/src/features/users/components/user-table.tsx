import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { Edit, ShieldCheck, ShieldOff, KeyRound, Trash2, Users as UsersIcon } from 'lucide-react'
import type { UserDto } from '../types'
import { Checkbox } from '@/components/ui/checkbox'

interface UserTableProps {
  users: UserDto[]
  isLoading: boolean
  onEdit: (user: UserDto) => void
  onToggleStatus: (user: UserDto) => void
  onResetPassword: (user: UserDto) => void
  onDelete?: (user: UserDto) => void
  onRestore?: (user: UserDto) => void
  onHardDelete?: (user: UserDto) => void
  selectedIds?: number[]
  onSelectId?: (id: number, selected: boolean) => void
  onSelectAll?: (selected: boolean) => void
}

export function UserTable({ users, isLoading, onEdit, onToggleStatus, onResetPassword, onDelete, onRestore, onHardDelete, selectedIds = [], onSelectId, onSelectAll }: UserTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-2 rounded-xl border border-border overflow-hidden p-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  if (users.length === 0) {
    return (
      <div className="rounded-xl border-2 border-dashed border-border">
        <EmptyState
          icon={UsersIcon}
          title="Không tìm thấy người dùng nào"
          description="Thử thay đổi bộ lọc hoặc tạo tài khoản mới"
        />
      </div>
    )
  }

  return (
    <TableContainer>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox
                checked={users.length > 0 && selectedIds.length === users.length}
                onCheckedChange={(checked) => onSelectAll?.(checked === true)}
              />
            </TableHead>
            <TableHead>Họ tên</TableHead>
            <TableHead>Username</TableHead>
            <TableHead>Khoa/Phòng</TableHead>
            <TableHead>Số điện thoại</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Vai trò</TableHead>
            <TableHead>Trạng thái</TableHead>
            <TableHead className="text-right">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell>
                <Checkbox
                  checked={selectedIds.includes(user.id)}
                  onCheckedChange={(checked) => onSelectId?.(user.id, checked === true)}
                />
              </TableCell>
              <TableCell>
                <p className="font-medium text-foreground">{user.fullName || '—'}</p>
                {user.employeeCode && (
                  <p className="text-xs text-muted-foreground">{user.employeeCode}</p>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground">{user.username}</TableCell>
              <TableCell className="text-xs">
                {user.roleId === 5 && user.deptManagerDeptName ? (
                  <span className="text-info font-medium">{user.deptManagerDeptName}</span>
                ) : (
                  <span className="text-muted-foreground">{user.department || '—'}</span>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground whitespace-nowrap">{user.phoneNumber || '—'}</TableCell>
              <TableCell className="text-muted-foreground whitespace-nowrap">{user.email || '—'}</TableCell>
              <TableCell>
                <RoleBadge role={user.roleName} />
              </TableCell>
              <TableCell>
                {user.isDeleted ? (
                  <Badge variant="danger">Đã xóa</Badge>
                ) : (
                  <StatusBadge active={user.status} />
                )}
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end gap-0.5">
                  {user.isDeleted ? (
                    <>
                      {onRestore && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Khôi phục tài khoản"
                          onClick={() => onRestore(user)}
                          className="h-8 w-8 text-muted-foreground hover:text-success"
                        >
                          <ShieldCheck className="h-4 w-4" />
                        </Button>
                      )}
                      {onHardDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Xóa vĩnh viễn"
                          onClick={() => onHardDelete(user)}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </>
                  ) : (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Sửa thông tin"
                        onClick={() => onEdit(user)}
                        className="h-8 w-8 text-muted-foreground hover:text-warning"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title={user.status ? 'Vô hiệu hóa' : 'Kích hoạt'}
                        onClick={() => onToggleStatus(user)}
                        className="h-8 w-8 text-muted-foreground hover:text-info"
                      >
                        {user.status ? (
                          <ShieldOff className="h-4 w-4 text-warning" />
                        ) : (
                          <ShieldCheck className="h-4 w-4 text-success" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Đặt lại mật khẩu"
                        onClick={() => onResetPassword(user)}
                        className="h-8 w-8 text-muted-foreground hover:text-info"
                      >
                        <KeyRound className="h-4 w-4" />
                      </Button>
                      {onDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Xóa tài khoản"
                          onClick={() => onDelete(user)}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

function RoleBadge({ role }: { role: string | null }) {
  const config: Record<string, { variant: 'danger' | 'info' | 'success' | 'warning' | 'neutral'; label: string }> = {
    Admin: { variant: 'danger', label: 'Admin' },
    DeptManager: { variant: 'info', label: 'Quản lý Khoa' },
    Student: { variant: 'success', label: 'Thí sinh' },
    ThiSinhNgoai: { variant: 'warning', label: 'Thí sinh ngoài' },
    // Obsolete — keep for backward compat display
    Teacher: { variant: 'neutral', label: 'Teacher (cũ)' },
    Supervisor: { variant: 'neutral', label: 'Supervisor (cũ)' },
  }
  const { variant, label } = config[role || ''] || { variant: 'neutral' as const, label: role || 'Unknown' }
  return <Badge variant={variant}>{label}</Badge>
}

function StatusBadge({ active }: { active: boolean | null }) {
  return active ? (
    <Badge variant="success">
      <span className="w-1.5 h-1.5 rounded-full bg-success" />
      Hoạt động
    </Badge>
  ) : (
    <Badge variant="neutral">
      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
      Vô hiệu
    </Badge>
  )
}

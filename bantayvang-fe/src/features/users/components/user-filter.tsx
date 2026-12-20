import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Search, Plus } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useEffect, useState } from 'react'
import { departmentApi } from '@/features/departments/api'
import type { DepartmentDto } from '@/features/departments/types'
import type { UserFilterDto } from '../types'

interface UserFilterProps {
  filter: UserFilterDto
  onFilterChange: (filter: Partial<UserFilterDto>) => void
  onCreateClick: () => void
  hideRoleFilter?: boolean
}

const ROLES = [
  { value: '', label: 'Tất cả vai trò' },
  { value: '1', label: 'Admin' },
  { value: '5', label: 'Quản lý Khoa' },
  { value: '3', label: 'Thí sinh' },
  { value: '6', label: 'Thí sinh ngoài' },
]

const STATUS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'true', label: 'Đang hoạt động' },
  { value: 'false', label: 'Đã vô hiệu' },
]

export function UserFilter({ filter, onFilterChange, onCreateClick, hideRoleFilter }: UserFilterProps) {
  const [departments, setDepartments] = useState<DepartmentDto[]>([])

  useEffect(() => {
    departmentApi.getAll({ status: true, pageSize: 200 })
      .then((res: { data: { data?: DepartmentDto[] } }) => {
        const data = res.data?.data
        if (Array.isArray(data)) setDepartments(data)
      })
      .catch(() => {/* silent */})
  }, [])

  return (
    <div className="flex flex-wrap items-center gap-3 mb-4">
      <div className="relative flex-1 min-w-[200px] max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Tìm kiếm theo tên, email..."
          className="pl-9"
          value={filter.searchKeyword || ''}
          onChange={(e) => onFilterChange({ searchKeyword: e.target.value, pageNumber: 1 })}
        />
      </div>

      {/* Lọc theo Khoa/Phòng */}
      {!hideRoleFilter && departments.length > 0 && (
        <Select
          value={filter.department || '__all__'}
          onValueChange={(v) => onFilterChange({ department: v === '__all__' ? undefined : v, pageNumber: 1 })}
        >
          <SelectTrigger className="w-auto"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả Khoa/Phòng</SelectItem>
            {departments.map((d) => (
              <SelectItem key={d.id} value={d.departmentName}>
                {d.departmentName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {!hideRoleFilter && (
        <Select
          value={filter.roleId != null ? String(filter.roleId) : '__all__'}
          onValueChange={(v) => onFilterChange({ roleId: v === '__all__' ? undefined : Number(v), pageNumber: 1 })}
        >
          <SelectTrigger className="w-auto"><SelectValue /></SelectTrigger>
          <SelectContent>
            {ROLES.map((r) => (
              <SelectItem key={r.value} value={r.value === '' ? '__all__' : r.value}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Select
        value={filter.status === undefined ? '__all__' : String(filter.status)}
        onValueChange={(v) => onFilterChange({ status: v === '__all__' ? undefined : v === 'true', pageNumber: 1 })}
      >
        <SelectTrigger className="w-auto"><SelectValue /></SelectTrigger>
        <SelectContent>
          {STATUS.map((s) => (
            <SelectItem key={s.value} value={s.value === '' ? '__all__' : s.value}>
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button onClick={onCreateClick} className="ml-auto">
        <Plus className="h-4 w-4 mr-1" />
        Thêm người dùng
      </Button>
    </div>
  )
}

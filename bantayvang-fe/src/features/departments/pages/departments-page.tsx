import { useEffect, useState, useRef } from 'react'
import { departmentApi } from '../api'
import { usersApi } from '@/features/users/api'
import type { DepartmentDto } from '../types'
import type { UserDto } from '@/features/users/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Plus, Search, Building2, User, Edit, Trash2, UserPlus, UserX, RefreshCw, Upload, Download, FileSpreadsheet, X, CheckCircle, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react'
import { toast } from '@/lib/toast'
import { useConfirm } from '@/components/ui/confirm-dialog'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogClose, DialogTitle } from '@/components/ui/dialog'
import { Alert } from '@/components/ui/alert'
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { PageHeader } from '@/components/ui/page-header'

export function DepartmentsPage() {
  const confirm = useConfirm()
  const [departments, setDepartments] = useState<DepartmentDto[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)

  // Form tạo/sửa khoa
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editing, setEditing] = useState<DepartmentDto | null>(null)
  const [form, setForm] = useState({ deptCode: '', departmentName: '', description: '', status: true })

  // Dialog gán quản lý
  const [assignTarget, setAssignTarget] = useState<DepartmentDto | null>(null)
  const [deptManagers, setDeptManagers] = useState<UserDto[]>([])
  const [loadingManagers, setLoadingManagers] = useState(false)
  const [selectedManagerId, setSelectedManagerId] = useState<number | null>(null)
  const [assigning, setAssigning] = useState(false)

  // ✨ Import Excel
  const [importing, setImporting] = useState(false)
  const importRef = useRef<HTMLInputElement>(null)
  const [importResult, setImportResult] = useState<{
    success: number
    failed: number
    errors: string[]
  } | null>(null)

  // Phân trang
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)

  useEffect(() => { load(1) }, []) // eslint-disable-line

  async function load(pageNum = page) {
    setLoading(true)
    try {
      const res = await departmentApi.getAll({ search, page: pageNum, pageSize })
      setDepartments(res.data.data || [])
      if (res.data.pagination) {
        setPage(res.data.pagination.pageNumber)
        setTotalPages(res.data.pagination.totalPages)
        setTotalRecords(res.data.pagination.totalRecords)
      }
    } catch { toast.error('Không thể tải danh sách khoa') }
    finally { setLoading(false) }
  }

  async function handleSubmit() {
    if (!form.departmentName.trim()) { toast.error('Vui lòng nhập tên khoa'); return }
    if (!editing && !form.deptCode.trim()) { toast.error('Vui lòng nhập mã khoa'); return }
    setSubmitting(true)
    try {
      if (editing) {
        await departmentApi.update(editing.id, { departmentName: form.departmentName, description: form.description, status: form.status })
        toast.success('Cập nhật khoa thành công')
      } else {
        await departmentApi.create(form)
        toast.success('Tạo khoa thành công')
      }
      setShowForm(false)
      setEditing(null)
      load()
    } catch (err: any) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Có lỗi xảy ra')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (d: DepartmentDto) => {
    setEditing(d)
    setForm({ deptCode: d.deptCode, departmentName: d.departmentName, description: d.description || '', status: d.status })
    setShowForm(true)
  }

  async function handleDelete(id: number) {
    const ok = await confirm({ title: 'Vô hiệu hóa khoa này?' })
    if (!ok) return
    try {
      await departmentApi.delete(id)
      toast.success('Đã vô hiệu hóa khoa')
      load()
    } catch { toast.error('Không thể vô hiệu hóa khoa') }
  }

  async function openAssign(d: DepartmentDto) {
    setAssignTarget(d)
    setSelectedManagerId(d.deptManagerId ?? null)
    setLoadingManagers(true)
    try {
      const res = await usersApi.list({ pageNumber: 1, pageSize: 100, roleId: 5 })
      setDeptManagers(res.data.data || [])
    } catch { toast.error('Không thể tải danh sách quản lý') }
    finally { setLoadingManagers(false) }
  }

  async function handleAssign() {
    if (!assignTarget) return
    if (!selectedManagerId) { toast.error('Vui lòng chọn quản lý'); return }
    setAssigning(true)
    try {
      await departmentApi.assignManager(assignTarget.id, { deptManagerId: selectedManagerId })
      toast.success(`Đã gán quản lý cho ${assignTarget.departmentName}`)
      setAssignTarget(null)
      load()
    } catch (err: any) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Gán quản lý thất bại')
    } finally { setAssigning(false) }
  }

  async function handleRemoveManager(d: DepartmentDto) {
    const ok = await confirm({ title: `Xóa quản lý khỏi ${d.departmentName}?` })
    if (!ok) return
    try {
      await departmentApi.assignManager(d.id, { deptManagerId: 0 })
      toast.success('Đã xóa quản lý')
      load()
    } catch {
      toast.error('Không thể xóa quản lý')
    }
  }

  // ✨ Download template
  async function handleDownloadTemplate() {
    try {
      const response = await departmentApi.downloadImportTemplate()
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.download = 'template_import_khoaphong.xlsx'
      link.click()
      window.URL.revokeObjectURL(url)
    } catch {
      toast.error('Không thể tải template')
    }
  }

  // ✨ Import từ Excel
  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const ok = await confirm({ title: `Import khoa/phòng từ file "${file.name}"?` })
    if (!ok) return

    setImporting(true)
    try {
      const res = await departmentApi.importDepartments(file)
      const data = res.data
      setImportResult({
        success: data.created || 0,
        failed: data.skipped || 0,
        errors: data.errors || []
      })
      load()
    } catch (err: any) {
      // Thử lấy chi tiết lỗi từ response body (created/skipped/errors)
      const errData = (err as { response?: { data?: { created?: number; skipped?: number; errors?: string[]; message?: string } } })?.response?.data
      if (errData && (errData.errors?.length || errData.created !== undefined)) {
        setImportResult({
          success: errData.created || 0,
          failed: errData.skipped || 0,
          errors: errData.errors || [errData.message || 'Import thất bại']
        })
        load()
      } else {
        toast.error(errData?.message || 'Import thất bại')
      }
    } finally {
      setImporting(false)
      // Reset input để có thể chọn lại cùng file
      if (importRef.current) importRef.current.value = ''
    }
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <PageHeader
        title="Quản lý Khoa/Phòng ban"
        description="Phân quyền quản lý theo khoa"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => load(1)}>
              <RefreshCw className="h-4 w-4 mr-1" /> Làm mới
            </Button>
            {/* ✨ Template download */}
            <Button variant="outline" size="sm" onClick={handleDownloadTemplate} title="Tải file mẫu Excel nhập khoa">
              <Download className="h-4 w-4 mr-1 text-success" /> Tải file mẫu
            </Button>
            {/* ✨ Import Excel */}
            <Button
              variant="outline" size="sm"
              disabled={importing}
              onClick={() => importRef.current?.click()}
              className="border-info/30 text-info hover:bg-info/10"
            >
              <Upload className="h-4 w-4 mr-1" />
              {importing ? 'Đang nhập...' : 'Nhập từ Excel'}
            </Button>
            <input
              ref={importRef}
              type="file"
              accept=".xlsx,.xls,.xlsm,.xlsb,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/vnd.ms-excel.sheet.macroEnabled.12,application/vnd.ms-excel.sheet.binary.macroEnabled.12,text/csv"
              className="hidden"
              onChange={handleImportFile}
            />
            <Button onClick={() => { setEditing(null); setForm({ deptCode: '', departmentName: '', description: '', status: true }); setShowForm(true) }}>
              <Plus className="h-4 w-4 mr-2" /> Thêm Khoa
            </Button>
          </>
        }
      />


      {/* Search */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Tìm kiếm khoa..." value={search} onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && load(1)} className="pl-9" />
        </div>
        <Button variant="outline" onClick={() => load(1)}>Tìm</Button>
      </div>

      {/* ===== Form Tạo/Sửa Khoa ===== */}
      <Dialog open={showForm} onOpenChange={(o) => { if (!submitting) setShowForm(o) }}>
        <DialogContent className="max-w-md">
            <DialogTitle className="text-lg font-semibold">{editing ? 'Cập nhật Khoa' : 'Thêm Khoa mới'}</DialogTitle>
            <div className="space-y-3">
              {!editing && (
                <div>
                  <label className="text-sm font-medium text-foreground">Mã Khoa *</label>
                  <Input value={form.deptCode} onChange={e => setForm(f => ({ ...f, deptCode: e.target.value.toUpperCase() }))}
                    placeholder="VD: KHOA_NOI" className="mt-1 font-mono" />
                  <p className="text-xs text-muted-foreground mt-1">Mã khoa không thể thay đổi sau khi tạo</p>
                </div>
              )}
              <div>
                <label className="text-sm font-medium text-foreground">Tên Khoa *</label>
                <Input value={form.departmentName} onChange={e => setForm(f => ({ ...f, departmentName: e.target.value }))}
                  placeholder="VD: Khoa Nội" className="mt-1" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Mô tả</label>
                <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Mô tả khoa..." className="mt-1" />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={form.status} onCheckedChange={(checked) => setForm(f => ({ ...f, status: checked === true }))} />
                <span className="text-sm text-foreground">Đang hoạt động</span>
              </label>
            </div>
            <div className="flex gap-3 justify-end pt-2">
              <Button variant="outline" onClick={() => setShowForm(false)} disabled={submitting}>Hủy</Button>
              <Button onClick={handleSubmit} disabled={submitting}>{submitting ? 'Đang lưu...' : editing ? 'Cập nhật' : 'Tạo Khoa'}</Button>
            </div>
        </DialogContent>
      </Dialog>

      {/* ===== Dialog Gán Quản lý ===== */}
      <Dialog open={!!assignTarget} onOpenChange={(o) => { if (!o && !assigning) setAssignTarget(null) }}>
        {assignTarget && (
          <DialogContent className="max-w-md">
            <div>
              <DialogTitle className="text-lg font-semibold">Gán Quản lý Khoa</DialogTitle>
              <p className="text-sm text-muted-foreground mt-0.5">
                Khoa: <strong>{assignTarget.departmentName}</strong>
              </p>
            </div>

            {assignTarget.managerName && (
              <div className="flex items-center gap-2 p-3 bg-info/10 rounded-lg text-sm text-info border border-info/30">
                <User className="h-4 w-4 shrink-0" />
                Quản lý hiện tại: <strong>{assignTarget.managerName}</strong>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Chọn tài khoản Quản lý Khoa *</label>
              {loadingManagers ? (
                <div className="text-sm text-muted-foreground py-4 text-center">Đang tải danh sách...</div>
              ) : deptManagers.length === 0 ? (
                <div className="text-sm text-warning-text bg-warning/15 border border-warning/30 rounded-lg p-3">
                  ⚠ Chưa có tài khoản nào có role <strong>Quản lý Khoa</strong>. Hãy tạo tài khoản với vai trò này trước.
                </div>
              ) : (
                <Select
                  value={selectedManagerId != null ? String(selectedManagerId) : '__none__'}
                  onValueChange={v => setSelectedManagerId(v === '__none__' ? null : Number(v))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="-- Chọn quản lý --" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">-- Chọn quản lý --</SelectItem>
                    {deptManagers.map(u => (
                      <SelectItem key={u.id} value={String(u.id)}>
                        {u.fullName} ({u.username || u.email})
                        {u.department ? ` — Hiện quản lý: ${u.department}` : ' — Chưa phân khoa'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <p className="text-xs text-muted-foreground">
                Chỉ hiển thị tài khoản có vai trò "Quản lý Khoa". Quản lý này sẽ chỉ thấy câu hỏi, đề thi và điểm của khoa mình.
              </p>
            </div>

            <div className="flex gap-3 justify-end pt-2 border-t">
              <Button variant="outline" onClick={() => setAssignTarget(null)} disabled={assigning}>Hủy</Button>
              <Button
                onClick={handleAssign}
                disabled={assigning || !selectedManagerId || deptManagers.length === 0}
              >
                {assigning ? 'Đang gán...' : 'Xác nhận gán'}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* ===== Table ===== */}
      {loading ? (
        <div className="space-y-2 rounded-xl border border-border overflow-hidden p-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : departments.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-border">
          <EmptyState icon={Building2} title="Chưa có khoa nào" />
        </div>
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã Khoa</TableHead>
                <TableHead>Tên Khoa</TableHead>
                <TableHead>Quản lý Khoa</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {departments.map(d => (
                <TableRow key={d.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-info shrink-0" />
                      <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded">{d.deptCode}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">{d.departmentName}</TableCell>
                  <TableCell>
                    {d.managerName ? (
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 text-success">
                          <User className="h-3.5 w-3.5" />
                          <span className="font-medium">{d.managerName}</span>
                        </div>
                        <button
                          onClick={() => openAssign(d)}
                          className="text-xs text-info hover:text-info/70 underline"
                          title="Thay đổi quản lý"
                        >
                          thay đổi
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => openAssign(d)}
                        className="flex items-center gap-1 text-xs text-warning-text border border-warning/30 bg-warning/10 hover:bg-warning/15 px-2 py-1 rounded-lg transition-colors"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Chưa có quản lý — Gán ngay
                      </button>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={d.status ? 'success' : 'neutral'}>
                      {d.status ? 'Hoạt động' : 'Vô hiệu'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 justify-end">
                      <Button variant="ghost" size="icon" title="Gán quản lý" onClick={() => openAssign(d)}>
                        <UserPlus className="h-4 w-4 text-info" />
                      </Button>
                      {d.managerName && (
                        <Button variant="ghost" size="icon" title="Xóa quản lý" onClick={() => handleRemoveManager(d)}>
                          <UserX className="h-4 w-4 text-warning" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" title="Sửa thông tin khoa" onClick={() => handleEdit(d)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="Xóa/Vô hiệu khoa" onClick={() => handleDelete(d.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 bg-card p-4 rounded-xl border border-border">
          <p className="text-sm text-muted-foreground">
            Trang {page} / {totalPages} · Tổng số {totalRecords} khoa/phòng
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => load(page - 1)}
              disabled={page <= 1 || loading}
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Trước
            </Button>
            <span className="text-sm font-medium w-8 text-center">{page}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => load(page + 1)}
              disabled={page >= totalPages || loading}
            >
              Sau
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* ===== Dialog Kết quả Import ===== */}
      <Dialog open={!!importResult} onOpenChange={(o) => !o && setImportResult(null)}>
        {importResult && (
          <DialogContent className="max-w-md p-0 gap-0 flex flex-col max-h-[90vh] overflow-hidden" hideClose>
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b shrink-0 bg-muted/50">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-success" />
                <DialogTitle className="text-lg font-semibold text-foreground">Kết quả nhập Khoa/Phòng</DialogTitle>
              </div>
              <DialogClose asChild>
                <Button variant="ghost" size="icon">
                  <X className="h-4 w-4" />
                </Button>
              </DialogClose>
            </div>

            {/* Content body */}
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              <Alert
                variant={importResult.failed === 0 ? 'success' : 'warning'}
                icon={importResult.failed === 0 ? <CheckCircle className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
              >
                <p className="text-sm font-semibold text-foreground mb-3">Thông tin import</p>
                <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                  <div className="bg-card rounded-lg p-3 text-center border border-success/20 shadow-sm">
                    <p className="text-2xl font-bold text-success">{importResult.success}</p>
                    <p className="text-xs font-medium text-muted-foreground mt-0.5">Thành công</p>
                  </div>
                  <div className="bg-card rounded-lg p-3 text-center border border-destructive/20 shadow-sm">
                    <p className="text-2xl font-bold text-destructive">{importResult.failed}</p>
                    <p className="text-xs font-medium text-muted-foreground mt-0.5">Thất bại/Bỏ qua</p>
                  </div>
                </div>

                {importResult.failed > 0 && importResult.errors.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    <p className="text-xs font-semibold text-destructive">Chi tiết lỗi các dòng thất bại:</p>
                    <div className="bg-card border border-destructive/20 rounded-lg p-2.5 max-h-48 overflow-y-auto space-y-1 shadow-inner">
                      {importResult.errors.map((e, i) => (
                        <div key={i} className="text-xs flex items-start gap-1.5 text-destructive py-0.5 border-b border-destructive/10 last:border-0 last:pb-0">
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-destructive mt-1.5 shrink-0" />
                          <span className="leading-relaxed">{e}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Alert>
            </div>

            {/* Footer */}
            <div className="flex justify-end p-4 border-t shrink-0 bg-muted/50">
              <Button onClick={() => setImportResult(null)}>Đóng</Button>
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* ✨ Import hint */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted rounded-lg px-4 py-2.5 border border-dashed border-border">
        <FileSpreadsheet className="h-4 w-4 shrink-0" />
        <span>
          Dùng <strong>Tải file mẫu</strong> để tải file mẫu Excel, sau đó chỉnh sửa và dùng <strong>Nhập từ Excel</strong> để nhập hàng loạt khoa/phòng.
        </span>
      </div>
    </div>
  )
}

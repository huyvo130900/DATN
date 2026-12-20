import { useEffect, useState } from 'react'
import { questionsApi } from '../api'
import type { LoaicauhoiDto } from '../types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Plus, Search, Layers, Edit, Trash2, RefreshCw } from 'lucide-react'
import { toast } from '@/lib/toast'
import { useConfirm } from '@/components/ui/confirm-dialog'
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
import { PageHeader } from '@/components/ui/page-header'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'

export function QuestionTypesPage() {
  const confirm = useConfirm()
  const [types, setTypes] = useState<LoaicauhoiDto[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)

  // Modal Form State
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editing, setEditing] = useState<LoaicauhoiDto | null>(null)
  const [form, setForm] = useState({ categoryName: '', description: '' })

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    try {
      const res = await questionsApi.getQuestionTypes()
      if (res.data.success) {
        setTypes(res.data.data || [])
      } else {
        toast.error(res.data.message || 'Không thể tải danh sách loại câu hỏi')
      }
    } catch {
      toast.error('Lỗi kết nối máy chủ khi tải danh sách')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.categoryName.trim()) {
      toast.error('Vui lòng nhập tên loại câu hỏi')
      return
    }

    setSubmitting(true)
    try {
      if (editing) {
        const res = await questionsApi.updateQuestionType(editing.id, {
          categoryName: form.categoryName.trim(),
          description: form.description.trim(),
        })
        if (res.data.success) {
          toast.success('Cập nhật loại câu hỏi thành công')
          setShowForm(false)
          setEditing(null)
          load()
        } else {
          toast.error(res.data.message || 'Cập nhật thất bại')
        }
      } else {
        const res = await questionsApi.createQuestionType({
          categoryName: form.categoryName.trim(),
          description: form.description.trim(),
        })
        if (res.data.success) {
          toast.success('Tạo loại câu hỏi thành công')
          setShowForm(false)
          setForm({ categoryName: '', description: '' })
          load()
        } else {
          toast.error(res.data.message || 'Tạo mới thất bại')
        }
      }
    } catch (err: any) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast.error(msg || 'Có lỗi xảy ra trong quá trình xử lý')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (t: LoaicauhoiDto) => {
    setEditing(t)
    setForm({ categoryName: t.categoryName || '', description: t.description || '' })
    setShowForm(true)
  }

  async function handleDelete(t: LoaicauhoiDto) {
    if (t.totalQuestions && t.totalQuestions > 0) {
      toast.error(`Không thể xóa loại câu hỏi "${t.categoryName}" đang có ${t.totalQuestions} câu hỏi`)
      return
    }

    const ok = await confirm({
      title: `Xóa loại câu hỏi "${t.categoryName}"?`,
      variant: 'destructive',
      confirmText: 'Xóa',
    })
    if (!ok) return

    try {
      const res = await questionsApi.deleteQuestionType(t.id)
      if (res.data.success) {
        toast.success('Xóa loại câu hỏi thành công')
        load()
      } else {
        toast.error(res.data.message || 'Xóa loại câu hỏi thất bại')
      }
    } catch (err: any) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast.error(msg || 'Không thể xóa loại câu hỏi này')
    }
  }

  // Local client side filtering for search
  const filteredTypes = types.filter(
    (t) =>
      t.categoryName?.toLowerCase().includes(search.toLowerCase()) ||
      t.description?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <PageHeader
        title="Quản lý Loại câu hỏi"
        description="Quản lý các loại câu hỏi trong hệ thống"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="h-4 w-4 mr-1" /> Làm mới
            </Button>
            <Button
              onClick={() => {
                setEditing(null)
                setForm({ categoryName: '', description: '' })
                setShowForm(true)
              }}
            >
              <Plus className="h-4 w-4 mr-2" /> Thêm Loại câu hỏi
            </Button>
          </>
        }
      />


      {/* Search Bar */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm kiếm loại câu hỏi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-2 rounded-xl border border-border overflow-hidden p-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : filteredTypes.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-border">
          <EmptyState icon={Layers} title="Chưa có loại câu hỏi nào" />
        </div>
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên loại câu hỏi</TableHead>
                <TableHead>Mô tả</TableHead>
                <TableHead className="text-center">Số câu hỏi</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTypes.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg text-primary shrink-0">
                        <Layers className="h-4 w-4" />
                      </div>
                      <span className="font-semibold text-foreground">{t.categoryName}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground max-w-md truncate" title={t.description || ''}>
                    {t.description || '—'}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="info">{t.totalQuestions ?? 0}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 justify-end">
                      <Button variant="ghost" size="icon" title="Sửa" onClick={() => handleEdit(t)}>
                        <Edit className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                      </Button>
                      <Button variant="ghost" size="icon" title="Xóa" onClick={() => handleDelete(t)}>
                        <Trash2 className="h-4 w-4 text-destructive hover:text-destructive/70" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Modal Form Overlay */}
      <Dialog open={showForm} onOpenChange={(o) => { if (!submitting) setShowForm(o) }}>
        <DialogContent className="max-w-md">
            <DialogTitle className="text-lg font-bold text-foreground">
              {editing ? 'Cập nhật Loại câu hỏi' : 'Thêm Loại câu hỏi mới'}
            </DialogTitle>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground">Tên loại câu hỏi *</label>
                <Input
                  value={form.categoryName}
                  onChange={(e) => setForm((f) => ({ ...f, categoryName: e.target.value }))}
                  placeholder="VD: Trắc nghiệm nhiều lựa chọn"
                  className="mt-1"
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Mô tả</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Mô tả chi tiết về loại câu hỏi..."
                  rows={3}
                  className="mt-1 flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                />
              </div>
              <div className="flex gap-3 justify-end pt-2 border-t">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)} disabled={submitting}>
                  Hủy
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Đang lưu...' : editing ? 'Cập nhật' : 'Tạo mới'}
                </Button>
              </div>
            </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

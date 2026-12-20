import { useEffect, useState } from 'react'
import { useAppDispatch, useAppSelector, useIsDeptManager } from '@/app/hooks'
import { fetchAllExams } from '../slice'
import { examsApi, examsApiExtended } from '../api'
import { ExamTable } from '../components/exam-table'
import { ExamFormDialog } from '../components/exam-form-dialog'
import { AssignUsersDialog } from '../components/assign-users-dialog'
import type { ExamPaperDto } from '../types'
import type { CreateExamFormData } from '../schemas'
import { Button } from '@/components/ui/button'
import { Plus, Search, RefreshCw, Building2 } from 'lucide-react'
import { GradingPage } from '@/features/grading/pages/grading-page'
import { departmentApi } from '@/features/departments/api'
import { ExamPreviewModal } from '../components/exam-preview-modal'
import { examCampaignApi } from '@/features/ky-thi/api'
import { toast } from '@/lib/toast'
import { useConfirm } from '@/components/ui/confirm-dialog'
import { PageHeader } from '@/components/ui/page-header'
import { Pill, PillGroup } from '@/components/ui/pill'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export function ExamsPage() {
  const dispatch = useAppDispatch()
  const confirm = useConfirm()
  const { exams, isLoading } = useAppSelector((state) => state.exams)
  const currentUser = useAppSelector((state) => state.auth.user)

  const isDeptManager = useIsDeptManager()
  const isAdmin = !isDeptManager
  const myKhoa = currentUser?.deptManagerDeptName || currentUser?.department || null

  const [formOpen, setFormOpen] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const [statsExam, setStatsExam] = useState<ExamPaperDto | null>(null)
  const [selectedExam, setSelectedExam] = useState<ExamPaperDto | null>(null)
  const [editingExam, setEditingExam] = useState<ExamPaperDto | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [previewExam, setPreviewExam] = useState<ExamPaperDto | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  // Admin: filter theo khoa (null = tất cả)
  const [khoaFilter, setKhoaFilter] = useState<string | null>(null)
  const [kyThiList, setKyThiList] = useState<{ id: number; tenKyThiText: string }[]>([])
  const [defaultKyThiId, setDefaultKyThiId] = useState<number | undefined>(() => {
    const saved = localStorage.getItem('bantayvang_last_kythi_id')
    return saved ? Number(saved) : undefined
  })

  useEffect(() => {
    dispatch(fetchAllExams())
    async function loadKyThis() {
      try {
        const res = await examCampaignApi.getAll()
        if (res.data.success && res.data.data) {
          const list = res.data.data.map(k => ({
            id: k.id,
            tenKyThiText: k.campaignName || ''
          }))
          setKyThiList(list)
        }
      } catch {
        // silent
      }
    }
    loadKyThis()
  }, [dispatch])

  async function handleCreateExam(data: CreateExamFormData) {
    setSubmitting(true)
    try {
      const dto = {
        examPaperCode: data.examPaperCode,
        examPaperName: data.examPaperName,
        durationMinutes: data.durationMinutes ?? 60,
        startTime: data.startTime ? data.startTime : undefined,
        status: data.status,
        department: isDeptManager && myKhoa ? myKhoa : data.department,
        randomQuestionCount: data.randomQuestionCount,
        questionIds: data.questionIds ?? [],
        examCampaignId: data.examCampaignId,
        minPassQuestions: data.minPassQuestions ?? null,
      }
      
      const res = editingExam 
        ? await examsApi.update(editingExam.id, dto)
        : await examsApi.create(dto)
        
      if (res.data.success) {
        if (data.examCampaignId) {
          setDefaultKyThiId(data.examCampaignId)
          localStorage.setItem('bantayvang_last_kythi_id', String(data.examCampaignId))
        }
        setFormOpen(false)
        setEditingExam(null)
        dispatch(fetchAllExams())
        toast.success(editingExam ? 'Cập nhật đề thi thành công' : 'Tạo đề thi thành công')
      } else {
        toast.error(res.data.message || (editingExam ? 'Cập nhật thất bại' : 'Tạo đề thi thất bại'))
      }
    } catch (err: any) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Có lỗi xảy ra'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditExam = (exam: ExamPaperDto) => {
    setEditingExam(exam)
    setFormOpen(true)
  }

  async function handleToggleStatus(exam: ExamPaperDto) {
    const isActive = exam.status === 'Active'
    const newStatus = isActive ? 'Inactive' : 'Active'
    const label = isActive ? 'Tắt' : 'Bật'
    const ok = await confirm({ title: `${label} đề thi "${exam.examPaperName}"?` })
    if (!ok) return
    try {
      await examsApiExtended.updateStatus(exam.id, newStatus)
      dispatch(fetchAllExams())
      toast.success(`Đã ${label.toLowerCase()} đề thi "${exam.examPaperName}"`)
    } catch {
      toast.error('Không thể thay đổi trạng thái đề thi')
    }
  }

  async function handleToggleCongBo(exam: ExamPaperDto) {
    const newVal = !exam.isResultPublished
    try {
      await departmentApi.toggleExamVisibility(exam.id, { isResultPublished: newVal })
      dispatch(fetchAllExams())
      toast.success(newVal ? `Đã bật công bố điểm cho "${exam.examPaperName}"` : `Đã tắt công bố điểm cho "${exam.examPaperName}"`)
    } catch {
      toast.error('Không thể cập nhật trạng thái công bố')
    }
  }

  async function handleDelete(exam: ExamPaperDto) {
    const ok = await confirm({
      title: `Xóa đề thi "${exam.examPaperName}"?`,
      description: 'Hành động này không thể hoàn tác.',
      variant: 'destructive',
      confirmText: 'Xóa',
    })
    if (!ok) return
    try {
      await examsApiExtended.delete(exam.id)
      dispatch(fetchAllExams())
      toast.success('Đã xóa đề thi')
    } catch {
      toast.error('Không thể xóa đề thi này')
    }
  }

  const handleViewAssignments = (exam: ExamPaperDto) => {
    setSelectedExam(exam)
    setAssignOpen(true)
  }

  async function handleAssignUsers(examId: number, userIds: number[], note?: string) {
    setSubmitting(true)
    try {
      const res = await examsApi.assignUsers({ examId, userIds, note })
      if (res.data.success) {
        setAssignOpen(false)
        toast.success(`Đã phân công ${res.data.data ?? userIds.length} thí sinh`)
      } else {
        toast.error(res.data.message || 'Phân công thất bại')
      }
    } catch {
      toast.error('Có lỗi khi phân công thí sinh')
    } finally {
      setSubmitting(false)
    }
  }

  // Lấy danh sách khoa duy nhất từ dữ liệu thực tế
  const khoaList = Array.from(
    new Set(exams.map((e) => e.department).filter(Boolean) as string[])
  ).sort()
  // Có đề thi chưa gán khoa không?
  const hasUnassigned = exams.some(e => !e.department)

  // Scope đề thi theo role
  const scopedExams = isDeptManager && myKhoa
    ? exams.filter((e) => e.department === myKhoa)
    : exams

  // Filter theo khoa (chỉ admin dùng)
  const khoaFilteredExams = isAdmin && khoaFilter
    ? khoaFilter === '__unassigned__'
      ? scopedExams.filter((e) => !e.department)
      : scopedExams.filter((e) => e.department === khoaFilter)
    : scopedExams

  // Filter theo tên/mã + trạng thái
  const filtered = khoaFilteredExams.filter((e) => {
    const matchSearch =
      !search ||
      e.examPaperName?.toLowerCase().includes(search.toLowerCase()) ||
      e.examPaperCode?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || e.status === statusFilter
    return matchSearch && matchStatus
  })

  const countByStatus = (s: string) => khoaFilteredExams.filter((e) => e.status === s).length

  if (statsExam) {
    return (
      <div>
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => setStatsExam(null)}
            className="text-sm text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
          >
            ← Quay lại danh sách
          </button>
          <span className="text-muted-foreground">|</span>
          <h1 className="text-xl font-bold text-foreground">Kết quả: {statsExam.examPaperName}</h1>
        </div>
        <GradingPage preselectedExamId={statsExam.id} />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        className="mb-6"
        title="Quản lý đề thi"
        description={
          isDeptManager && myKhoa && (
            <span className="text-info">
              📋 Khoa: <strong>{myKhoa}</strong> — Chỉ hiển thị đề thi của khoa bạn
            </span>
          )
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => dispatch(fetchAllExams())}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Làm mới
            </Button>
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Tạo đề thi
            </Button>
          </>
        }
      />

      {/* ===== ADMIN: Tab lọc theo Khoa ===== */}
      {isAdmin && khoaList.length > 0 && (
        <PillGroup className="mb-4">
          <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
          <Pill active={khoaFilter === null} onClick={() => setKhoaFilter(null)}>
            Tất cả ({scopedExams.length})
          </Pill>
          {khoaList.map((khoa) => {
            const count = scopedExams.filter((e) => e.department === khoa).length
            return (
              <Pill key={khoa} active={khoaFilter === khoa} onClick={() => setKhoaFilter(khoa)}>
                {khoa} ({count})
              </Pill>
            )
          })}
          {hasUnassigned && (
            <Pill active={khoaFilter === '__unassigned__'} onClick={() => setKhoaFilter('__unassigned__')}>
              Chưa gán khoa ({scopedExams.filter(e => !e.department).length})
            </Pill>
          )}
        </PillGroup>
      )}

      {/* Search + Status filter */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Tìm kiếm theo tên hoặc mã đề..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-input bg-background rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-auto"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả ({khoaFilteredExams.length})</SelectItem>
            <SelectItem value="Active">Đang mở ({countByStatus('Active')})</SelectItem>
            <SelectItem value="Inactive">Đã tắt ({countByStatus('Inactive')})</SelectItem>
            <SelectItem value="Draft">Nháp ({countByStatus('Draft')})</SelectItem>
            <SelectItem value="Completed">Hoàn thành ({countByStatus('Completed')})</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Stats summary */}
      {!isLoading && khoaFilteredExams.length > 0 && (
        <div className="flex gap-4 mb-4 text-sm text-muted-foreground">
          <span>{khoaFilteredExams.length} đề thi</span>
          <span>·</span>
          <span className="text-success">{countByStatus('Active')} đang mở</span>
          <span>·</span>
          <span>{countByStatus('Inactive')} đã tắt</span>
          <span>·</span>
          <span>{countByStatus('Draft')} nháp</span>
        </div>
      )}

      <ExamTable
        exams={filtered}
        isLoading={isLoading}
        showKhoa={isAdmin && khoaFilter === null}
        onViewAssignments={handleViewAssignments}
        onEdit={handleEditExam}
        onToggleStatus={handleToggleStatus}
        onToggleCongBo={handleToggleCongBo}
        onDelete={handleDelete}
        onViewStats={(exam) => setStatsExam(exam)}
        onPreview={(exam) => setPreviewExam(exam)}
      />

      <ExamPreviewModal exam={previewExam} onClose={() => setPreviewExam(null)} />

      <ExamFormDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditingExam(null)
        }}
        onSubmit={handleCreateExam}
        isLoading={submitting}
        lockedKhoa={isDeptManager && myKhoa ? myKhoa : undefined}
        kyThiList={kyThiList}
        defaultKyThiId={defaultKyThiId}
        initialData={editingExam || undefined}
      />

      <AssignUsersDialog
        open={assignOpen}
        exam={selectedExam}
        onClose={() => setAssignOpen(false)}
        onSubmit={handleAssignUsers}
        isLoading={submitting}
      />
    </div>
  )
}

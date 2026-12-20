import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { examCampaignApi } from '../api'
import { KyThiTable } from '../components/ky-thi-table'
import { KyThiFormDialog } from '../components/ky-thi-form-dialog'
import { GenerateExamsDialog } from '../components/generate-exams-dialog'
import { EligibilityDialog } from '../components/eligibility-dialog'
import type { ExamCampaignDto, CreateKyThiDto } from '../types'
import { STATUS_OPTIONS } from '../constants'
import type { CreateKyThiFormData } from '../schemas'
import { Button } from '@/components/ui/button'
import { Plus, ArrowLeft, RefreshCw, Building2, Sparkles, Search, Users } from 'lucide-react'
import { useAppDispatch, useAppSelector, useIsDeptManager } from '@/app/hooks'
import { fetchActiveExams } from '@/features/exams/slice'
import { toast } from '@/lib/toast'
import { useConfirm } from '@/components/ui/confirm-dialog'
import { PageHeader } from '@/components/ui/page-header'
import { Pill, PillGroup } from '@/components/ui/pill'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

// Imports from exams feature
import { ExamTable } from '@/features/exams/components/exam-table'
import { ExamFormDialog } from '@/features/exams/components/exam-form-dialog'
import { AssignUsersDialog } from '@/features/exams/components/assign-users-dialog'
import { ExamPreviewModal } from '@/features/exams/components/exam-preview-modal'
import { examsApi, examsApiExtended } from '@/features/exams/api'
import { departmentApi } from '@/features/departments/api'
import type { ExamPaperDto } from '@/features/exams/types'
import type { CreateExamFormData } from '@/features/exams/schemas'
import { GradingPage } from '@/features/grading/pages/grading-page'


export function KyThiPage() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const confirm = useConfirm()
  const currentUser = useAppSelector((state) => state.auth.user)

  const isDeptManager = useIsDeptManager()
  const isAdmin = !isDeptManager
  const myKhoa = currentUser?.deptManagerDeptName || currentUser?.department || null

  const [examCampaigns, setExamCampaigns] = useState<ExamCampaignDto[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingKyThi, setEditingKyThi] = useState<ExamCampaignDto | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [filterStatus, setFilterStatus] = useState<string>('')
  const [khoaFilter, setKhoaFilter] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [examSearchQuery, setExamSearchQuery] = useState('')


  // Detail view state
  // BUG FIX: derive from examCampaigns by id instead of holding a separate copy of the object -
  // editing/changing status of the campaign used to refresh `examCampaigns` but leave this stale,
  // so the open detail view kept showing the old name/status until the user left and re-entered.
  const [selectedKyThiId, setSelectedKyThiId] = useState<number | null>(null)
  const selectedKyThi = selectedKyThiId != null ? examCampaigns.find((k) => k.id === selectedKyThiId) ?? null : null
  const [exams, setExams] = useState<ExamPaperDto[]>([])
  const [loadingExams, setLoadingExams] = useState(false)
  const [examFormOpen, setExamFormOpen] = useState(false)

  // Dialog states for Exam operations
  const [assignOpen, setAssignOpen] = useState(false)
  const [selectedExam, setSelectedExam] = useState<ExamPaperDto | null>(null)
  const [previewExam, setPreviewExam] = useState<ExamPaperDto | null>(null)
  const [generateExamsOpen, setGenerateExamsOpen] = useState(false)
  const [eligibilityOpen, setEligibilityOpen] = useState(false)
  const [statsExam, setStatsExam] = useState<ExamPaperDto | null>(null)

  useEffect(() => {
    loadKyThis()
    dispatch(fetchActiveExams())
  }, [dispatch]) // eslint-disable-line react-hooks/exhaustive-deps

  // BUG FIX: used to pass filterStatus to the API (server-side filter). If an admin opened a
  // campaign's detail view and changed ITS status to something that no longer matched the active
  // filter, the refetch would drop it out of examCampaigns entirely - since selectedKyThi is
  // derived from examCampaigns, the detail view would vanish and silently bounce back to the list.
  // Fetching everything once and filtering status client-side (like khoaFilter/searchQuery already
  // do below) keeps the open campaign present regardless of the filter.
  async function loadKyThis() {
    setIsLoading(true)
    try {
      const response = await examCampaignApi.getAll()
      if (response.data.success && response.data.data) {
        setExamCampaigns(response.data.data)
      }
    } catch {
      // silent
    } finally {
      setIsLoading(false)
    }
  }

  async function loadExamsForKyThi(examCampaignId: number) {
    setLoadingExams(true)
    try {
      const res = await examsApiExtended.getAll()
      if (res.data.success && res.data.data) {
        // Lọc các đề thi có ExamCampaignId khớp với kỳ thi hiện tại
        const filtered = res.data.data.filter((e) => e.examCampaignId === examCampaignId)
        setExams(filtered)
      }
    } catch {
      // silent
    } finally {
      setLoadingExams(false)
    }
  }

  // ---- KY THI CRUD ----
  const handleOpenCreate = () => { setEditingKyThi(null); setFormOpen(true) }
  const handleOpenEdit = (examCampaign: ExamCampaignDto) => { setEditingKyThi(examCampaign); setFormOpen(true) }

  async function handleSubmitKyThi(data: CreateKyThiFormData) {
    setSubmitting(true)
    try {
      const formattedData = {
        ...data,
        startTime: data.startTime ? new Date(data.startTime).toISOString() : null,
        endTime: data.endTime ? new Date(data.endTime).toISOString() : null,
      }
      if (editingKyThi) {
        const updateData: any = isDeptManager
          ? { ...formattedData, departmentIds: currentUser?.deptManagerDeptId ? [currentUser.deptManagerDeptId] : [], status: editingKyThi.status || 'DangChuanBi' }
          : { ...formattedData, status: editingKyThi.status || 'DangChuanBi' }
        await examCampaignApi.update(editingKyThi.id, updateData)
      } else {
        const createData: CreateKyThiDto = isDeptManager
          ? { ...formattedData, departmentIds: currentUser?.deptManagerDeptId ? [currentUser.deptManagerDeptId] : [] }
          : formattedData
        await examCampaignApi.create(createData)
      }
      setFormOpen(false)
      setEditingKyThi(null)
      loadKyThis()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Có lỗi khi lưu kỳ thi')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDeleteKyThi(examCampaign: ExamCampaignDto) {
    const ok = await confirm({
      title: `Xóa kỳ thi "${examCampaign.campaignName}"?`,
      description: 'Tất cả đề thi bên trong cũng sẽ bị ảnh hưởng.',
      variant: 'destructive',
      confirmText: 'Xóa',
    })
    if (!ok) return
    try {
      await examCampaignApi.delete(examCampaign.id)
      loadKyThis()
      if (selectedKyThiId === examCampaign.id) setSelectedKyThiId(null)
    } catch {
      toast.error('Không thể xóa kỳ thi này')
    }
  }

  async function handleChangeStatus(examCampaign: ExamCampaignDto, newStatus: string) {
    try {
      await examCampaignApi.updateStatus(examCampaign.id, newStatus)
      loadKyThis()
    } catch {
      toast.error('Không thể đổi trạng thái')
    }
  }

  const handleViewKyThi = (examCampaign: ExamCampaignDto) => {
    setSelectedKyThiId(examCampaign.id)
    loadExamsForKyThi(examCampaign.id)
  }

  // ---- EXAM CRUD & HANDLERS ----
  async function handleToggleStatus(exam: ExamPaperDto) {
    const isActive = exam.status === 'Active'
    const newStatus = isActive ? 'Inactive' : 'Active'
    const label = isActive ? 'Tắt' : 'Bật'
    const ok = await confirm({ title: `${label} đề thi "${exam.examPaperName}"?` })
    if (!ok) return
    try {
      await examsApiExtended.updateStatus(exam.id, newStatus)
      if (selectedKyThi) loadExamsForKyThi(selectedKyThi.id)
    } catch {
      toast.error('Không thể thay đổi trạng thái đề thi')
    }
  }

  async function handleToggleCongBo(exam: ExamPaperDto) {
    const newVal = !exam.isResultPublished
    try {
      await departmentApi.toggleExamVisibility(exam.id, { isResultPublished: newVal })
      if (selectedKyThi) loadExamsForKyThi(selectedKyThi.id)
    } catch {
      toast.error('Không thể cập nhật trạng thái công bố')
    }
  }

  async function handleDeleteExam(exam: ExamPaperDto) {
    const ok = await confirm({
      title: `Xóa đề thi "${exam.examPaperName}"?`,
      description: 'Hành động này không thể hoàn tác.',
      variant: 'destructive',
      confirmText: 'Xóa',
    })
    if (!ok) return
    try {
      await examsApiExtended.delete(exam.id)
      if (selectedKyThi) loadExamsForKyThi(selectedKyThi.id)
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

  async function handleCreateExamSubmit(data: CreateExamFormData) {
    setSubmitting(true)
    try {
      const createDto = {
        examPaperCode: data.examPaperCode,
        examPaperName: data.examPaperName,
        durationMinutes: data.durationMinutes ?? 60,
        startTime: data.startTime ? data.startTime : undefined,
        status: data.status,
        department: isDeptManager && myKhoa ? myKhoa : data.department,
        randomQuestionCount: data.randomQuestionCount,
        questionIds: data.questionIds ?? [],
        examCampaignId: selectedKyThi?.id,
        minPassQuestions: data.minPassQuestions ?? null,
      }
      const res = await examsApi.create(createDto)
      if (res.data.success) {
        setExamFormOpen(false)
        if (selectedKyThi) loadExamsForKyThi(selectedKyThi.id)
        toast.success('Tạo đề thi thành công')
      } else {
        toast.error(res.data.message || 'Tạo đề thi thất bại')
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Có lỗi xảy ra')
    } finally {
      setSubmitting(false)
    }
  }

  // Lọc theo trạng thái (client-side - xem BUG FIX ở loadKyThis phía trên)
  const statusFilteredKyThis = filterStatus
    ? examCampaigns.filter((k) => k.status === filterStatus)
    : examCampaigns

  // Scope: DeptManager chỉ thấy kỳ thi có khoa mình quản lý trong danh sách khoa của kỳ thi
  // (1 kỳ thi giờ có thể gán cho 1-n khoa qua departmentIds thay vì đúng 1 khoa)
  const scopedKyThis = isDeptManager && currentUser?.deptManagerDeptId
    ? statusFilteredKyThis.filter((k) => k.departmentIds.includes(currentUser.deptManagerDeptId!))
    : statusFilteredKyThis

  // Danh sách khoa duy nhất cho tab admin
  const khoaList = isAdmin
    ? Array.from(new Set(examCampaigns.flatMap((k) => k.departmentNames))).sort()
    : []

  // Áp filter khoa (admin)
  const khoaFiltered = isAdmin && khoaFilter
    ? scopedKyThis.filter((k) => k.departmentNames.includes(khoaFilter))
    : scopedKyThis

  const finalFilteredKyThis = khoaFiltered.filter(k => 
    !searchQuery.trim() ||
    k.campaignName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    k.campaignCode?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredExams = exams.filter(e => 
    !examSearchQuery.trim() ||
    e.examPaperName?.toLowerCase().includes(examSearchQuery.toLowerCase()) ||
    e.examPaperCode?.toLowerCase().includes(examSearchQuery.toLowerCase())
  )


  // ---- DETAIL VIEW ----
  if (selectedKyThi) {
    if (statsExam) {
      return (
        <div>
          <div className="flex items-center gap-3 mb-6">
            <Button variant="ghost" size="sm" onClick={() => setStatsExam(null)} className="gap-1">
              <ArrowLeft className="h-4 w-4" />
              Quay lại kỳ thi
            </Button>
            <span className="text-muted-foreground">›</span>
            <div>
              <h1 className="text-xl font-bold text-foreground">Thống kê kết quả: {statsExam.examPaperName}</h1>
              <p className="text-sm text-muted-foreground">Mã đề: {statsExam.examPaperCode}</p>
            </div>
          </div>
          <GradingPage preselectedExamId={statsExam.id} />
        </div>
      )
    }

    return (
      <div>
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="sm" onClick={() => { setSelectedKyThiId(null); setStatsExam(null); }} className="gap-1">
            <ArrowLeft className="h-4 w-4" />
            Danh sách kỳ thi
          </Button>
          <span className="text-muted-foreground">›</span>
          <div>
            <h1 className="text-xl font-bold text-foreground">{selectedKyThi.campaignName}</h1>
            <p className="text-sm text-muted-foreground">
              {selectedKyThi.campaignCode} • {selectedKyThi.accessMode === 'AssignedList'
                ? 'Danh sách chỉ định'
                : `Khoa: ${selectedKyThi.departmentNames.length > 0 ? selectedKyThi.departmentNames.join(', ') : 'Tất cả các khoa'}`}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Select
              value={selectedKyThi.status || STATUS_OPTIONS[0].value}
              onValueChange={(v) => handleChangeStatus(selectedKyThi, v)}
            >
              <SelectTrigger className="h-8 w-auto text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={() => handleOpenEdit(selectedKyThi)}>
              Sửa kỳ thi
            </Button>
          </div>
        </div>

        {/* Exams list & Management */}
        <Card className="p-0 overflow-hidden mb-6">
          <div className="flex items-center justify-between p-5 border-b border-border bg-muted/40">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                📋 Danh sách đề thi
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">Quản lý các đề thi trực thuộc kỳ thi này</p>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => loadExamsForKyThi(selectedKyThi.id)} className="h-9 gap-1">
                <RefreshCw className="h-3.5 w-3.5" />
                Làm mới
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEligibilityOpen(true)} className="h-9 gap-1">
                <Users className="h-3.5 w-3.5" />
                Ai được thi
              </Button>
              <Button size="sm" variant="outline" onClick={() => setGenerateExamsOpen(true)} className="h-9 gap-1 text-info border-info/30 hover:bg-info/10">
                <Sparkles className="h-3.5 w-3.5" />
                Sinh đề ngẫu nhiên
              </Button>
              <Button size="sm" onClick={() => setExamFormOpen(true)} className="h-9 gap-1">
                <Plus className="h-3.5 w-3.5" />
                Tạo đề thủ công
              </Button>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className="relative max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Tìm đề thi..."
                value={examSearchQuery}
                onChange={(e) => setExamSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-input rounded-lg text-sm placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all bg-background"
              />
            </div>
            <ExamTable
              exams={filteredExams}
              isLoading={loadingExams}
              showKhoa={false}
              onViewAssignments={handleViewAssignments}
              onToggleStatus={handleToggleStatus}
              onToggleCongBo={handleToggleCongBo}
              onDelete={handleDeleteExam}
              onPreview={(exam) => setPreviewExam(exam)}
              onViewStats={(exam) => setStatsExam(exam)}
            />
          </div>

        </Card>

        <KyThiFormDialog
          key={editingKyThi?.id ?? 'new'}
          open={formOpen}
          examCampaign={editingKyThi}
          onClose={() => { setFormOpen(false); setEditingKyThi(null) }}
          onSubmit={handleSubmitKyThi}
          isLoading={submitting}
        />

        <EligibilityDialog
          open={eligibilityOpen}
          examCampaign={selectedKyThi}
          onClose={() => setEligibilityOpen(false)}
        />

        <GenerateExamsDialog
          open={generateExamsOpen}
          examCampaign={selectedKyThi}
          onClose={() => setGenerateExamsOpen(false)}
          onSuccess={(msg) => {
            toast.success(msg)
            loadExamsForKyThi(selectedKyThi.id)
            loadKyThis()
          }}
        />

        <ExamFormDialog
          open={examFormOpen}
          onClose={() => setExamFormOpen(false)}
          onSubmit={handleCreateExamSubmit}
          isLoading={submitting}
          lockedKhoa={isDeptManager && myKhoa ? myKhoa : undefined}
          kyThiList={[{ id: selectedKyThi.id, tenKyThiText: selectedKyThi.campaignName || '' }]}
          defaultKyThiId={selectedKyThi.id}
        />

        <AssignUsersDialog
          open={assignOpen}
          exam={selectedExam}
          onClose={() => setAssignOpen(false)}
          onSubmit={handleAssignUsers}
          isLoading={submitting}
        />

        <ExamPreviewModal exam={previewExam} onClose={() => setPreviewExam(null)} />
      </div>
    )
  }

  // ---- LIST VIEW ----
  return (
    <div>
      <PageHeader
        title="Kỳ thi"
        className="mb-6"
        description={
          isDeptManager && myKhoa && (
            <span className="text-info">
              🏆 Khoa: <strong>{myKhoa}</strong> — Chỉ hiển thị kỳ thi của khoa bạn
            </span>
          )
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={loadKyThis}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Làm mới
            </Button>
            <Button onClick={handleOpenCreate}>
              <Plus className="h-4 w-4 mr-1" />
              Tạo kỳ thi
            </Button>
          </>
        }
      />

      {/* ===== ADMIN: Tab lọc theo Khoa ===== */}
      {isAdmin && khoaList.length > 0 && (
        <PillGroup className="mb-4">
          <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
          <Pill active={khoaFilter === null} onClick={() => setKhoaFilter(null)}>
            Tất cả ({scopedKyThis.length})
          </Pill>
          {khoaList.map((khoa) => {
            // BUG FIX: tab badge count still compared organizedBy (free-text) while the tabs
            // themselves and khoaFiltered were already migrated to departmentNames - a multi-
            // department campaign matched by the filter (kt.departmentNames.includes) showed
            // a wrong (usually 0) count next to the tab that lists it.
            const count = scopedKyThis.filter((k) => k.departmentNames.includes(khoa)).length
            return (
              <Pill key={khoa} active={khoaFilter === khoa} onClick={() => setKhoaFilter(khoa)}>
                {khoa} ({count})
              </Pill>
            )
          })}
        </PillGroup>
      )}

      {/* Filter trạng thái & Tìm kiếm */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Tìm kiếm kỳ thi..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-input rounded-lg text-sm placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all bg-background"
          />
        </div>

        <label className="text-sm text-muted-foreground">Lọc trạng thái:</label>
        <Select
          value={filterStatus || '__all__'}
          onValueChange={(v) => setFilterStatus(v === '__all__' ? '' : v)}
        >
          <SelectTrigger className="h-9 w-auto text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả</SelectItem>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">{finalFilteredKyThis.length} kỳ thi</span>
      </div>

      <KyThiTable
        examCampaigns={finalFilteredKyThis}
        isLoading={isLoading}
        showKhoa={isAdmin && khoaFilter === null}
        onView={handleViewKyThi}
        onEdit={handleOpenEdit}
        onDelete={handleDeleteKyThi}
        onChangeStatus={handleChangeStatus}
        onMonitor={(k) => navigate(`${isAdmin ? '/admin' : '/dept-manager'}/ky-thi/${k.id}/monitor`)}
      />

      <KyThiFormDialog
        key={editingKyThi?.id ?? 'new'}
        open={formOpen}
        examCampaign={editingKyThi}
        onClose={() => { setFormOpen(false); setEditingKyThi(null) }}
        onSubmit={handleSubmitKyThi}
        isLoading={submitting}
      />
    </div>
  )
}

import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector, useIsDeptManager } from '@/app/hooks'
import { fetchActiveExams } from '@/features/exams/slice'
import { gradingApi } from '../api'
import { ExamResultsTable } from '../components/exam-results-table'
import { ResultDetailDialog } from '../components/result-detail-dialog'
import { PendingEssayTable } from '../components/pending-essay-table'
import type { ExamResultDetailDto, PendingEssayDto } from '../types'
import { Button } from '@/components/ui/button'
import { Download, RefreshCw, Eye, EyeOff, Building2, CalendarDays, PenLine } from 'lucide-react'
import { departmentApi } from '@/features/departments/api'
import { examCampaignApi } from '@/features/ky-thi/api'
import type { ExamCampaignDto } from '@/features/ky-thi/types'
import { toast } from '@/lib/toast'
import { useConfirm } from '@/components/ui/confirm-dialog'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { PageHeader } from '@/components/ui/page-header'
import { Badge } from '@/components/ui/badge'
import { Pill, PillGroup } from '@/components/ui/pill'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export function GradingPage({ preselectedExamId }: { preselectedExamId?: number }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const { exams } = useAppSelector((state) => state.exams)
  const currentUser = useAppSelector((state) => state.auth.user)
  const isDeptManager = useIsDeptManager()
  const myKhoa = currentUser?.deptManagerDeptName || currentUser?.department || null

  const [selectedKhoa, setSelectedKhoa] = useState<string | null>(isDeptManager && myKhoa ? myKhoa : null)
  const [kyThiList, setKyThiList] = useState<ExamCampaignDto[]>([])
  const [selectedExamCampaignId, setSelectedKyThiId] = useState<number | null>(null)
  
  const [results, setResults] = useState<ExamResultDetailDto[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [detailexamSubmissionId, setDetailexamSubmissionId] = useState<number | null>(null)

  const [togglingVisibility, setTogglingVisibility] = useState(false)

  // Pending essay state
  const [activeTab, setActiveTab] = useState<'results' | 'pending-essay'>('results')
  const [pendingEssayFilter, setPendingEssayFilter] = useState<'ungraded' | 'graded'>('ungraded')
  const [pendingEssays, setPendingEssays] = useState<PendingEssayDto[]>([])
  const [pendingLoading, setPendingLoading] = useState(false)

  async function loadPendingEssay(isGraded: boolean = pendingEssayFilter === 'graded') {
    setPendingLoading(true)
    try {
      const res = await gradingApi.getPendingEssay(isGraded)
      if (res.data.success && res.data.data) {
        setPendingEssays(res.data.data)
      }
    } catch { /* silent */ } finally {
      setPendingLoading(false)
    }
  }

  // Load ExamCampaign list
  async function loadKyThiList() {
    try {
      const response = await examCampaignApi.getAll()
      if (response.data.success && response.data.data) {
        setKyThiList(response.data.data)
      }
    } catch { /* silent */ }
  }

  useEffect(() => {
    dispatch(fetchActiveExams())
    loadKyThiList()
    loadPendingEssay()
  }, [dispatch])

  // Sync selectedExamCampaignId from preselectedExamId if provided
  useEffect(() => {
    if (preselectedExamId && exams.length > 0) {
      const exam = exams.find(e => e.id === preselectedExamId)
      if (exam?.examCampaignId) {
        setSelectedKyThiId(exam.examCampaignId)
      }
    }
  }, [preselectedExamId, exams])

  // Fetch results when selectedExamCampaignId changes
  useEffect(() => {
    if (selectedExamCampaignId) {
      loadKyThiResults(selectedExamCampaignId)
    } else {
      setResults([])
    }
  }, [selectedExamCampaignId])

  async function loadKyThiResults(examCampaignId: number) {
    setIsLoading(true)
    try {
      const response = await gradingApi.getByKyThi(examCampaignId)
      if (response.data.success && response.data.data) {
        setResults(response.data.data)
      }
    } catch { /* silent */ } finally {
      setIsLoading(false)
    }
  }

  // Departments list from ExamCampaign (1 kỳ thi giờ có thể gán cho 1-n khoa)
  const khoaList = Array.from(new Set(kyThiList.flatMap(k => k.departmentNames.length > 0 ? k.departmentNames : (k.organizedBy ? [k.organizedBy] : [])))).sort()
  const hasUnassigned = kyThiList.some(k => k.departmentNames.length === 0 && !k.organizedBy)

  // Filter ExamCampaign list by department
  const scopedKyThis = isDeptManager && myKhoa
    ? kyThiList.filter(k => k.departmentNames.includes(myKhoa) || k.organizedBy === myKhoa)
    : selectedKhoa === '__unassigned__'
      ? kyThiList.filter(k => k.departmentNames.length === 0 && !k.organizedBy)
      : selectedKhoa
        ? kyThiList.filter(k => k.departmentNames.includes(selectedKhoa) || k.organizedBy === selectedKhoa)
        : kyThiList

  // All exams associated with the selected ExamCampaign
  const examsInSelectedKyThi = useMemo(() => {
    if (!selectedExamCampaignId) return []
    return exams.filter(e => e.examCampaignId === selectedExamCampaignId)
  }, [selectedExamCampaignId, exams])

  // Submissions grouped by examId
  const resultsByExam = useMemo(() => {
    const groups: Record<number, ExamResultDetailDto[]> = {}
    results.forEach(r => {
      if (r.examId) {
        if (!groups[r.examId]) groups[r.examId] = []
        groups[r.examId].push(r)
      }
    })
    return groups
  }, [results])

  // Determine if the entire Kỳ thi is published (all associated exams are published)
  const isAllPublished = useMemo(() => {
    if (examsInSelectedKyThi.length === 0) return false
    return examsInSelectedKyThi.every(e => e.isResultPublished)
  }, [examsInSelectedKyThi])

  // Toggle publishing grades for the entire ExamCampaign
  async function handleToggleKyThiVisibility() {
    if (!selectedExamCampaignId || examsInSelectedKyThi.length === 0) return
    setTogglingVisibility(true)
    const nextState = !isAllPublished
    try {
      // Toggle visibility for each exam paper belonging to this ExamCampaign
      await Promise.all(
        examsInSelectedKyThi.map(async (exam) => {
          if (exam.isResultPublished !== nextState) {
            await departmentApi.toggleExamVisibility(exam.id, { isResultPublished: nextState })
          }
        })
      )
      // Reload results and sync exams
      await Promise.all([
        loadKyThiResults(selectedExamCampaignId),
        dispatch(fetchActiveExams())
      ])
      toast.success(nextState ? 'Đã bật công bố điểm cho toàn bộ kỳ thi' : 'Đã tắt công bố điểm cho toàn bộ kỳ thi')
    } catch (err) {
      const msg = (err as any)?.response?.data?.message || 'Không thể công bố điểm'
      toast.error(msg)
    } finally {
      setTogglingVisibility(false)
    }
  }

  async function handleRegrade(examSubmissionId: number) {
    const ok = await confirm({ title: 'Chấm lại bài thi này?' })
    if (!ok) return
    try {
      await gradingApi.regrade(examSubmissionId)
      if (selectedExamCampaignId) {
        loadKyThiResults(selectedExamCampaignId)
      }
    } catch { /* silent */ }
  }


  async function handleExportResults(examId: number, examPaperName: string) {
    try {
      const response = await gradingApi.exportResults(examId)
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.download = `KetQua_${examPaperName}_${new Date().toLocaleDateString('vi-VN').replace(/\//g, '-')}.xlsx`
      link.click()
      window.URL.revokeObjectURL(url)
    } catch { /* silent */ }
  }


  return (
    <div className="space-y-6">
      <PageHeader title="Kết quả & Chấm điểm" className="mb-2" />

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => {
          setActiveTab(v as 'results' | 'pending-essay')
          if (v === 'pending-essay') loadPendingEssay()
        }}
      >
        <TabsList className="h-auto w-full flex-wrap sm:h-10 sm:w-fit sm:flex-nowrap">
          <TabsTrigger value="results" className="flex-1 whitespace-normal text-center sm:flex-none sm:whitespace-nowrap">📊 Xem kết quả theo kỳ thi</TabsTrigger>
          <TabsTrigger value="pending-essay" className="flex-1 whitespace-normal text-center sm:flex-none sm:whitespace-nowrap gap-2">
            <PenLine className="h-4 w-4" />
            Tự luận chờ chấm
            {pendingEssays.length > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-bold bg-warning text-warning-foreground">
                {pendingEssays.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Admin: Tab lọc theo khoa */}
      {!isDeptManager && khoaList.length > 0 && (
        <PillGroup className="mb-2">
          <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
          <span className="text-sm text-muted-foreground font-medium">Khoa:</span>
          <Pill active={selectedKhoa === null} onClick={() => { setSelectedKhoa(null); setSelectedKyThiId(null) }}>
            Tất cả
          </Pill>
          {khoaList.map((khoa) => (
            <Pill key={khoa} active={selectedKhoa === khoa} onClick={() => { setSelectedKhoa(khoa); setSelectedKyThiId(null) }}>
              {khoa}
            </Pill>
          ))}
          {hasUnassigned && (
            <Pill active={selectedKhoa === '__unassigned__'} onClick={() => { setSelectedKhoa('__unassigned__'); setSelectedKyThiId(null) }}>
              Chưa gán khoa
            </Pill>
          )}
        </PillGroup>
      )}

      {/* Selector + Actions */}
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <Select
          value={selectedExamCampaignId != null ? String(selectedExamCampaignId) : '__none__'}
          onValueChange={(v) => setSelectedKyThiId(v === '__none__' ? null : Number(v))}
        >
          <SelectTrigger className="min-w-[280px]">
            <SelectValue placeholder="— Chọn kỳ thi —" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">— Chọn kỳ thi —</SelectItem>
            {scopedKyThis.map((kt) => (
              <SelectItem key={kt.id} value={String(kt.id)}>
                {kt.campaignCode} — {kt.campaignName}{kt.departmentNames.length > 0 ? ` [${kt.departmentNames.join(', ')}]` : kt.organizedBy ? ` [${kt.organizedBy}]` : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {selectedExamCampaignId && examsInSelectedKyThi.length > 0 && (
          <div className="flex gap-2 ml-auto flex-wrap">
            <Button variant="outline" size="sm" onClick={() => loadKyThiResults(selectedExamCampaignId)}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Làm mới
            </Button>
            {/* Toggle công bố toàn bộ kỳ thi */}
            <Button
              variant="outline" size="sm"
              className={isAllPublished ? 'border-success/40 text-success bg-success/10 hover:bg-success/15' : ''}
              disabled={togglingVisibility}
              onClick={handleToggleKyThiVisibility}
            >
              {isAllPublished ? <Eye className="h-4 w-4 mr-1" /> : <EyeOff className="h-4 w-4 mr-1" />}
              {isAllPublished ? 'Đang công bố (tất cả)' : 'Công bố điểm (tất cả)'}
            </Button>
          </div>
        )}
      </Card>

      {/* Info: Trạng thái công bố & Tổng bài thi */}
      {selectedExamCampaignId && examsInSelectedKyThi.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className={`md:col-span-2 px-4 py-3 rounded-xl text-sm border flex items-center ${
            isAllPublished
              ? 'bg-success/10 border-success/30 text-success'
              : 'bg-warning/15 border-warning/30 text-warning-text'
          }`}>
            {isAllPublished
              ? '✅ Điểm đã được công bố cho tất cả đề thi của kỳ thi này — thí sinh có thể xem kết quả.'
              : '⚠️ Kỳ thi này chưa được công bố hoặc một số đề chưa công bố. Thí sinh chưa thể xem đầy đủ kết quả.'}
          </div>
          <div className="bg-info/5 border border-info/20 rounded-xl px-4 py-3 flex items-center justify-between shadow-sm">
            <span className="text-sm font-semibold text-foreground/80">Tổng bài thi của kỳ thi:</span>
            <span className="text-xl font-extrabold text-info bg-card border border-info/30 px-3.5 py-1 rounded-lg shadow-sm">
              {results.length}
            </span>
          </div>
        </div>
      )}

      {/* Content area */}
      {activeTab === 'pending-essay' ? (
        <div className="space-y-4">
          <Tabs
            value={pendingEssayFilter}
            onValueChange={(v) => { setPendingEssayFilter(v as 'ungraded' | 'graded'); loadPendingEssay(v === 'graded') }}
          >
            <TabsList className="bg-warning/10 border border-warning/20 w-fit">
              <TabsTrigger value="ungraded" className="data-[state=active]:bg-card data-[state=active]:text-warning-text data-[state=active]:border data-[state=active]:border-warning/30">
                Chưa chấm
              </TabsTrigger>
              <TabsTrigger value="graded" className="data-[state=active]:bg-card data-[state=active]:text-warning-text data-[state=active]:border data-[state=active]:border-warning/30">
                Đã chấm
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center justify-between">
            <p className="text-sm text-warning-text font-medium">
              {pendingEssays.length > 0
                ? `Có ${pendingEssays.length} bài thi tự luận ${pendingEssayFilter === 'ungraded' ? 'đang chờ chấm' : 'đã chấm'}`
                : `Không có bài thi nào ${pendingEssayFilter === 'ungraded' ? 'chờ chấm' : 'đã chấm'}`}
            </p>
            <div className="flex gap-2">
              {selectedExamCampaignId && pendingEssays.length > 0 && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => {
                    const url = isDeptManager ? '/dept-manager/grading/bulk' : '/admin/grading/bulk'
                    navigate(`${url}?examCampaignId=${selectedExamCampaignId}`)
                  }}
                >
                  <PenLine className="h-4 w-4 mr-2" />
                  Chấm hàng loạt
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => loadPendingEssay()} disabled={pendingLoading}>
                <RefreshCw className={`h-4 w-4 mr-1 ${pendingLoading ? 'animate-spin' : ''}`} />
                Làm mới
              </Button>
            </div>
          </div>
          <PendingEssayTable
            items={pendingEssays}
            isLoading={pendingLoading}
            onViewDetail={(id) => setDetailexamSubmissionId(id)}
            isGraded={pendingEssayFilter === 'graded'}
          />
        </div>
      ) : !selectedExamCampaignId ? (
        <div className="rounded-xl border-2 border-dashed border-border">
          <EmptyState icon={CalendarDays} title="Chọn kỳ thi để xem kết quả & chấm điểm" />
        </div>
      ) : examsInSelectedKyThi.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-border">
          <EmptyState icon={CalendarDays} title="Kỳ thi này chưa có đề thi nào được tạo" />
        </div>
      ) : (
        <div className="space-y-6">
          {examsInSelectedKyThi.map((exam) => {
            const resultsForExam = resultsByExam[exam.id] || []
            const hasSubmissions = resultsForExam.length > 0

            // Check if all submissions of this exam are fully graded
            const allGradedCount = resultsForExam.filter(r => r.questionsGraded === r.totalQuestions && (r.totalQuestions ?? 0) > 0).length
            const isFullyGraded = hasSubmissions && allGradedCount === resultsForExam.length

            return (
              <Card key={exam.id} className="p-0 overflow-hidden transition-all duration-300 hover:shadow-md">
                {/* ExamPaper Header */}
                <div className="bg-muted/60 border-b border-border px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-foreground">
                      {exam.examPaperName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Badge variant="neutral" className="font-mono">
                        {exam.examPaperCode}
                      </Badge>
                      {exam.department && (
                        <Badge variant="info">🏢 {exam.department}</Badge>
                      )}
                      <Badge variant={exam.isResultPublished ? 'success' : 'neutral'}>
                        {exam.isResultPublished ? '👁 Đã công bố điểm' : '🔒 Chưa công bố điểm'}
                      </Badge>
                      {hasSubmissions && (
                        <Badge variant={isFullyGraded ? 'success' : 'warning'}>
                          {isFullyGraded ? '✓ Đã chấm xong' : `Chưa chấm xong (${allGradedCount}/${resultsForExam.length} bài)`}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleExportResults(exam.id, exam.examPaperName || '')}>
                      <Download className="h-3.5 w-3.5 mr-1" />
                      Kết quả
                    </Button>
                  </div>
                </div>

                {/* ExamPaper Content */}
                <div className="p-5">
                  {!hasSubmissions ? (
                    <div className="text-center py-8 text-muted-foreground text-sm">
                      Đề thi này chưa có bài làm nào nộp
                    </div>
                  ) : (
                    <ExamResultsTable
                      results={resultsForExam}
                      isLoading={isLoading}
                      onViewDetail={(r) => setDetailexamSubmissionId(r.examSubmissionId)}
                      onRegrade={handleRegrade}
                    />
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <ResultDetailDialog
        open={!!detailexamSubmissionId}
        examSubmissionId={detailexamSubmissionId}
        onClose={() => {
          setDetailexamSubmissionId(null)
          // Reload kết quả sau khi chấm xong để cập nhật điểm mới
          if (selectedExamCampaignId) {
            loadKyThiResults(selectedExamCampaignId)
          }
          // Cũng refresh lại danh sách tự luận chờ chấm
          loadPendingEssay()
        }}
        isAdmin={true}
      />
    </div>
  )
}

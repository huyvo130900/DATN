import { useEffect, useState, useCallback, useRef } from 'react'
import { useAppDispatch, useAppSelector, useIsDeptManager } from '@/app/hooks'
import { fetchQuestions, fetchQuestionTypes, setFilter } from '../slice'
import { questionsApi } from '../api'
import { departmentApi } from '@/features/departments/api'
import type { DepartmentDto } from '@/features/departments/types'
import { QuestionFilter } from '../components/question-filter'
import { QuestionTable } from '../components/question-table'
import { QuestionFormDialog } from '../components/question-form-dialog'
import { ImportExcelDialog } from '../components/import-excel-dialog'
import { ImportWordDialog } from '../components/import-word-dialog'
import type { QuestionDto, QuestionFilterDto } from '../types'
import type { CreateQuestionFormData } from '../schemas'
import { examCampaignApi } from '@/features/ky-thi/api'
import { examsApiExtended } from '@/features/exams/api'
import type { ExamCampaignDto } from '@/features/ky-thi/types'
import type { ExamPaperDto } from '@/features/exams/types'
import { toast } from '@/lib/toast'
import { useConfirm } from '@/components/ui/confirm-dialog'
import { PageHeader } from '@/components/ui/page-header'

export function QuestionsPage() {
  const dispatch = useAppDispatch()
  const confirm = useConfirm()
  const { questions, pagination, questionTypes, isLoading, filter } =
    useAppSelector((state) => state.questions)
  const currentUser = useAppSelector((state) => state.auth.user)

  const isDeptManager = useIsDeptManager()
  const isAdmin = !isDeptManager
  // Khoa của DeptManager: ưu tiên deptManagerDeptName, fallback department
  const myKhoa = currentUser?.deptManagerDeptName || currentUser?.department || null

  const [khoaList, setKhoaList] = useState<string[]>([])
  const [kyThiList, setKyThiList] = useState<ExamCampaignDto[]>([])
  const [deThiList, setDeThiList] = useState<ExamPaperDto[]>([])
  const [formOpen, setFormOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importWordOpen, setImportWordOpen] = useState(false)
  const [editingQuestion, setEditingQuestion] = useState<QuestionDto | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // BUG FIX #3: filterRef luôn giữ giá trị filter mới nhất,
  // tránh stale closure trong onSuccess của ImportExcelDialog.
  const filterRef = useRef(filter)
  useEffect(() => { filterRef.current = filter }, [filter])

  useEffect(() => {
    dispatch(fetchQuestionTypes())
    
    // Fetch all active departments to populate the department filters dynamically
    if (isAdmin) {
      departmentApi.getAll({ status: true, pageSize: 100 })
        .then((res) => {
          const list = (res.data?.data as DepartmentDto[] | undefined)?.map((d) => d.departmentName).filter(Boolean) as string[]
          setKhoaList(Array.from(new Set(list)).sort())
        })
        .catch(() => {})
    }

    // Fetch exams and tests
    examCampaignApi.getAll()
      .then((res) => {
        if (res.data?.success && res.data.data) {
          setKyThiList(res.data.data)
        }
      })
      .catch(() => {})

    examsApiExtended.getAll()
      .then((res) => {
        if (res.data?.success && res.data.data) {
          setDeThiList(res.data.data)
        }
      })
      .catch(() => {})
  }, [dispatch, isAdmin])

  useEffect(() => {
    // Nếu là DeptManager, bắt buộc filter theo khoa của họ
    if (isDeptManager && myKhoa) {
      dispatch(setFilter({ department: myKhoa, pageNumber: 1 }))
    }
  }, [isDeptManager, myKhoa]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    dispatch(fetchQuestions(filter))
  }, [dispatch, filter])

  const handleFilterChange = useCallback(
    (changes: Partial<QuestionFilterDto>) => {
      // DeptManager không được thay đổi department
      if (isDeptManager && myKhoa && 'department' in changes) {
        changes = { ...changes, department: myKhoa }
      }
      // Reset examPaperId if examCampaignId is explicitly changed/cleared, unless examPaperId is also being set
      if ('examCampaignId' in changes && !('examPaperId' in changes)) {
        changes.examPaperId = undefined
      }
      dispatch(setFilter(changes))
    },
    [dispatch, isDeptManager, myKhoa]
  )

  const handleCreate = () => {
    setEditingQuestion(null)
    setFormOpen(true)
  }

  const handleEdit = (question: QuestionDto) => {
    setEditingQuestion(question)
    setFormOpen(true)
  }

  async function handleDelete(question: QuestionDto) {
    const preview = (question.content || '').slice(0, 60)
    const ok = await confirm({
      title: 'Xóa câu hỏi này?',
      description: `"${preview}..." — Hành động này không thể hoàn tác.`,
      variant: 'destructive',
      confirmText: 'Xóa',
    })
    if (!ok) return
    try {
      await questionsApi.delete(question.id)
      toast.success('Đã xóa câu hỏi thành công')
      dispatch(fetchQuestions(filterRef.current))
    } catch {
      toast.error('Không thể xóa câu hỏi này')
    }
  }

  async function handleFormSubmit(data: CreateQuestionFormData) {
    setSubmitting(true)
    try {
      // DeptManager: tự động gán khoa của mình vào câu hỏi
      const submitData = isDeptManager && myKhoa
        ? { ...data, department: myKhoa }
        : data

      if (editingQuestion) {
        await questionsApi.update(editingQuestion.id, { ...submitData, id: editingQuestion.id })
        toast.success('Đã cập nhật câu hỏi')
      } else {
        await questionsApi.create(submitData)
        toast.success('Đã tạo câu hỏi mới')
      }
      setFormOpen(false)
      dispatch(fetchQuestions(filterRef.current))
    } catch (err: any) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        || 'Có lỗi khi lưu câu hỏi'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handlePageChange = (page: number) => {
    dispatch(setFilter({ pageNumber: page }))
  }

  return (
    <div>
      <PageHeader
        title="Ngân hàng câu hỏi"
        className="mb-6"
        description={
          <>
            {isDeptManager && myKhoa && (
              <span className="block text-info">
                📚 Khoa: <strong>{myKhoa}</strong> — Chỉ hiển thị câu hỏi của khoa bạn
              </span>
            )}
            {pagination && (
              <span className="block">
                {pagination.totalRecords} câu hỏi · Trang {pagination.pageNumber}/{pagination.totalPages}
              </span>
            )}
          </>
        }
      />

      <QuestionFilter
        filter={filter}
        questionTypes={questionTypes}
        onFilterChange={handleFilterChange}
        onCreateClick={handleCreate}
        onImportClick={() => setImportOpen(true)}
        onImportWordClick={() => setImportWordOpen(true)}
        hideKhoaFilter={isDeptManager}
        khoaList={khoaList}
        kyThiList={kyThiList}
        deThiList={deThiList}
      />

      <QuestionTable
        questions={questions}
        pagination={pagination}
        isLoading={isLoading}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onPageChange={handlePageChange}
      />

      <QuestionFormDialog
        open={formOpen}
        question={editingQuestion}
        questionTypes={questionTypes}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
        isLoading={submitting}
        defaultKhoaPhong={isDeptManager && myKhoa ? myKhoa : undefined}
        khoaList={khoaList}
      />

      <ImportExcelDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={() => {
          dispatch(fetchQuestions(filterRef.current))
          toast.success('Nhập câu hỏi thành công')
        }}
      />

      <ImportWordDialog
        open={importWordOpen}
        onOpenChange={setImportWordOpen}
        onSuccess={() => {
          dispatch(fetchQuestions(filterRef.current))
          toast.success('Nhập câu hỏi thành công')
        }}
      />
    </div>
  )
}

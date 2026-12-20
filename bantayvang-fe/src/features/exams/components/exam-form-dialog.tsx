import { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createExamSchema, type CreateExamFormData } from '../schemas'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { BookOpen, Search, ChevronDown, ChevronUp, Download, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { questionsApi } from '@/features/questions/api'
import { toast } from '@/lib/toast'
import type { QuestionDto } from '@/features/questions/types'
import { useAppSelector } from '@/app/hooks'
import { ROLES } from '@/lib/constants'
import { examCampaignApi } from '@/features/ky-thi/api'
import type { ExamCampaignDto } from '@/features/ky-thi/types'
import { examsApi, examsApiExtended } from '../api'
import { departmentApi } from '@/features/departments/api'
import type { DepartmentDto } from '@/features/departments/types'
import type { ExamPaperDto } from '../types'

interface ExamFormDialogProps {
  open: boolean
  onClose: () => void
  onSubmit: (data: CreateExamFormData) => void
  isLoading: boolean
  lockedKhoa?: string
  kyThiList: { id: number; tenKyThiText: string }[]
  defaultKyThiId?: number
  initialData?: ExamPaperDto
}

// KHOA_PHONG_OPTIONS removed in favor of dynamic loading

// Chế độ chọn câu hỏi
type QuestionMode = 'random' | 'manual' | 'import'

const generateDeThiCode = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `DT_${year}${month}${day}_${hours}${minutes}${seconds}_${rand}`
}

export function ExamFormDialog({ open, onClose, onSubmit, isLoading, lockedKhoa, kyThiList, defaultKyThiId, initialData }: ExamFormDialogProps) {
  const isEditMode = !!initialData
  const currentUser = useAppSelector((state) => state.auth.user)
  const isAdmin = currentUser?.role === ROLES.ADMIN || currentUser?.roleName === 'Admin'

  const [selectedKhoa, setSelectedKhoa] = useState(lockedKhoa || '')
  const [questionMode, setQuestionMode] = useState<QuestionMode>('manual')
  const [departments, setDepartments] = useState<string[]>([])

  const isAllDeptName = (name?: string | null) => {
    if (!name) return true
    const norm = name.trim().toLowerCase()
    return norm === 'tất cả các khoa' || norm === 'tất cả khoa phòng' || norm === 'tất cả'
  }

  // Manual selection state
  const [questionPool, setQuestionPool] = useState<QuestionDto[]>([])
  const [loadingPool, setLoadingPool] = useState(false)
  const [poolSearch, setPoolSearch] = useState('')
  const [poolKhoa, setPoolKhoa] = useState(lockedKhoa || '')
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [selectedKyThiDetails, setSelectedKyThiDetails] = useState<ExamCampaignDto | null>(null)
  const [poolPage, setPoolPage] = useState(1)
  const POOL_PAGE_SIZE = 20

  // Excel import state
  const [configMode, setConfigMode] = useState<'bank' | 'excel'>('bank')
  const [excelFile, setExcelFile] = useState<File | null>(null)
  const [isUploadingExcel, setIsUploadingExcel] = useState(false)
  const [excelErrors, setExcelErrors] = useState<string[]>([])
  const [importedCount, setImportedCount] = useState<number>(0)
  const [themVaoNganHang, setThemVaoNganHang] = useState(false)
  const [bankKhoa, setBankKhoa] = useState('')
  // Che do sua: de thi co the da duoc gan mot khoa/phong CU THE, khac voi khoa mac dinh cua ky
  // thi no thuoc ve (vd ky thi "Tat ca cac khoa" nhung de nay chi danh cho "Khoa Noi"). Effect
  // dong bo department-theo-ky-thi ben duoi chay ngay khi mo dialog sua (vi examCampaignId da
  // co san tu initialData) va se ghi de mat lua chon rieng nay neu khong co co nay chan lai 1 lan.
  const skipNextCampaignDeptSync = useRef(false)

  const form = useForm<CreateExamFormData>({
    resolver: zodResolver(createExamSchema) as any,
    defaultValues: {
      examPaperCode: '',
      examPaperName: '',
      durationMinutes: 60,
      startTime: '',
      status: 'Active',
      department: lockedKhoa || '',
      randomQuestionCount: 30,
      questionIds: [],
      examCampaignId: defaultKyThiId || '' as any,
      minPassQuestions: '' as any,
    },
  })

  useEffect(() => {
    let cancelled = false
    if (open) {
      // BUG (caught in review): isAll must be derived from the SAME source finalKhoa falls back
      // to. Checking isAllDeptName(lockedKhoa) alone meant an admin (lockedKhoa is always
      // undefined for them) editing an exam that already had a real department would see isAll
      // resolve to true from the empty lockedKhoa - forcing finalKhoa to '' and silently
      // discarding the exam's actual department on the reset below, before the user touches
      // anything.
      const deptSource = initialData?.department || lockedKhoa || ''
      const isAll = isAllDeptName(deptSource)
      const finalKhoa = isAll ? '' : deptSource
      form.reset({
        examPaperCode: initialData?.examPaperCode || generateDeThiCode(),
        examPaperName: initialData?.examPaperName || '',
        durationMinutes: initialData?.durationMinutes ?? 60,
        startTime: initialData?.startTime || '',
        status: initialData?.status || 'Active',
        department: finalKhoa,
        randomQuestionCount: initialData?.randomQuestionCount ?? 30,
        questionIds: [],
        examCampaignId: initialData?.examCampaignId || defaultKyThiId || '' as any,
        minPassQuestions: (initialData?.minPassQuestions ?? '') as any,
      })
      setSelectedKhoa(finalKhoa)
      setPoolKhoa(finalKhoa)
      form.setValue('department', finalKhoa)
      setQuestionMode('manual')
      setSelectedIds([])
      setPoolSearch('')
      setConfigMode('bank')
      setExcelFile(null)
      setIsUploadingExcel(false)
      setExcelErrors([])
      setImportedCount(0)
      setThemVaoNganHang(false)
      setBankKhoa(finalKhoa || 'Tất cả các khoa')
      setSelectedKyThiDetails(null)
      // Xem ghi chu canh khai bao skipNextCampaignDeptSync o tren.
      skipNextCampaignDeptSync.current = isEditMode

      // Che do sua: nap lai danh sach cau hoi da co san trong de thi de tick san.
      // Guard bang `cancelled`: component nay khong unmount giua 2 lan sua (return null chi
      // an render, hooks/effect van song) - neu nguoi dung dong dialog dang sua de A roi mo
      // ngay de B truoc khi preview(A) tra ve, ket qua cua A den tre co the ghi de nham
      // selectedIds cua B. `cancelled` duoc bat trong cleanup ben duoi moi khi effect chay lai.
      if (initialData?.id) {
        examsApiExtended.preview(initialData.id)
          .then((res) => {
            if (cancelled) return
            const ids = res.data?.data?.questions?.map((q) => q.id) || []
            setSelectedIds(ids)
          })
          .catch(() => {})
      }

      // Fetch dynamic departments
      departmentApi.getAll({ status: true, pageSize: 100 })
        .then((res) => {
          const list = (res.data?.data as DepartmentDto[] | undefined)
            ?.map((d) => d.departmentName)
            .filter(Boolean) as string[]
          setDepartments(Array.from(new Set(list)).sort())
        })
        .catch(() => {})
    }
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, form, lockedKhoa, defaultKyThiId, initialData])

  const handleExcelFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setExcelFile(file)
      setExcelErrors([])
      setImportedCount(0)
    }
  }

  const handleDownloadTemplate = async () => {
    try {
      const response = await questionsApi.downloadTemplate(1, true) // 1 = Trắc nghiệm, isExamImport = true
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.download = `template_import_de_thi.xlsx`
      link.click()
      window.URL.revokeObjectURL(url)
    } catch {
      toast.error('Không thể tải template')
    }
  }

  useEffect(() => {
    if (lockedKhoa) {
      const isAll = isAllDeptName(lockedKhoa)
      const finalKhoa = isAll ? '' : lockedKhoa
      setSelectedKhoa(finalKhoa)
      setPoolKhoa(finalKhoa)
      form.setValue('department', finalKhoa)
      setBankKhoa(finalKhoa || 'Tất cả các khoa')
    }
  }, [lockedKhoa, form])

  const selectedKyThiId = form.watch('examCampaignId')
  useEffect(() => {
    if (open && selectedKyThiId) {
      // Bo qua 1 lan dau khi vua mo dialog sua - de khoa/phong rieng cua de thi (da nap o effect
      // tren) khong bi effect nay ghi de ngay lap tuc bang khoa mac dinh cua ky thi. Tu lan sau
      // (nguoi dung tu tay doi ky thi trong dropdown) se dong bo lai binh thuong.
      if (skipNextCampaignDeptSync.current) {
        skipNextCampaignDeptSync.current = false
        examCampaignApi.getById(selectedKyThiId).then((res) => {
          if (res.data.success && res.data.data) setSelectedKyThiDetails(res.data.data)
        }).catch(() => {})
        return
      }
      examCampaignApi.getById(selectedKyThiId).then((res) => {
        if (res.data.success && res.data.data) {
          const examCampaign = res.data.data
          setSelectedKyThiDetails(examCampaign)
          // Kỳ thi giờ có thể gán 1-n khoa - chỉ tự động khóa ngân hàng câu hỏi theo khoa khi
          // kỳ thi gán ĐÚNG 1 khoa (giữ hành vi cũ); nhiều khoa hoặc không khoa nào = không giới hạn.
          const departmentName = examCampaign.departmentNames.length === 1 ? examCampaign.departmentNames[0] : ''
          const isAll = isAllDeptName(departmentName)
          const finalKhoa = isAll ? '' : departmentName
          setSelectedKhoa(finalKhoa)
          setPoolKhoa(finalKhoa)
          form.setValue('department', finalKhoa)
          setBankKhoa(finalKhoa || 'Tất cả các khoa')
        }
      }).catch(() => {})
    } else if (open && !selectedKyThiId) {
      setSelectedKyThiDetails(null)
      const isAll = isAllDeptName(lockedKhoa)
      const finalKhoa = isAll ? '' : (lockedKhoa || '')
      setSelectedKhoa(finalKhoa)
      setPoolKhoa(finalKhoa)
      form.setValue('department', finalKhoa)
      setBankKhoa(finalKhoa || 'Tất cả các khoa')
    }
  }, [selectedKyThiId, open, lockedKhoa, form])

  useEffect(() => {
    form.clearErrors('questionIds')
  }, [selectedIds, selectedKyThiId, configMode, form])

  useEffect(() => {
    if (questionMode === 'manual') {
      loadQuestionPool()
    }
  }, [questionMode, selectedKhoa, poolKhoa, poolPage, isAdmin]) // eslint-disable-line react-hooks/exhaustive-deps

  const loadQuestionPool = async () => {
    setLoadingPool(true)
    try {
      let khoaFilter = poolKhoa || selectedKhoa
      if (!isAdmin) {
        khoaFilter = currentUser?.deptManagerDeptName || currentUser?.department || ''
      }
      const response = await questionsApi.list({
        pageNumber: poolPage,
        pageSize: POOL_PAGE_SIZE,
        department: khoaFilter || undefined,
        searchKeyword: poolSearch || undefined,
      })
      if (response.data.success && response.data.data) {
        setQuestionPool(response.data.data.items || [])
      }
    } catch {
      // silent
    } finally {
      setLoadingPool(false)
    }
  }

  const toggleSelectQuestion = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  const handleSubmit = async (data: CreateExamFormData) => {
    let finalIds = selectedIds

    if (configMode === 'excel') {
      if (!excelFile) return
      
      setIsUploadingExcel(true)
      setExcelErrors([])
      setImportedCount(0)

      // 1. Pre-validate exam code duplication (before calling Excel import) - bo qua neu code
      // trung khop chinh de dang sua (che do edit)
      try {
        const checkRes = await examsApi.getByCode(data.examPaperCode)
        if (checkRes.data.success && checkRes.data.data?.id !== initialData?.id) {
          form.setError('examPaperCode', {
            type: 'manual',
            message: 'Mã đề thi đã tồn tại trong hệ thống',
          })
          setIsUploadingExcel(false)
          return
        }
      } catch (err) {
        // If it throws an error/404, it means it doesn't exist yet, which is what we want.
      }

      // 2. Pre-validate minPassQuestions against selectedKyThiDetails.totalQuestions
      if (selectedKyThiDetails?.totalQuestions) {
        const requiredCount = selectedKyThiDetails.totalQuestions
        if (data.minPassQuestions != null && data.minPassQuestions > requiredCount) {
          form.setError('minPassQuestions', {
            type: 'manual',
            message: `Số câu đúng tối thiểu (${data.minPassQuestions}) không được lớn hơn tổng số câu hỏi yêu cầu (${requiredCount})`,
          })
          setIsUploadingExcel(false)
          return
        }
      }

      try {
        let targetKhoa = themVaoNganHang
          ? (bankKhoa || 'Tất cả các khoa')
          : 'Không thuộc ngân hàng'

        if (!isAdmin && themVaoNganHang) {
          targetKhoa = currentUser?.deptManagerDeptName || currentUser?.department || ''
        }

        // 1 = Trắc nghiệm, isExamImport = true, expectedCount
        const response = await questionsApi.importExcel(excelFile, targetKhoa, 1, true, selectedKyThiDetails?.totalQuestions ?? undefined)
        if (response.data.success && response.data.data) {
          const importedQuestions = response.data.data
          finalIds = importedQuestions.map((q: any) => q.id)
          setImportedCount(importedQuestions.length)
        } else {
          const apiErrors = (response.data as any).errors
          const errors = apiErrors && apiErrors.length > 0
            ? apiErrors
            : [response.data.message || 'Lỗi không xác định khi tải câu hỏi']
          setExcelErrors(errors)
          setIsUploadingExcel(false)
          return
        }
      } catch (err: any) {
        const apiErrors = err?.response?.data?.errors
        const errors = apiErrors && apiErrors.length > 0
          ? apiErrors
          : [err?.response?.data?.message || 'Lỗi hệ thống khi tải file excel']
        setExcelErrors(errors)
        setIsUploadingExcel(false)
        return
      } finally {
        setIsUploadingExcel(false)
      }
    }

    // Client-side validation: check if selected questions match the required count for ExamCampaign
    if (selectedKyThiDetails?.totalQuestions) {
      const requiredCount = selectedKyThiDetails.totalQuestions
      if (finalIds.length < requiredCount) {
        const missing = requiredCount - finalIds.length
        const errorMsg = `Số lượng câu hỏi chưa đủ, còn thiếu ${missing} câu hỏi`
        if (configMode === 'excel') {
          setExcelErrors([errorMsg])
        } else {
          form.setError('questionIds', {
            type: 'manual',
            message: errorMsg,
          })
        }
        return
      } else if (finalIds.length > requiredCount) {
        const excess = finalIds.length - requiredCount
        const errorMsg = `Số lượng câu hỏi vượt quá yêu cầu, thừa ${excess} câu hỏi (Yêu cầu: ${requiredCount} câu)`
        if (configMode === 'excel') {
          setExcelErrors([errorMsg])
        } else {
          form.setError('questionIds', {
            type: 'manual',
            message: errorMsg,
          })
        }
        return
      }
    }

    // Client-side validation: minPassQuestions cannot exceed selected questions
    if (data.minPassQuestions != null && data.minPassQuestions > finalIds.length) {
      form.setError('minPassQuestions', {
        type: 'manual',
        message: `Số câu đúng tối thiểu (${data.minPassQuestions}) không được lớn hơn tổng số câu hỏi đã chọn (${finalIds.length})`,
      })
      return
    }
    onSubmit({ ...data, questionIds: finalIds, randomQuestionCount: finalIds.length })
  }

  const filteredPool = poolSearch
    ? questionPool.filter(q =>
        q.content?.toLowerCase().includes(poolSearch.toLowerCase()) ||
        q.department?.toLowerCase().includes(poolSearch.toLowerCase())
      )
    : questionPool

  if (!open) return null

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !isLoading && !isUploadingExcel) onClose() }}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-0 gap-0" hideClose>
        <form onSubmit={form.handleSubmit(handleSubmit)}>
          <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-card z-10">
            <DialogTitle className="text-lg font-semibold">{isEditMode ? 'Cập nhật đề thi' : 'Tạo đề thi mới'}</DialogTitle>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={isLoading || isUploadingExcel}>Hủy</Button>
              <Button
                type="submit"
                disabled={
                  isLoading ||
                  isUploadingExcel ||
                  (configMode === 'bank' && selectedIds.length === 0) ||
                  (configMode === 'excel' && !excelFile)
                }
              >
                {isLoading || isUploadingExcel ? 'Đang lưu...' : isEditMode ? 'Cập nhật đề thi' : 'Tạo đề thi'}
              </Button>
            </div>
          </div>

          <div className="p-4 space-y-4">
          {/* Kỳ thi liên kết */}
          <div className="space-y-1">
            <label className="text-sm font-medium text-foreground">Kỳ thi liên kết *</label>
            <Select
              value={selectedKyThiId ? String(selectedKyThiId) : '__none__'}
              onValueChange={(v) => {
                const val = v === '__none__' ? undefined : Number(v)
                form.setValue('examCampaignId', val as number, { shouldValidate: true })
                if (val) {
                  localStorage.setItem('bantayvang_last_kythi_id', String(val))
                }
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="-- Chọn kỳ thi --" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">-- Chọn kỳ thi --</SelectItem>
                {kyThiList.map((ky) => (
                  <SelectItem key={ky.id} value={String(ky.id)}>
                    {ky.tenKyThiText}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.examCampaignId && (
              <p className="text-xs text-destructive">{form.formState.errors.examCampaignId.message}</p>
            )}
          </div>

          {/* Basic info */}
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">Mã đề thi *</label>
            <Input {...form.register('examPaperCode')} placeholder="DETHI_001" readOnly className="bg-gray-100 cursor-not-allowed" />
            {form.formState.errors.examPaperCode && (
              <p className="text-xs text-red-500">{form.formState.errors.examPaperCode.message}</p>
            )}
          </div>

          {/* Điểm đạt section removed as requested */}

          {/* ===== CẤU HÌNH CÂU HỎI ===== */}
          <div className="border rounded-lg p-4 space-y-4 bg-purple-50 border-purple-200">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-purple-600" />
              <h3 className="text-sm font-semibold text-purple-800">Cấu hình câu hỏi</h3>
            </div>

            <div className="space-y-3">
              {/* Tab selector */}
              <div className="flex border-b border-purple-200 mb-2">
                <button
                  type="button"
                  onClick={() => { setConfigMode('bank'); setSelectedIds([]); }}
                  className={`flex-1 py-1.5 text-xs font-semibold border-b-2 transition-all ${
                    configMode === 'bank'
                      ? 'border-purple-600 text-purple-700'
                      : 'border-transparent text-gray-400 hover:text-gray-600'
                  }`}
                >
                  Chọn từ ngân hàng câu hỏi
                </button>
                <button
                  type="button"
                  onClick={() => { setConfigMode('excel'); setSelectedIds([]); setExcelFile(null); setExcelErrors([]); setImportedCount(0); }}
                  className={`flex-1 py-1.5 text-xs font-semibold border-b-2 transition-all ${
                    configMode === 'excel'
                      ? 'border-purple-600 text-purple-700'
                      : 'border-transparent text-gray-400 hover:text-gray-600'
                  }`}
                >
                  Nhập từ file Excel
                </button>
              </div>

              {configMode === 'bank' && (
                <>
                  <p className="text-xs text-purple-600">
                    Tích chọn từng câu hỏi cụ thể. Hệ thống chỉ dùng đúng các câu bạn chọn.
                  </p>

                  {/* Filter bar for pool */}
                  <div className="flex gap-2">
                    {/* Department filter selection or read-only text */}
                    {!isAdmin ? (
                      <input
                        type="text"
                        value={currentUser?.deptManagerDeptName || currentUser?.department || ''}
                        readOnly
                        disabled
                        className="h-8 w-40 rounded border border-gray-200 bg-gray-50 text-gray-500 px-2 text-xs cursor-not-allowed"
                      />
                    ) : selectedKhoa ? (
                      <input
                        type="text"
                        value={selectedKhoa}
                        readOnly
                        disabled
                        className="h-8 w-40 rounded border border-gray-200 bg-gray-50 text-gray-500 px-2 text-xs cursor-not-allowed"
                      />
                    ) : (
                       isAdmin && (
                        <Select
                          value={poolKhoa || '__all__'}
                          onValueChange={(v) => { setPoolKhoa(v === '__all__' ? '' : v); setPoolPage(1); setSelectedIds([]) }}
                        >
                          <SelectTrigger className="h-8 w-auto text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__all__">-- Chọn khoa/phòng --</SelectItem>
                            {departments.map((dept) => (
                              <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )
                    )}
                    <div className="relative flex-1">
                      <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Tìm câu hỏi..."
                        value={poolSearch}
                        onChange={(e) => setPoolSearch(e.target.value)}
                        className="w-full pl-7 pr-3 h-8 border rounded text-xs focus:outline-none focus:ring-1 focus:ring-purple-300"
                      />
                    </div>
                    <Button type="button" size="sm" variant="outline" onClick={loadQuestionPool} className="h-8 text-xs">
                      Tải
                    </Button>
                  </div>

                  {/* Selected count */}
                  <div className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-purple-200">
                    <span className="text-xs text-gray-600">
                      Đã chọn: <strong className="text-purple-700">{selectedIds.length} câu</strong>
                    </span>
                    {selectedIds.length > 0 && (
                      <button type="button" onClick={() => setSelectedIds([])} className="text-xs text-red-400 hover:text-red-600">
                        Bỏ chọn tất cả
                      </button>
                    )}
                  </div>

                  {/* Question list */}
                  <div className="border rounded-lg bg-white max-h-64 overflow-y-auto divide-y">
                    {loadingPool ? (
                      <div className="py-8 text-center text-xs text-gray-400">Đang tải...</div>
                    ) : filteredPool.length === 0 ? (
                      <div className="py-8 text-center text-xs text-gray-400">
                        {poolKhoa || selectedKhoa ? 'Không có câu hỏi' : 'Chọn khoa để xem câu hỏi'}
                      </div>
                    ) : (
                      filteredPool.map((q) => {
                        const isSelected = selectedIds.includes(q.id)
                        return (
                          <label
                            key={q.id}
                            className={`flex items-start gap-3 px-3 py-2.5 cursor-pointer transition-colors ${
                              isSelected ? 'bg-purple-50' : 'hover:bg-gray-50'
                            }`}
                          >
                            <Checkbox
                              className="mt-0.5 shrink-0"
                              checked={isSelected}
                              onCheckedChange={() => toggleSelectQuestion(q.id)}
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-gray-800 line-clamp-2">{q.content}</p>
                              <div className="flex gap-2 mt-0.5">
                                {q.department && (
                                  <span className="text-xs text-purple-500">{q.department}</span>
                                )}
                                {q.difficulty && (
                                  <span className={`text-xs px-1 rounded ${
                                    q.difficulty === 'De' ? 'text-green-500' :
                                    q.difficulty === 'Kho' ? 'text-red-500' : 'text-yellow-600'
                                  }`}>{q.difficulty}</span>
                                )}
                              </div>
                            </div>
                          </label>
                        )
                      })
                    )}
                  </div>

                  {/* Pagination */}
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>{filteredPool.length} câu hỏi</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={poolPage === 1}
                        onClick={() => setPoolPage(p => p - 1)}
                        className="px-2 py-1 border rounded disabled:opacity-40 hover:bg-gray-50"
                      >
                        <ChevronDown className="h-3 w-3 rotate-90" />
                      </button>
                      <span className="px-2 py-1">Trang {poolPage}</span>
                      <button
                        type="button"
                        disabled={filteredPool.length < POOL_PAGE_SIZE}
                        onClick={() => setPoolPage(p => p + 1)}
                        className="px-2 py-1 border rounded disabled:opacity-40 hover:bg-gray-50"
                      >
                        <ChevronUp className="h-3 w-3 rotate-90" />
                      </button>
                    </div>
                  </div>

                  {selectedKyThiDetails?.totalQuestions && (
                    <p className="text-xs text-purple-600">
                      Yêu cầu của kỳ thi: <strong>{selectedKyThiDetails.totalQuestions} câu hỏi</strong>.
                    </p>
                  )}
                  {selectedIds.length === 0 && (
                    <p className="text-xs text-red-400">⚠ Chưa chọn câu hỏi nào</p>
                  )}
                  {form.formState.errors.questionIds && (
                    <p className="text-xs text-red-500 font-semibold mt-1">
                      ⚠ {form.formState.errors.questionIds.message as string}
                    </p>
                  )}
                </>
              )}

              {configMode === 'excel' && (
                <div className="space-y-4 pt-1">
                  <p className="text-xs text-purple-600">
                    Tải file Excel câu hỏi lên. Hệ thống sẽ import câu hỏi và gán vào đề thi này.
                  </p>

                  <div className="flex flex-col sm:flex-row gap-3 items-end">
                    <div className="flex-1 space-y-1 w-full">
                      <label className="text-[11px] font-bold text-purple-800 uppercase tracking-wider block">
                        Chọn tệp câu hỏi (Excel)
                      </label>
                      <input
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={handleExcelFileChange}
                        className="text-xs border p-1 rounded w-full bg-white border-purple-200 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[11px] file:font-semibold file:bg-purple-100 file:text-purple-700 hover:file:bg-purple-200"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleDownloadTemplate}
                      className="h-8 border-purple-200 text-purple-700 bg-white hover:bg-purple-100/30 text-xs flex gap-1 justify-center items-center shrink-0 w-full sm:w-auto"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Tải file mẫu Excel
                    </Button>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-purple-100">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-purple-800 select-none">
                      <Checkbox
                        checked={themVaoNganHang}
                        onCheckedChange={(checked) => setThemVaoNganHang(checked === true)}
                      />
                      <span>Thêm đề vào ngân hàng câu hỏi</span>
                    </label>

                    {themVaoNganHang && (
                      <div className="space-y-1 pl-6 max-w-xs animate-in fade-in slide-in-from-top-1 duration-200">
                        <label className="text-[11px] font-bold text-purple-800 uppercase tracking-wider block">
                          Chọn khoa/phòng
                        </label>
                        {!isAdmin ? (
                          <input
                            type="text"
                            value={currentUser?.deptManagerDeptName || currentUser?.department || ''}
                            disabled
                            className="h-8 w-full rounded border border-gray-200 bg-gray-50 px-2 text-xs text-gray-500 cursor-not-allowed"
                          />
                        ) : (
                          <Select value={bankKhoa || 'Tất cả các khoa'} onValueChange={setBankKhoa} disabled={!!lockedKhoa}>
                            <SelectTrigger className="h-8 w-full text-xs border-purple-200 focus:ring-purple-300">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Tất cả các khoa">Tất cả các khoa</SelectItem>
                              {departments.map((dept) => (
                                <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    )}
                  </div>

                  {excelErrors.length > 0 && (
                    <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-xs space-y-1 max-h-32 overflow-y-auto">
                      <p className="font-bold flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5 text-red-500" /> Tải file thất bại:</p>
                      <ul className="list-disc pl-5 space-y-0.5">
                        {excelErrors.map((err, idx) => (
                          <li key={idx}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {importedCount > 0 && (
                    <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-3 text-xs flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                      <span>Đã tải thành công <strong>{importedCount}</strong> câu hỏi từ Excel.</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Số câu đúng tối thiểu */}
          <div className="space-y-1 border rounded-lg p-3 bg-amber-50 border-amber-200">
            <label className="text-sm font-medium text-amber-800 flex items-center gap-1.5">
              🏆 Số câu đúng tối thiểu để ĐẠT
              <span className="text-xs font-normal text-amber-600">(tùy chọn)</span>
            </label>
            <input
              type="number"
              min={0}
              placeholder="Để trống nếu không xét đạt/không đạt"
              {...form.register('minPassQuestions')}
              className="h-9 w-full rounded-md border border-amber-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            />
            {form.formState.errors.minPassQuestions && (
              <p className="text-xs text-red-500">{form.formState.errors.minPassQuestions.message as string}</p>
            )}
            {configMode === 'bank' && (
              <div className="text-xs text-amber-600 space-y-1">
                <p>
                  Tổng số câu đã chọn: <strong>{selectedIds.length}</strong> câu.
                  {selectedKyThiDetails?.totalQuestions ? ` Yêu cầu: ${selectedKyThiDetails.totalQuestions} câu.` : ''}
                  {selectedIds.length > 0 && ` Số câu đúng tối thiểu phải ≤ ${selectedIds.length}.`}
                </p>
                {selectedKyThiDetails?.totalQuestions && selectedIds.length < selectedKyThiDetails.totalQuestions && (
                  <p className="text-red-500 font-semibold">
                    ⚠ Số lượng câu hỏi chưa đủ, còn thiếu {selectedKyThiDetails.totalQuestions - selectedIds.length} câu hỏi.
                  </p>
                )}
                {selectedKyThiDetails?.totalQuestions && selectedIds.length > selectedKyThiDetails.totalQuestions && (
                  <p className="text-red-500 font-semibold">
                    ⚠ Số lượng câu hỏi vượt quá yêu cầu, thừa {selectedIds.length - selectedKyThiDetails.totalQuestions} câu hỏi.
                  </p>
                )}
              </div>
            )}
            {configMode === 'excel' && (
              <div className="text-xs text-amber-600 space-y-1">
                {importedCount > 0 && (
                  <p>
                    Tổng số câu tải lên: <strong>{importedCount}</strong> câu. Số câu đúng tối thiểu phải ≤ {importedCount}.
                  </p>
                )}
                {selectedKyThiDetails?.totalQuestions && importedCount > 0 && importedCount < selectedKyThiDetails.totalQuestions && (
                  <p className="text-red-500 font-semibold">
                    ⚠ Số lượng câu hỏi chưa đủ, còn thiếu {selectedKyThiDetails.totalQuestions - importedCount} câu hỏi.
                  </p>
                )}
                {selectedKyThiDetails?.totalQuestions && importedCount > 0 && importedCount > selectedKyThiDetails.totalQuestions && (
                  <p className="text-red-500 font-semibold">
                    ⚠ Số lượng câu hỏi vượt quá yêu cầu, thừa {importedCount - selectedKyThiDetails.totalQuestions} câu hỏi.
                  </p>
                )}
              </div>
            )}
          </div>

          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

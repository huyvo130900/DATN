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
import { Edit, Trash2, ChevronLeft, ChevronRight, HelpCircle } from 'lucide-react'
import type { QuestionDto } from '../types'
import type { PaginationDto } from '@/types'

interface QuestionTableProps {
  questions: QuestionDto[]
  pagination: PaginationDto | null
  isLoading: boolean
  onEdit: (question: QuestionDto) => void
  onDelete: (question: QuestionDto) => void
  onPageChange: (page: number) => void
}

export function QuestionTable({
  questions,
  pagination,
  isLoading,
  onEdit,
  onDelete,
  onPageChange,
}: QuestionTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-2 rounded-xl border border-border overflow-hidden p-2">
        {[...Array(8)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  if (questions.length === 0) {
    return (
      <div className="rounded-xl border-2 border-dashed border-border">
        <EmptyState
          icon={HelpCircle}
          title="Không có câu hỏi nào"
          description="Thử thay đổi bộ lọc hoặc thêm câu hỏi mới"
        />
      </div>
    )
  }

  // Helper to normalize question content for comparison (ignoring HTML, spacing, case)
  const normalizeText = (text: string | null | undefined): string => {
    if (!text) return ''
    const cleanHtml = text.replace(/<[^>]*>/g, '')
    return cleanHtml.replace(/\s+/g, ' ').trim().toLowerCase()
  }

  // Define unique group keys by combining department and normalized content
  const getGroupKey = (q: QuestionDto): string => {
    const dept = (q.department || '').trim().toLowerCase()
    const norm = normalizeText(q.content)
    return `${dept}|||${norm}`
  }

  // 1. Group questions by department and content
  const groups: { [key: string]: QuestionDto[] } = {}
  questions.forEach((q) => {
    const key = getGroupKey(q)
    if (!groups[key]) {
      groups[key] = []
    }
    groups[key].push(q)
  })

  // 2. Separate duplicate questions and single questions
  const duplicateGroups: { [key: string]: QuestionDto[] } = {}
  const nonDuplicateQuestions: QuestionDto[] = []

  Object.keys(groups).forEach((key) => {
    if (groups[key].length > 1) {
      duplicateGroups[key] = groups[key]
    } else {
      nonDuplicateQuestions.push(groups[key][0])
    }
  })

  // 3. Sort duplicate groups alphabetically by content (A-Z)
  const duplicateKeysSorted = Object.keys(duplicateGroups).sort((a, b) => {
    const textA = a.split('|||')[1] || ''
    const textB = b.split('|||')[1] || ''
    return textA.localeCompare(textB, 'vi', { sensitivity: 'base' })
  })

  // 4. Assign beautiful pastel colors to groups
  // BUG FIX: these pastel washes were light-mode-only (bg-*-50) - in dark mode they rendered as
  // near-white panels with the (correctly dark-mode-aware) text-foreground showing near-white
  // text on top, i.e. invisible. Added a dark: tint so the duplicate-row highlight still shows.
  const PASTEL_COLORS = [
    { bg: 'bg-blue-50/70 dark:bg-blue-950/40', border: 'border-l-blue-400' },
    { bg: 'bg-emerald-50/70 dark:bg-emerald-950/40', border: 'border-l-emerald-400' },
    { bg: 'bg-purple-50/70 dark:bg-purple-950/40', border: 'border-l-purple-400' },
    { bg: 'bg-amber-50/70 dark:bg-amber-950/40', border: 'border-l-amber-400' },
    { bg: 'bg-rose-50/70 dark:bg-rose-950/40', border: 'border-l-rose-400' },
    { bg: 'bg-indigo-50/70 dark:bg-indigo-950/40', border: 'border-l-indigo-400' },
    { bg: 'bg-teal-50/70 dark:bg-teal-950/40', border: 'border-l-teal-400' },
    { bg: 'bg-orange-50/70 dark:bg-orange-950/40', border: 'border-l-orange-400' },
    { bg: 'bg-pink-50/70 dark:bg-pink-950/40', border: 'border-l-pink-400' },
    { bg: 'bg-cyan-50/70 dark:bg-cyan-950/40', border: 'border-l-cyan-400' },
  ]

  const colorMap: { [key: string]: typeof PASTEL_COLORS[0] } = {}
  duplicateKeysSorted.forEach((key, idx) => {
    colorMap[key] = PASTEL_COLORS[idx % PASTEL_COLORS.length]
  })

  // 5. Place duplicate questions at the top of the table
  const sortedDuplicates: QuestionDto[] = []
  duplicateKeysSorted.forEach((key) => {
    sortedDuplicates.push(...duplicateGroups[key])
  })

  const processedQuestions = [...sortedDuplicates, ...nonDuplicateQuestions]

  return (
    <div>
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">#</TableHead>
              <TableHead>Nội dung câu hỏi</TableHead>
              <TableHead>Loại</TableHead>
              <TableHead>Mức độ</TableHead>
              <TableHead>Khoa/Phòng</TableHead>
              <TableHead>Kỳ thi</TableHead>
              <TableHead>Đề thi</TableHead>
              <TableHead className="text-center">Đáp án</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {processedQuestions.map((q, idx) => {
              const key = getGroupKey(q)
              const isDuplicate = duplicateGroups[key] !== undefined
              const color = isDuplicate ? colorMap[key] : null

              return (
                <TableRow
                  key={q.id}
                  className={color ? `${color.bg} hover:bg-opacity-90` : undefined}
                >
                  <TableCell className={`text-muted-foreground text-xs ${color ? `border-l-4 ${color.border}` : ''}`}>
                    {pagination ? (pagination.pageNumber - 1) * pagination.pageSize + idx + 1 : idx + 1}
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <p className="font-medium text-foreground truncate" title={q.content || ''}>
                      {q.content || '—'}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {q.department && (
                        <span className="text-xs text-muted-foreground shrink-0">{q.department}</span>
                      )}
                      {isDuplicate && (
                        <Badge variant="warning" className="scale-90 origin-left shrink-0 uppercase">
                          Trùng lặp
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs whitespace-nowrap">{q.categoryName || '—'}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {renderDifficultyBadge(q.difficulty)}
                  </TableCell>
                  <TableCell className="text-left">
                    <span className="text-xs text-muted-foreground">{q.department || '—'}</span>
                  </TableCell>
                  <TableCell className="max-w-[180px]">
                    {q.campaigns && q.campaigns.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="info" className="truncate max-w-full" title={q.campaigns.join(', ')}>
                          {q.campaigns[0]}
                          {q.campaigns.length > 1 && ` (+${q.campaigns.length - 1})`}
                        </Badge>
                      </div>
                    ) : (
                      <span className="text-muted-foreground/50">—</span>
                    )}
                  </TableCell>
                  <TableCell className="max-w-[180px]">
                    {q.examPapers && q.examPapers.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="default" className="truncate max-w-full" title={q.examPapers.join(', ')}>
                          {q.examPapers[0]}
                          {q.examPapers.length > 1 && ` (+${q.examPapers.length - 1})`}
                        </Badge>
                      </div>
                    ) : (
                      <span className="text-muted-foreground/50">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-center text-xs text-muted-foreground">
                    {q.options.length > 0 ? (
                      <span>{q.options.filter((l) => l.isCorrect).length}/{q.options.length}</span>
                    ) : (
                      <span className="text-muted-foreground/50">Tự luận</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Sửa câu hỏi"
                        onClick={() => onEdit(q)}
                        className="h-8 w-8 text-muted-foreground hover:text-warning"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Xóa câu hỏi"
                        onClick={() => onDelete(q)}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Smart Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-muted-foreground">
            {(pagination.pageNumber - 1) * pagination.pageSize + 1}–
            {Math.min(pagination.pageNumber * pagination.pageSize, pagination.totalRecords)}
            {' '}/ {pagination.totalRecords} câu hỏi
          </p>
          <SmartPagination
            current={pagination.pageNumber}
            total={pagination.totalPages}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </div>
  )
}

function SmartPagination({ current, total, onPageChange }: { current: number; total: number; onPageChange: (p: number) => void }) {
  const pages: (number | '...')[] = []

  if (total <= 7) {
    for (let i = 1; i <= total; i++) pages.push(i)
  } else {
    pages.push(1)
    if (current > 3) pages.push('...')
    for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i)
    if (current < total - 2) pages.push('...')
    pages.push(total)
  }

  return (
    <div className="flex items-center gap-1">
      <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => onPageChange(current - 1)} disabled={current <= 1}>
        <ChevronLeft className="h-4 w-4" />
      </Button>
      {pages.map((p, i) =>
        p === '...' ? (
          <span key={`dots-${i}`} className="px-1 text-muted-foreground text-sm">…</span>
        ) : (
          <Button
            key={p}
            variant={p === current ? 'default' : 'outline'}
            size="sm"
            onClick={() => onPageChange(p as number)}
            className="h-8 w-8 p-0"
          >
            {p}
          </Button>
        )
      )}
      <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => onPageChange(current + 1)} disabled={current >= total}>
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  )
}

function renderDifficultyBadge(difficulty: string | null | undefined) {
  const normalized = (difficulty || 'Dễ').trim().toLowerCase()
  if (normalized === 'khó') {
    return <Badge variant="danger">🔴 Khó</Badge>
  }
  if (normalized === 'trung bình') {
    return <Badge variant="warning">🟡 Trung bình</Badge>
  }
  return <Badge variant="success">🟢 Dễ</Badge>
}


import { useState, useMemo } from 'react'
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
import { Eye, RotateCcw, ChevronUp, ChevronDown, Search, Trophy } from 'lucide-react'
import type { ExamResultDetailDto } from '../types'
import { formatDate } from '@/lib/utils'
import { MAX_CHEATING_WARNINGS } from '@/lib/constants'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type SortField = 'correctAnswers' | 'durationMinutes' | 'warningCount'
type SortDir = 'asc' | 'desc'

interface ExamResultsTableProps {
  results: ExamResultDetailDto[]
  isLoading: boolean
  onViewDetail: (result: ExamResultDetailDto) => void
  onRegrade: (examSubmissionId: number) => void
}

export function ExamResultsTable({
  results,
  isLoading,
  onViewDetail,
  onRegrade,
}: ExamResultsTableProps) {
  const [sortField, setSortField] = useState<SortField>('correctAnswers')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [search, setSearch] = useState('')
  const [selectedexamSubmissionIdByUser, setSelectedexamSubmissionIdByUser] = useState<Record<string, number>>({})

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortField(field); setSortDir('desc') }
  }

  const SortIcon = ({ field }: { field: SortField }) =>
    sortField === field ? (
      sortDir === 'asc' ? <ChevronUp className="h-3.5 w-3.5 inline ml-0.5" /> : <ChevronDown className="h-3.5 w-3.5 inline ml-0.5" />
    ) : <ChevronDown className="h-3.5 w-3.5 inline ml-0.5 opacity-30" />

  // Group attempts by candidate
  const groupedCandidates = useMemo(() => {
    const map: Record<string, ExamResultDetailDto[]> = {}
    results.forEach((r) => {
      const key = r.username || r.userId?.toString() || ''
      if (!map[key]) {
        map[key] = []
      }
      map[key].push(r)
    })

    return Object.entries(map).map(([key, attempts]) => {
      // Sort attempts ascending by examSubmissionId so attempts[0] is the 1st attempt
      const sortedAttempts = [...attempts].sort((a, b) => a.examSubmissionId - b.examSubmissionId)
      return {
        userKey: key,
        attempts: sortedAttempts,
      }
    })
  }, [results])

  // Get currently selected attempt for each candidate
  const candidatesWithSelectedAttempt = useMemo(() => {
    return groupedCandidates.map((c) => {
      let selectedAttempt = c.attempts.find((a) => a.examSubmissionId === selectedexamSubmissionIdByUser[c.userKey])
      if (!selectedAttempt) {
        selectedAttempt = c.attempts[0]
      }
      return {
        ...c,
        selectedAttempt,
      }
    })
  }, [groupedCandidates, selectedexamSubmissionIdByUser])

  // Filter and sort candidates based on their selected attempt
  const filteredAndSortedCandidates = useMemo(() => {
    let data = [...candidatesWithSelectedAttempt]
    if (search) {
      const s = search.toLowerCase()
      data = data.filter(
        (c) =>
          c.selectedAttempt.fullName?.toLowerCase().includes(s) ||
          c.selectedAttempt.username?.toLowerCase().includes(s) ||
          c.selectedAttempt.employeeCode?.toLowerCase().includes(s) ||
          c.selectedAttempt.department?.toLowerCase().includes(s)
      )
    }
    data.sort((a, b) => {
      const va = (a.selectedAttempt[sortField] ?? 0) as number
      const vb = (b.selectedAttempt[sortField] ?? 0) as number
      return sortDir === 'asc' ? va - vb : vb - va
    })
    return data
  }, [candidatesWithSelectedAttempt, search, sortField, sortDir])

  if (isLoading) {
    return (
      <div className="space-y-2 rounded-xl border border-border overflow-hidden p-2">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  if (results.length === 0) {
    return (
      <div className="rounded-xl border-2 border-dashed border-border">
        <EmptyState icon={Trophy} title="Chưa có kết quả bài thi" />
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Tìm thí sinh..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 border border-input bg-background rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        />
      </div>

      {filteredAndSortedCandidates.length === 0 && search && (
        <p className="text-center py-6 text-muted-foreground text-sm">Không tìm thấy "{search}"</p>
      )}

      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">#</TableHead>
              <TableHead>Thí sinh</TableHead>
              <TableHead>Mã nhân viên</TableHead>
              <TableHead className="hidden md:table-cell">Khoa/Phòng</TableHead>
              <TableHead
                className="text-center cursor-pointer hover:text-primary select-none"
                onClick={() => handleSort('correctAnswers')}
              >
                Số câu đúng <SortIcon field="correctAnswers" />
              </TableHead>
              <TableHead
                className="text-center cursor-pointer hover:text-primary hidden lg:table-cell select-none"
                onClick={() => handleSort('durationMinutes')}
              >
                T.gian <SortIcon field="durationMinutes" />
              </TableHead>
              <TableHead
                className="text-center cursor-pointer hover:text-primary select-none"
                onClick={() => handleSort('warningCount')}
              >
                ⚠ Gian lận <SortIcon field="warningCount" />
              </TableHead>
              <TableHead className="text-center">Lần thi</TableHead>
              <TableHead className="text-center min-w-[120px]">Trạng thái chấm</TableHead>
              <TableHead className="text-center">Kết quả</TableHead>
              <TableHead className="text-right hidden xl:table-cell">Nộp lúc</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAndSortedCandidates.map(({ userKey, attempts, selectedAttempt: r }, idx) => {
              return (
                <TableRow key={userKey}>
                  <TableCell className="text-muted-foreground text-xs">{idx + 1}</TableCell>
                  <TableCell>
                    <p className="font-semibold text-foreground">{r.fullName || r.username}</p>
                    <p className="text-xs text-muted-foreground">{r.username}</p>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {r.employeeCode || '—'}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs hidden md:table-cell">{r.department || '—'}</TableCell>
                  <TableCell className="text-center">
                    <span className="text-lg font-bold text-primary">{r.correctAnswers ?? 0}</span>
                    <span className="text-muted-foreground text-sm">/{r.totalQuestions ?? 0}</span>
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground text-xs hidden lg:table-cell whitespace-nowrap">
                    {r.durationSeconds != null
                      ? r.durationSeconds >= 60
                        ? `${Math.floor(r.durationSeconds / 60)}p ${r.durationSeconds % 60}s`
                        : `${r.durationSeconds} giây`
                      : r.durationMinutes
                        ? `${r.durationMinutes} phút`
                        : '—'}
                  </TableCell>

                  <TableCell className="text-center">
                    {(() => {
                      const total = r.warningCount ?? 0
                      const max = MAX_CHEATING_WARNINGS
                      const color = total === 0
                        ? 'text-muted-foreground'
                        : total > max
                          ? 'text-destructive font-semibold'
                          : 'text-warning-text font-medium'
                      return (
                        <span className={`text-sm ${color}`}>
                          {total}/{max}
                        </span>
                      )
                    })()}
                  </TableCell>
                  <TableCell className="text-center">
                    {attempts.length > 1 ? (
                      <Select
                        value={String(r.examSubmissionId)}
                        onValueChange={(v) => {
                          setSelectedexamSubmissionIdByUser((prev) => ({
                            ...prev,
                            [userKey]: Number(v),
                          }))
                        }}
                      >
                        <SelectTrigger className="h-8 w-auto text-xs font-semibold">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {attempts.map((attempt, index) => (
                            <SelectItem key={attempt.examSubmissionId} value={String(attempt.examSubmissionId)}>
                              Lần {index + 1}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge variant="neutral">Lần 1</Badge>
                    )}
                  </TableCell>

                  <TableCell className="text-center">
                    <div className="flex flex-col items-center gap-1">
                      <Badge variant={
                        r.multipleChoiceQuestionsGraded === r.totalMultipleChoiceQuestions && (r.totalMultipleChoiceQuestions ?? 0) > 0
                          ? 'success'
                          : 'warning'
                      }>
                        TN: {r.multipleChoiceQuestionsGraded ?? 0}/{r.totalMultipleChoiceQuestions ?? 0}
                      </Badge>
                      {(r.totalEssayQuestions ?? 0) > 0 && (
                        <Badge
                          variant={r.essayQuestionsGraded === r.totalEssayQuestions ? 'success' : 'warning'}
                          className={r.essayQuestionsGraded === r.totalEssayQuestions ? '' : 'font-bold animate-pulse'}
                        >
                          ✏️ TL: {r.essayQuestionsGraded ?? 0}/{r.totalEssayQuestions ?? 0}
                        </Badge>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="text-center">
                    {(() => {
                      // BUG FIX (round 8): the actual fraud auto-terminate threshold is
                      // warningCount > MAX_CHEATING_WARNINGS everywhere else (ExamService.cs,
                      // use-anti-cheat.ts, student-monitor-card.tsx) - using >= here marked exactly
                      // 6 warnings as "Không đạt" even though nothing in the live system ever
                      // treated 6 warnings as over the line.
                      const fraudFail = (r.warningCount ?? 0) > MAX_CHEATING_WARNINGS
                      const minCorrect = r.minPassQuestions ?? null
                      // BUG FIX: minCorrect === null lam scoreFail=false -> passed=true, nen mot bai
                      // 0/20 cau dung van hien "Dat" khi ky thi/de thi khong cau hinh nguong (ca
                      // 33/33 ExamPaper trong DB deu de trong). Khong co nguong thi khong ket luan
                      // duoc - hien "chua xac dinh". Gian lan qua nguong van la "Khong dat" nhu truoc.
                      if (!fraudFail && minCorrect === null) {
                        return (
                          <Badge variant="neutral" title="Kỳ thi/đề thi chưa cấu hình số câu đúng tối thiểu để đạt">
                            — Chưa xác định
                          </Badge>
                        )
                      }
                      const scoreFail = minCorrect !== null && (r.correctAnswers ?? 0) < minCorrect
                      const passed = !fraudFail && !scoreFail
                      return passed ? (
                        <Badge variant="success">✓ Đạt</Badge>
                      ) : (
                        <Badge variant="danger" title={fraudFail ? `Gian lận ${r.warningCount}/${MAX_CHEATING_WARNINGS} lần` : `Câu đúng ${r.correctAnswers ?? 0}/${minCorrect} (tối thiểu)`}>
                          ✗ Không đạt
                        </Badge>
                      )
                    })()}
                  </TableCell>

                  <TableCell className="text-right text-xs text-muted-foreground hidden xl:table-cell whitespace-nowrap">
                    {r.submitTime ? formatDate(r.submitTime) : '—'}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Xem chi tiết"
                        onClick={() => onViewDetail(r)}
                        className="h-8 w-8 text-muted-foreground hover:text-info"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Chấm lại"
                        onClick={() => onRegrade(r.examSubmissionId)}
                        className="h-8 w-8 text-muted-foreground hover:text-success"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </TableContainer>

      <p className="text-xs text-muted-foreground text-right">
        {filteredAndSortedCandidates.length !== groupedCandidates.length
          ? `Hiển thị ${filteredAndSortedCandidates.length}/${groupedCandidates.length} học viên (${results.length} bài thi)`
          : `${groupedCandidates.length} học viên (${results.length} bài thi)`}
      </p>
    </div>
  )
}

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
import { Pencil, Trash2, ToggleLeft, ToggleRight, BarChart2, Eye, EyeOff, ScanSearch, Building2, ClipboardList, Users } from 'lucide-react'
import type { ExamPaperDto } from '../types'
import { formatDate, cn } from '@/lib/utils'

interface ExamTableProps {
  exams: ExamPaperDto[]
  isLoading: boolean
  showKhoa?: boolean   // Admin bật lên để thấy cột Khoa
  onViewAssignments?: (exam: ExamPaperDto) => void
  onEdit?: (exam: ExamPaperDto) => void
  onDelete?: (exam: ExamPaperDto) => void
  onToggleStatus?: (exam: ExamPaperDto) => void
  onToggleCongBo?: (exam: ExamPaperDto) => void
  onViewStats?: (exam: ExamPaperDto) => void
  onPreview?: (exam: ExamPaperDto) => void
}

export function ExamTable({
  exams,
  isLoading,
  showKhoa = false,
  onViewAssignments,
  onEdit,
  onDelete,
  onToggleStatus,
  onToggleCongBo,
  onViewStats,
  onPreview,
}: ExamTableProps) {
  if (isLoading) {
    return (
      <div className="rounded-xl border border-border overflow-hidden p-2 space-y-2">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  if (exams.length === 0) {
    return (
      <div className="rounded-xl border border-border">
        <EmptyState
          icon={ClipboardList}
          title="Chưa có đề thi nào"
          description='Nhấn "Tạo đề thi" để bắt đầu'
        />
      </div>
    )
  }

  return (
    <TableContainer>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Mã đề</TableHead>
            <TableHead>Tên đề thi</TableHead>
            {showKhoa && (
              <TableHead>
                <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />Khoa</span>
              </TableHead>
            )}
            <TableHead>Thời gian</TableHead>
            <TableHead>Bắt đầu</TableHead>
            <TableHead className="text-center">Câu</TableHead>
            <TableHead className="text-center">Trạng thái</TableHead>
            <TableHead className="text-center">Công bố điểm</TableHead>
            <TableHead className="text-right">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {exams.map((exam) => (
            <TableRow key={exam.id}>
              <TableCell className="font-mono text-xs text-muted-foreground">{exam.examPaperCode}</TableCell>
              <TableCell className="font-medium text-foreground max-w-[200px] truncate">{exam.examPaperName}</TableCell>
              {showKhoa && (
                <TableCell>
                  {exam.department ? (
                    <Badge variant="info" className="whitespace-nowrap">
                      <Building2 className="h-3 w-3" />
                      {exam.department}
                    </Badge>
                  ) : (
                    <span className="text-muted-foreground text-xs">—</span>
                  )}
                </TableCell>
              )}
              <TableCell className="text-muted-foreground whitespace-nowrap">{exam.durationMinutes} phút</TableCell>
              <TableCell className="text-muted-foreground whitespace-nowrap text-xs">
                {formatDate(exam.startTime)}
              </TableCell>
              <TableCell className="text-center text-muted-foreground">{exam.totalQuestions}</TableCell>
              <TableCell className="text-center">
                <StatusBadge status={exam.status} />
              </TableCell>
              <TableCell className="text-center">
                {onToggleCongBo ? (
                  <button
                    onClick={() => onToggleCongBo(exam)}
                    title={exam.isResultPublished ? 'Tắt công bố điểm' : 'Bật công bố điểm'}
                    className={cn(
                      'inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full border transition-colors',
                      exam.isResultPublished
                        ? 'bg-success/10 text-success border-success/30 hover:bg-success/15'
                        : 'bg-muted text-muted-foreground border-border hover:bg-muted/70'
                    )}
                  >
                    {exam.isResultPublished
                      ? <><Eye className="h-3 w-3" /> Đã bật</>
                      : <><EyeOff className="h-3 w-3" /> Chưa bật</>
                    }
                  </button>
                ) : (
                  <span className={cn('text-xs', exam.isResultPublished ? 'text-success' : 'text-muted-foreground')}>
                    {exam.isResultPublished ? '✓ Đã bật' : '— Chưa bật'}
                  </span>
                )}
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end gap-0.5">
                  {onPreview && (
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Xem trước đề thi"
                      onClick={() => onPreview(exam)}
                      className="h-8 w-8 text-muted-foreground hover:text-info"
                    >
                      <ScanSearch className="h-4 w-4" />
                    </Button>
                  )}

                  {onViewStats && (
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Thống kê"
                      onClick={() => onViewStats(exam)}
                      className="h-8 w-8 text-muted-foreground hover:text-info"
                    >
                      <BarChart2 className="h-4 w-4" />
                    </Button>
                  )}
                  {onViewAssignments && (
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Phân công thí sinh"
                      onClick={() => onViewAssignments(exam)}
                      className="h-8 w-8 text-muted-foreground hover:text-primary"
                    >
                      <Users className="h-4 w-4" />
                    </Button>
                  )}
                  {onToggleStatus && (
                    <Button
                      variant="ghost"
                      size="icon"
                      title={exam.status === 'Active' ? 'Đóng đề thi' : 'Mở đề thi'}
                      onClick={() => onToggleStatus(exam)}
                      className={cn(
                        'h-8 w-8',
                        exam.status === 'Active' ? 'text-success hover:text-muted-foreground' : 'text-muted-foreground hover:text-success'
                      )}
                    >
                      {exam.status === 'Active' ? (
                        <ToggleRight className="h-4 w-4" />
                      ) : (
                        <ToggleLeft className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                  {onEdit && (
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Chỉnh sửa"
                      onClick={() => onEdit(exam)}
                      className="h-8 w-8 text-muted-foreground hover:text-warning"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  )}
                  {onDelete && (
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Xóa"
                      onClick={() => onDelete(exam)}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

export function StatusBadge({ status }: { status: string | null }) {
  const map: Record<string, { variant: 'success' | 'warning' | 'neutral' | 'info'; label: string }> = {
    Active: { variant: 'success', label: 'Đang mở' },
    Draft: { variant: 'warning', label: 'Nháp' },
    Inactive: { variant: 'neutral', label: 'Đã tắt' },
    Completed: { variant: 'info', label: 'Hoàn thành' },
  }
  const { variant, label } = map[status || ''] || { variant: 'neutral' as const, label: status || '—' }
  return <Badge variant={variant}>{label}</Badge>
}

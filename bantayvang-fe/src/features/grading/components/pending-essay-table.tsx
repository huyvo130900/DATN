import { PenLine, ChevronRight, PartyPopper } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import type { PendingEssayDto } from '../types'

interface PendingEssayTableProps {
  items: PendingEssayDto[]
  isLoading: boolean
  onViewDetail: (examSubmissionId: number) => void
  isGraded?: boolean
}

export function PendingEssayTable({ items, isLoading, onViewDetail, isGraded }: PendingEssayTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-2 rounded-xl border border-warning/30 overflow-hidden p-2 bg-warning/5">
        {[1, 2, 3].map(i => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 border-2 border-dashed border-success/30 rounded-xl bg-success/5">
        <PartyPopper className="h-10 w-10 mb-3 text-success" />
        <p className="font-semibold text-success">
          {isGraded ? 'Chưa có bài thi tự luận nào được chấm' : 'Tuyệt vời! Không còn bài tự luận nào cần chấm'}
        </p>
        <p className="text-sm mt-1 text-success/80">
          {isGraded ? 'Khi bạn chấm điểm bài tự luận, chúng sẽ xuất hiện ở đây' : 'Tất cả câu tự luận đã được chấm xong'}
        </p>
      </div>
    )
  }

  return (
    <TableContainer className="border-warning/30">
      <Table>
        <TableHeader className="bg-warning/10">
          <TableRow className="border-warning/20">
            <TableHead className="text-warning-text">Thí sinh</TableHead>
            <TableHead className="text-warning-text">Khoa/Phòng</TableHead>
            <TableHead className="text-warning-text">Đề thi / Kỳ thi</TableHead>
            <TableHead className="text-warning-text">Thời gian nộp</TableHead>
            <TableHead className="text-center text-warning-text">Câu chờ chấm</TableHead>
            <TableHead className="text-right text-warning-text">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map(item => (
            <TableRow key={item.examSubmissionId} className="border-warning/10 hover:bg-warning/5">
              <TableCell>
                <p className="font-semibold text-foreground">{item.fullName || '—'}</p>
                <p className="text-xs text-muted-foreground">{item.username} {item.employeeCode ? `· ${item.employeeCode}` : ''}</p>
              </TableCell>
              <TableCell className="text-muted-foreground text-xs">{item.department || '—'}</TableCell>
              <TableCell>
                <p className="text-foreground/90 font-medium">{item.examPaperName || item.examPaperCode || '—'}</p>
                {item.campaignName && (
                  <p className="text-xs text-muted-foreground">{item.campaignName}</p>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                {item.submitTime
                  ? new Date(item.submitTime).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })
                  : '—'}
              </TableCell>
              <TableCell className="text-center">
                <Badge variant="warning" className="font-bold">
                  <PenLine className="h-3 w-3" />
                  {item.ungradedEssayQuestions}/{item.totalEssayQuestions} câu
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button
                  size="sm"
                  variant="outline"
                  className="border-warning/50 text-warning-text hover:bg-warning/15 h-8 text-xs"
                  onClick={() => onViewDetail(item.examSubmissionId)}
                >
                  {isGraded ? 'Xem / Chấm lại' : 'Chấm ngay'}
                  <ChevronRight className="h-3 w-3 ml-1" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

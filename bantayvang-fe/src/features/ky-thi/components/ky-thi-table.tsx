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
import { Trash2, Pencil, Building2, ClipboardList, MonitorPlay, Trophy } from 'lucide-react'
import type { ExamCampaignDto } from '../types'
import { STATUS_OPTIONS } from '../constants'
import { formatDate, cn } from '@/lib/utils'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface KyThiTableProps {
  examCampaigns: ExamCampaignDto[]
  isLoading: boolean
  showKhoa?: boolean   // Admin bật để thấy cột Khoa/Đơn vị
  onView: (examCampaign: ExamCampaignDto) => void
  onEdit: (examCampaign: ExamCampaignDto) => void
  onDelete: (examCampaign: ExamCampaignDto) => void
  onChangeStatus: (examCampaign: ExamCampaignDto, status: string) => void
  onMonitor?: (examCampaign: ExamCampaignDto) => void
}

const statusColors: Record<string, string> = {
  DangChuanBi: 'bg-muted text-muted-foreground',
  DangDienRa: 'bg-success/10 text-success',
  TamDung: 'bg-warning/15 text-warning-text',
  DaKetThuc: 'bg-muted text-muted-foreground',
}

export function KyThiTable({ examCampaigns, isLoading, showKhoa = false, onView, onEdit, onDelete, onChangeStatus, onMonitor }: KyThiTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-2 rounded-xl border border-border overflow-hidden p-2">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    )
  }

  if (examCampaigns.length === 0) {
    return (
      <div className="rounded-xl border-2 border-dashed border-border">
        <EmptyState
          icon={Trophy}
          title="Chưa có kỳ thi nào"
          description='Nhấn "Tạo kỳ thi" để bắt đầu'
        />
      </div>
    )
  }

  return (
    <TableContainer>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-center">Quản lý</TableHead>
            <TableHead>Mã kỳ thi</TableHead>
            <TableHead>Tên kỳ thi</TableHead>
            {showKhoa && (
              <TableHead>
                <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />Khoa / Đơn vị</span>
              </TableHead>
            )}
            <TableHead>Thời gian</TableHead>
            <TableHead className="text-center">Đề / Thí sinh</TableHead>
            <TableHead className="text-center">Đúng tối thiểu</TableHead>
            <TableHead>Trạng thái</TableHead>
            <TableHead className="text-right">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {examCampaigns.map((k) => (
            <TableRow key={k.id}>
              <TableCell className="text-center">
                <div className="flex flex-col gap-1 items-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onView(k)}
                    className="h-8 w-full justify-start gap-1.5 text-xs text-info border-info/30 hover:bg-info/10 hover:text-info font-medium whitespace-nowrap"
                  >
                    <ClipboardList className="h-3.5 w-3.5" />
                    Quản lý đề
                  </Button>
                  {onMonitor && (k.status === 'DangDienRa' || k.status === 'DangChuanBi') && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onMonitor(k)}
                      className="h-8 w-full justify-start gap-1.5 text-xs text-success border-success/30 hover:bg-success/10 hover:text-success font-medium whitespace-nowrap"
                    >
                      <MonitorPlay className="h-3.5 w-3.5" />
                      Giám sát thi
                    </Button>
                  )}
                </div>
              </TableCell>
              <TableCell className="font-mono text-xs text-muted-foreground">{k.campaignCode}</TableCell>
              <TableCell>
                <button
                  onClick={() => onView(k)}
                  className="font-medium text-primary hover:underline text-left focus:outline-none transition-colors"
                >
                  {k.campaignName}
                </button>
                {k.isPracticeMode && (
                  <Badge variant="default" className="text-[10px] mt-0.5 ml-1">Luyện tập</Badge>
                )}
                {/* Chỉ hiện tên khoa dưới tên khi KHÔNG hiện cột Khoa riêng */}
                {!showKhoa && k.departmentNames.length > 0 && (
                  <p className="text-xs text-muted-foreground mt-0.5">{k.departmentNames.join(', ')}</p>
                )}
                {k.accessMode === 'AssignedList' && (
                  <Badge variant="warning" className="text-[10px] mt-0.5 block w-fit">Danh sách chỉ định</Badge>
                )}
              </TableCell>
              {showKhoa && (
                <TableCell>
                  {k.accessMode === 'AssignedList' ? (
                    <Badge variant="warning" className="whitespace-nowrap">Danh sách chỉ định</Badge>
                  ) : k.departmentNames.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {k.departmentNames.map((name) => (
                        <Badge key={name} variant="info" className="whitespace-nowrap">
                          <Building2 className="h-3 w-3" />
                          {name}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <Badge variant="neutral" className="whitespace-nowrap">Tất cả các khoa</Badge>
                  )}
                </TableCell>
              )}
              <TableCell className="text-muted-foreground text-xs">
                <div className="font-medium text-foreground/80">{formatDate(k.startTime)}</div>
                {k.endTime && (
                  <div className="text-muted-foreground mt-0.5">đến {formatDate(k.endTime)}</div>
                )}
              </TableCell>
              <TableCell className="text-center text-muted-foreground">
                <span className="font-medium">{k.totalExamPapers}</span>
                <span className="text-muted-foreground text-xs"> đề</span>
                {k.totalCandidates > 0 && (
                  <span className="text-xs text-muted-foreground block">{k.totalCandidates} người</span>
                )}
              </TableCell>
              <TableCell className="text-center text-muted-foreground">
                {k.minPassQuestions !== undefined && k.minPassQuestions !== null ? (
                  <span className="font-medium text-foreground">{k.minPassQuestions} câu</span>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell>
                <Select value={k.status || STATUS_OPTIONS[0].value} onValueChange={(v) => onChangeStatus(k, v)}>
                  <SelectTrigger
                    className={cn(
                      'h-auto w-auto text-xs font-medium px-2 py-1 rounded-full border-0 cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary gap-1',
                      statusColors[k.status || ''] || 'bg-muted text-muted-foreground'
                    )}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end gap-1.5">
                  <Button variant="ghost" size="icon" title="Sửa kỳ thi" onClick={() => onEdit(k)} className="h-8 w-8 text-muted-foreground hover:text-warning">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" title="Xóa kỳ thi" onClick={() => onDelete(k)} className="h-8 w-8 text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

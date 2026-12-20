import { useParams, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { ArrowLeft, Users, AlertTriangle } from 'lucide-react'
import { useMonitorSignalR } from './use-monitor-signalr'
import { StudentMonitorCard } from './student-monitor-card'
import { examMonitorApi } from '../../api'
import { toast } from '@/lib/toast'
import { useConfirm } from '@/components/ui/confirm-dialog'

export function ExamMonitorPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const examCampaignId = parseInt(id || '0')

  const { students, loading } = useMonitorSignalR(examCampaignId)

  async function handleForceSubmit(submissionId: number) {
    const ok = await confirm({
      title: 'Đuổi thí sinh này?',
      description: 'Bài thi sẽ bị nộp ngay lập tức.',
      variant: 'destructive',
      confirmText: 'Đuổi thi',
    })
    if (!ok) return

    try {
      const res = await examMonitorApi.forceSubmitSession(submissionId)
      if (res.data.success) {
        toast.success('Đã đình chỉ thí sinh thành công')
      } else {
        toast.error(res.data.message || 'Lỗi khi đình chỉ thí sinh')
      }
    } catch (error) {
      toast.error('Lỗi kết nối khi đình chỉ')
    }
  }

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2].map((i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
        </div>
      </div>
    )
  }

  const activeCount = students.filter(s => s.status !== 'Completed').length
  const warningCount = students.filter(s => s.warningCount > 0 && s.status !== 'Completed').length

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate('/quan-ly-ky-thi')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Quay lại
        </Button>
        <h1 className="text-2xl font-bold text-foreground">Giám sát kỳ thi thời gian thực</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 flex flex-row items-center gap-4">
          <div className="p-3 bg-info/10 rounded-full">
            <Users className="w-6 h-6 text-info" />
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Tổng thí sinh đang thi</div>
            <div className="text-2xl font-bold text-foreground">{activeCount}</div>
          </div>
        </Card>
        <Card className="p-4 flex flex-row items-center gap-4">
          <div className="p-3 bg-warning/15 rounded-full">
            <AlertTriangle className="w-6 h-6 text-warning" />
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Có cảnh báo vi phạm</div>
            <div className="text-2xl font-bold text-warning-text">{warningCount}</div>
          </div>
        </Card>
      </div>

      {students.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-border">
          <EmptyState icon={Users} title="Không có thí sinh nào đang làm bài trong kỳ thi này" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {students.map(student => (
            <StudentMonitorCard
              key={student.examSubmissionId}
              student={student}
              onForceSubmit={handleForceSubmit}
            />
          ))}
        </div>
      )}
    </div>
  )
}

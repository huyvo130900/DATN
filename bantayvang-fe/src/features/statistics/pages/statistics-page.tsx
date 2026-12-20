import { useEffect, useState } from 'react'
import { statisticsApi, type DashboardDto, type ExamStatisticsDto } from '../api'
import { Users, FileQuestion, ClipboardList, Award, AlertTriangle, RefreshCw, BarChart2 } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import { examCampaignApi } from '@/features/ky-thi/api'
import type { ExamCampaignDto } from '@/features/ky-thi/types'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/ui/page-header'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAppSelector, useIsDeptManager } from '@/app/hooks'
import { StatCard } from '@/components/ui/stat-card'

export function StatisticsPage() {
  const currentUser = useAppSelector((state) => state.auth.user)
  const isDeptManager = useIsDeptManager()
  const myKhoa = currentUser?.deptManagerDeptName || currentUser?.department || null

  const [dashboard, setDashboard] = useState<DashboardDto | null>(null)
  const [examCampaigns, setExamCampaigns] = useState<ExamCampaignDto[]>([])
  const [examCampaignStats, setKyThiStats] = useState<ExamStatisticsDto | null>(null)
  const [selectedExamCampaignId, setSelectedKyThiId] = useState<number | ''>('')
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingExamCampaignStats, setIsLoadingKyThiStats] = useState(false)

  useEffect(() => {
     
    loadDashboard()
  }, [])

  useEffect(() => {
    if (selectedExamCampaignId) {
      loadExamCampaignStats(Number(selectedExamCampaignId))
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setKyThiStats(null)
    }
  }, [selectedExamCampaignId])

  async function loadDashboard() {
    setIsLoading(true)
    try {
      const [dashRes, examCampaignRes] = await Promise.all([
        statisticsApi.getDashboard(),
        examCampaignApi.getAll(),
      ])
      if (dashRes.data.success && dashRes.data.data) setDashboard(dashRes.data.data)
      if (examCampaignRes.data.success && examCampaignRes.data.data) setExamCampaigns(examCampaignRes.data.data)
    } catch {
      // silent
    } finally {
      setIsLoading(false)
    }
  }

  async function loadExamCampaignStats(id: number) {
    setIsLoadingKyThiStats(true)
    try {
      const res = await statisticsApi.getKyThiStatistics(id)
      if (res.data.success && res.data.data) setKyThiStats(res.data.data)
    } catch {
      // silent
    } finally {
      setIsLoadingKyThiStats(false)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    )
  }

  if (!dashboard) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Không thể tải dữ liệu thống kê</p>
        <button onClick={loadDashboard} className="mt-3 text-primary text-sm hover:underline">Thử lại</button>
      </div>
    )
  }

  const maxDistCount = Math.max(
    ...(examCampaignStats?.scoreDistribution.map((d) => d.count) || [1]),
    1
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Thống kê hệ thống"
        description={
          isDeptManager && myKhoa ? (
            <span className="text-info">
              📊 Khoa: <strong>{myKhoa}</strong> — Chỉ hiển thị số liệu của khoa bạn
            </span>
          ) : undefined
        }
        actions={
          <button
            onClick={loadDashboard}
            className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground border border-input rounded-lg px-3 py-1.5 hover:bg-muted transition-colors w-full sm:w-auto"
          >
            <RefreshCw className="h-4 w-4" />
            Làm mới
          </button>
        }
      />

      {/* Global stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard icon={Users} label="Người dùng" value={dashboard.totalUsers} sub={`${dashboard.activeUsers} hoạt động`} bgColor="bg-primary/10" color="text-primary" />
        <StatCard icon={FileQuestion} label="Câu hỏi" value={dashboard.totalQuestions} bgColor="bg-success/10" color="text-success" />
        <StatCard icon={ClipboardList} label="Đề thi" value={dashboard.totalExams} sub={`${dashboard.activeExams} đang mở`} bgColor="bg-info/10" color="text-info" />
        <StatCard icon={Award} label="Bài thi" value={dashboard.totalSubmissions} sub={`${dashboard.completedExams} hoàn thành`} bgColor="bg-primary/10" color="text-primary" />
        <StatCard icon={AlertTriangle} label="Cảnh báo GTC" value={dashboard.totalCheatingWarnings} bgColor="bg-warning/15" color="text-warning-text" />
      </div>

      {/* Average + Progress */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5 text-center">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Điểm trung bình hệ thống</p>
          <p className="text-5xl font-bold text-primary">{dashboard.averageScore.toFixed(1)}</p>
          <p className="text-xs text-muted-foreground mt-2">/ 10 điểm</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-3">Tình trạng bài thi</p>
          <div className="space-y-2">
            {[
              { label: 'Đang làm', value: dashboard.inProgressExams, color: 'bg-info', max: dashboard.totalSubmissions },
              { label: 'Hoàn thành', value: dashboard.completedExams, color: 'bg-success', max: dashboard.totalSubmissions },
            ].map((item) => (
              <div key={item.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">{item.label}</span>
                  <span className="font-semibold text-foreground/80">{item.value}</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full ${item.color} rounded-full transition-all duration-700`}
                    style={{ width: `${item.max > 0 ? (item.value / item.max) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-3">Hoạt động gần đây</p>
          <div className="space-y-2 max-h-28 overflow-y-auto">
            {dashboard.recentActivities.slice(0, 5).map((a, i) => (
              <div key={i} className="flex items-start gap-2 text-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-1" />
                <div className="min-w-0">
                  <p className="text-foreground/80 truncate">{a.description}</p>
                  <p className="text-muted-foreground">{formatDate(a.timestamp)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Per-exam statistics */}
      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart2 className="h-5 w-5 text-primary" />
            <h2 className="font-semibold text-foreground">Thống kê theo kỳ thi</h2>
          </div>
          <Select
            value={selectedExamCampaignId ? String(selectedExamCampaignId) : '__none__'}
            onValueChange={(v) => setSelectedKyThiId(v === '__none__' ? '' : Number(v))}
          >
            <SelectTrigger className="h-9 min-w-[240px]">
              <SelectValue placeholder="— Chọn kỳ thi —" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">— Chọn kỳ thi —</SelectItem>
              {examCampaigns.map((k) => (
                <SelectItem key={k.id} value={String(k.id)}>{k.campaignCode} — {k.campaignName}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {!selectedExamCampaignId && (
          <div className="py-16 text-center text-muted-foreground">
            <BarChart2 className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p>Chọn kỳ thi để xem thống kê chi tiết</p>
          </div>
        )}

        {selectedExamCampaignId && isLoadingExamCampaignStats && (
          <div className="py-12 text-center text-muted-foreground animate-pulse">Đang tải...</div>
        )}

        {selectedExamCampaignId && !isLoadingExamCampaignStats && examCampaignStats && (
          <div className="p-5 space-y-5">
            {/* Exam summary stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Thí sinh tham gia', value: examCampaignStats.totalParticipants, cls: 'text-foreground/80' },
                { label: 'Tỷ lệ đạt', value: `${examCampaignStats.passRate.toFixed(1)}%`, cls: 'text-success' },
                { label: 'Điểm TB', value: examCampaignStats.averageScore.toFixed(1), cls: 'text-primary' },
                { label: 'Cao nhất / Thấp nhất', value: `${examCampaignStats.highestScore} / ${examCampaignStats.lowestScore}`, cls: 'text-muted-foreground' },
              ].map((s) => (
                <div key={s.label} className="bg-muted rounded-xl p-4 text-center border border-border">
                  <p className={`text-xl font-bold ${s.cls}`}>{s.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Pass/fail bar */}
            <div className="bg-muted rounded-xl p-4 border border-border">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-success font-medium">Đạt: {examCampaignStats.passCount}</span>
                <span className="text-destructive font-medium">Không đạt: {examCampaignStats.failCount}</span>
              </div>
              {examCampaignStats.totalParticipants > 0 && (
                <div className="h-4 bg-destructive/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-success rounded-full transition-all duration-700"
                    style={{ width: `${(examCampaignStats.passCount / examCampaignStats.totalParticipants) * 100}%` }}
                  />
                </div>
              )}
            </div>

            {/* Score distribution chart */}
            {examCampaignStats.scoreDistribution.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-foreground/90 mb-3">Phân phối điểm</h3>
                <div className="space-y-2">
                  {examCampaignStats.scoreDistribution.map((dist) => (
                    <div key={dist.range} className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-20 text-right shrink-0">{dist.range}</span>
                      <div className="flex-1 h-6 bg-muted rounded-lg overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-lg transition-all duration-500 flex items-center justify-end pr-2"
                          style={{
                            width: `${(dist.count / maxDistCount) * 100}%`,
                            minWidth: dist.count > 0 ? '2rem' : '0',
                          }}
                        >
                          {dist.count > 0 && (
                            <span className="text-[11px] text-primary-foreground font-semibold">{dist.count}</span>
                          )}
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground w-12 shrink-0">
                        {dist.percentage.toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  )
}

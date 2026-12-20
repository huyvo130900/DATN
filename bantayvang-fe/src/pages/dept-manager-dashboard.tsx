import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { DepartmentDashboardDto } from '@/features/departments/types'
import { departmentApi } from '@/features/departments/api'
import { FileQuestion, Users, BarChart3, CalendarDays, ChevronRight, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'

export function DeptManagerDashboard() {
  const navigate = useNavigate()
  const [dashboard, setDashboard] = useState<DepartmentDashboardDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)


  async function loadDashboard(isRefresh = false) {
    if (isRefresh) setLoading(true)
    setError(null)
    try {
      // Gọi API backend — trả về dữ liệu thực của khoa mà người dùng đang quản lý
      const res = await departmentApi.getMyDashboard()
      if (res.data?.success && res.data.data) {
        setDashboard(res.data.data)
      } else {
        setError(res.data?.message || 'Không thể tải dữ liệu tổng quan')
      }
    } catch (err: any) {
      const e = err as { response?: { data?: { message?: string } } }
      const msg = e.response?.data?.message || 'Không thể tải dữ liệu tổng quan. Vui lòng thử lại.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDashboard(false)
  }, [])  


  const stats = [
    {
      label: 'Câu hỏi',
      value: dashboard?.totalQuestions ?? 0,
      icon: FileQuestion,
      color: 'text-info',
      bg: 'bg-info/10',
      path: '/dept-manager/questions',
    },
    {
      label: 'Kỳ thi',
      value: dashboard?.totalExams ?? 0,
      icon: CalendarDays,
      color: 'text-purple-500 dark:text-purple-400',
      bg: 'bg-purple-50 dark:bg-purple-950/40',
      path: '/dept-manager/ky-thi',
    },
    {
      label: 'Thí sinh',
      value: dashboard?.totalCandidates ?? 0,
      icon: Users,
      color: 'text-success',
      bg: 'bg-success/10',
      path: '/dept-manager/results',
    },
    {
      label: 'Điểm TB',
      value: (dashboard?.averageScore ?? 0) > 0
        ? dashboard!.averageScore.toFixed(1)
        : '—',
      icon: BarChart3,
      color: 'text-orange-500 dark:text-orange-400',
      bg: 'bg-orange-50 dark:bg-orange-950/40',
      path: '/dept-manager/results',
    },
  ]

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <PageHeader
        title="Tổng quan"
        description={dashboard?.departmentName ? `Khoa: ${dashboard.departmentName}` : 'Dashboard Quản lý Khoa'}
        actions={
          <Button variant="ghost" size="sm" onClick={() => loadDashboard(true)} disabled={loading} className="w-full sm:w-auto justify-center">
            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>
        }
      />

      {/* Error banner */}
      {error && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Đang tải...</div>
      ) : (
        <>
          {/* Stats grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.map(s => (
              <button
                key={s.label}
                onClick={() => navigate(s.path)}
                className="bg-card rounded-xl border border-border p-4 sm:p-5 text-left hover:shadow-md transition-shadow"
              >
                <div className={`inline-flex p-2 rounded-lg ${s.bg} mb-3`}>
                  <s.icon className={`h-5 w-5 ${s.color}`} />
                </div>
                <p className="text-xl sm:text-2xl font-bold text-foreground">{s.value}</p>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">{s.label}</p>
              </button>
            ))}
          </div>

          {/* Kỳ thi gần đây */}
          <div className="bg-card rounded-xl border border-border">
            <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-border">
              <h2 className="font-semibold text-foreground flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-info" />
                Kỳ thi của khoa
              </h2>
              <Button variant="ghost" size="sm" onClick={() => navigate('/dept-manager/ky-thi')}>
                Xem tất cả <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>

            {!dashboard?.recentCampaigns?.length ? (
              <div className="text-center py-12 text-muted-foreground">Chưa có kỳ thi nào</div>
            ) : (
              <div className="divide-y">
                {dashboard.recentCampaigns.map(kt => (
                  <div
                    key={kt.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between px-4 sm:px-6 py-4 hover:bg-muted cursor-pointer gap-2"
                    onClick={() => navigate('/dept-manager/ky-thi')}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground truncate">{kt.campaignName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {kt.examCount} đề thi • {kt.candidateCount} thí sinh
                      </p>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto shrink-0 mt-1 sm:mt-0">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        kt.status === 'DangDienRa'
                          ? 'bg-success/10 text-success'
                          : kt.status === 'DaKetThuc'
                          ? 'bg-muted text-muted-foreground'
                          : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400'
                      }`}>
                        {kt.status === 'DangDienRa' ? 'Đang diễn ra'
                          : kt.status === 'DaKetThuc' ? 'Đã kết thúc'
                          : 'Chuẩn bị'}
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground hidden sm:block" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

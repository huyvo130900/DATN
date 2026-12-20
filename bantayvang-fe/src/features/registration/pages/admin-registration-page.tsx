import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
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
import { Check, X, UserPlus } from 'lucide-react'
import { registrationApi } from '../api'
import type { ExamRegistrationDto } from '../types'
import { toast } from '@/lib/toast'

export function AdminRegistrationPage() {
  const [registrations, setRegistrations] = useState<ExamRegistrationDto[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const fetchRegistrations = useCallback(async () => {
    try {
      const res = await registrationApi.getPending()
      setRegistrations(res.data)
    } catch (error) {
      toast.error('Không thể tải danh sách đăng ký')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRegistrations()
  }, [fetchRegistrations])

  async function handleApprove(id: number) {
    try {
      await registrationApi.approve(id)
      toast.success('Đã duyệt và tạo tài khoản thành công')
      fetchRegistrations()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Có lỗi khi duyệt')
    }
  }

  async function handleReject(id: number) {
    const reason = window.prompt('Nhập lý do từ chối (tùy chọn):')
    if (reason === null) return // Canceled

    try {
      await registrationApi.reject(id, { reason })
      toast.success('Đã từ chối đơn đăng ký')
      fetchRegistrations()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Có lỗi khi từ chối')
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Duyệt đăng ký dự thi</CardTitle>
          <CardDescription>Danh sách thí sinh tự do đang chờ phê duyệt vào hệ thống</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2 rounded-xl border border-border overflow-hidden p-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : registrations.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-border">
              <EmptyState icon={UserPlus} title="Không có đơn đăng ký nào đang chờ duyệt" />
            </div>
          ) : (
            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Họ tên</TableHead>
                    <TableHead>CCCD/Liên hệ</TableHead>
                    <TableHead>Chuyên môn</TableHead>
                    <TableHead>Đơn vị</TableHead>
                    <TableHead>Nguyện vọng Khoa</TableHead>
                    <TableHead>Mục đích</TableHead>
                    <TableHead>Ngày ĐK</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {registrations.map((reg) => (
                    <TableRow key={reg.id}>
                      <TableCell className="font-medium text-foreground">{reg.fullName}</TableCell>
                      <TableCell>
                        <div className="text-sm">{reg.idCardNumber}</div>
                        <div className="text-xs text-muted-foreground">{reg.phoneNumber}</div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{reg.major || '-'}</TableCell>
                      <TableCell className="text-muted-foreground">{reg.workUnit || '-'}</TableCell>
                      <TableCell>
                        {reg.departmentName ? (
                          <Badge variant="info">{reg.departmentName}</Badge>
                        ) : '-'}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{reg.examPurpose || '-'}</TableCell>
                      <TableCell className="text-muted-foreground">{new Date(reg.registrationDate).toLocaleDateString('vi-VN')}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" className="text-success border-success/30 hover:bg-success/10" onClick={() => handleApprove(reg.id)}>
                            <Check className="w-4 h-4 mr-1" /> Duyệt
                          </Button>
                          <Button size="sm" variant="outline" className="text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => handleReject(reg.id)}>
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

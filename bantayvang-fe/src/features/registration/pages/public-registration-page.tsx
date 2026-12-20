import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { registrationApi } from '../api'
import { departmentApi } from '@/features/departments/api'
import type { DepartmentDto } from '@/features/departments/types'
import { toast as toastLib } from '@/lib/toast'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'


export function PublicRegistrationPage() {
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [departments, setDepartments] = useState<DepartmentDto[]>([])

  const [formData, setFormData] = useState({
    fullName: '',
    idCardNumber: '',
    phoneNumber: '',
    email: '',
    password: '',
    workUnit: '',
    major: '',
    departmentId: '',
    examPurpose: '',
  })

  // Đăng ký công khai không còn bước xác thực email bằng mã OTP (yêu cầu nghiệp vụ): thí sinh
  // ngoài điền form là gửi được hồ sơ ngay. Email vẫn bắt buộc vì hệ thống gửi thông báo duyệt
  // kèm thông tin đăng nhập về đó, nhưng việc đối chiếu địa chỉ email do quản trị viên thực hiện
  // ở bước duyệt hồ sơ.

  useEffect(() => {
    async function fetchDepartments() {
      try {
        const res = await departmentApi.getAll({ status: true })
        if (res.data) {
          const list = Array.isArray(res.data.data) ? res.data.data : (Array.isArray(res.data) ? res.data : [])
          setDepartments(list)
        }
      } catch (error) {
        console.error('Failed to load departments', error)
      }
    }
    fetchDepartments()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formData.fullName || !formData.idCardNumber || !formData.phoneNumber || !formData.email || !formData.password) {
      toastLib.error('Vui lòng điền đầy đủ các trường bắt buộc')
      return
    }
    // BUG FIX: department used to be optional here - a registration approved with no department
    // produces an account with an empty Department, which the exam-list filter treats as
    // "no restriction" and shows every campaign of every department. Require it up front.
    if (!formData.departmentId) {
      toastLib.error('Vui lòng chọn khoa/phòng muốn thi')
      return
    }
    setIsSubmitting(true)
    try {
      await registrationApi.create({
        ...formData,
        departmentId: formData.departmentId ? parseInt(formData.departmentId) : undefined,
      })
      toastLib.success('Đăng ký thành công! Vui lòng chờ thông báo duyệt qua email/sđt.')
      setTimeout(() => navigate('/login'), 2000)
    } catch (error: any) {
      toastLib.error(error.response?.data?.message || 'Có lỗi xảy ra khi đăng ký')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#5b8e23] via-[#70aa30] to-[#426b15] p-4">
      <Card className="w-full max-w-2xl shadow-2xl border-0 backdrop-blur-sm bg-white/95 my-8">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center mb-4">
            <img src="/logoBVND2.png" alt="Logo BVND2" className="w-16 h-16 object-contain" />
          </div>
          <CardTitle className="text-2xl text-gray-800">Đăng ký dự thi</CardTitle>
          <CardDescription className="text-gray-500 text-sm">
            Dành cho thí sinh ngoài bệnh viện
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="fullName" className="text-sm font-medium leading-none">Họ và tên *</label>
                <Input
                  id="fullName"
                  placeholder="Nguyễn Văn A"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="idCardNumber" className="text-sm font-medium leading-none">Số CCCD *</label>
                <Input
                  id="idCardNumber"
                  placeholder="Căn cước công dân"
                  value={formData.idCardNumber}
                  onChange={(e) => setFormData({ ...formData, idCardNumber: e.target.value })}
                  required
                />
                <p className="text-xs text-gray-500">Được dùng làm Tên đăng nhập</p>
              </div>
              
              <div className="space-y-2">
                <label htmlFor="phoneNumber" className="text-sm font-medium leading-none">Số điện thoại *</label>
                <Input
                  id="phoneNumber"
                  placeholder="0912345678"
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label htmlFor="email" className="text-sm font-medium leading-none">Email *</label>
                <Input
                  id="email"
                  type="email"
                  placeholder="example@gmail.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
                <p className="text-xs text-gray-500">
                  Kết quả duyệt hồ sơ và thông tin đăng nhập sẽ được gửi về địa chỉ này
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium leading-none">Mật khẩu *</label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Tự tạo mật khẩu"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  minLength={6}
                  required
                />
                <p className="text-xs text-gray-500">Ít nhất 6 ký tự</p>
              </div>
              <div className="space-y-2">
                <label htmlFor="major" className="text-sm font-medium leading-none">Chức danh / Chuyên ngành</label>
                <Input
                  id="major"
                  placeholder="Điều dưỡng, Bác sĩ..."
                  value={formData.major}
                  onChange={(e) => setFormData({ ...formData, major: e.target.value })}
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <label htmlFor="workUnit" className="text-sm font-medium leading-none">Đơn vị công tác hiện tại</label>
                <Input
                  id="workUnit"
                  placeholder="Sinh viên trường Y, BV Đa khoa Tỉnh..."
                  value={formData.workUnit}
                  onChange={(e) => setFormData({ ...formData, workUnit: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="department" className="text-sm font-medium leading-none">Khoa / Phòng muốn thi *</label>
                <Select
                  value={formData.departmentId || '__none__'}
                  onValueChange={(v) => setFormData({ ...formData, departmentId: v === '__none__' ? '' : v })}
                >
                  <SelectTrigger id="department" className="w-full">
                    <SelectValue placeholder="Chọn khoa / phòng" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Chọn khoa / phòng</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={d.id.toString()}>
                        {d.departmentName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label htmlFor="examPurpose" className="text-sm font-medium leading-none">Mục đích dự thi</label>
                <Select
                  value={formData.examPurpose || '__none__'}
                  onValueChange={(v) => setFormData({ ...formData, examPurpose: v === '__none__' ? '' : v })}
                >
                  <SelectTrigger id="examPurpose" className="w-full">
                    <SelectValue placeholder="Chọn mục đích" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Chọn mục đích</SelectItem>
                    <SelectItem value="Tuyển dụng">Tuyển dụng</SelectItem>
                    <SelectItem value="Lấy chứng chỉ">Lấy chứng chỉ</SelectItem>
                    <SelectItem value="Thực tập">Thực tập</SelectItem>
                    <SelectItem value="Khác">Khác</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-4">
              <Button
                type="submit"
                className="w-full py-6 text-lg font-bold rounded-xl transition-all hover:scale-[1.02] shadow-xl bg-[#5b8e23] hover:bg-[#4a731c] hover:shadow-2xl disabled:opacity-50 disabled:hover:scale-100"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Đang xử lý...' : 'Gửi Đăng Ký'}
              </Button>
              <Button type="button" variant="outline" className="w-full" onClick={() => navigate('/login')} disabled={isSubmitting}>
                Quay lại Đăng nhập
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

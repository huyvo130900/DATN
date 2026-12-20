import { test, expect } from '@playwright/test'
import { mintToken } from './jwt-helper'
import { loginWithToken } from './auth-helper'

test.describe('Vai trò Quản lý khoa (Dept Manager)', () => {
  test('Đăng nhập -> dashboard đúng khoa, sidebar đúng các mục dành riêng', async ({ page }) => {
    const token = mintToken({
      userId: 305,
      username: 'THP07',
      fullName: 'Phạm Lâm Lạc Thư',
      roleId: 5,
      roleName: 'DeptManager',
      department: 'Công xa',
      managedDeptId: 13,
    })
    await loginWithToken(page, token, '/dept-manager/dashboard')
    await expect(page).toHaveURL(/\/dept-manager\/dashboard/, { timeout: 10_000 })
    await expect(page.getByText('Công xa').first()).toBeVisible({ timeout: 10_000 })

    // Menu Quan ly khoa da duoc mo rong co chu dich (xem deptManagerNavItems trong
    // components/layout/nav-config.ts): them Nguoi dung, Thong ke, Audit Log - deu da bi
    // backend thu hep ve dung khoa cua minh. Hai muc chi danh cho Admin van phai vang mat.
    const allowedItems = [
      'Tổng quan', 'Người dùng', 'Ngân hàng câu hỏi', 'Kỳ thi', 'Kết quả thi',
      'Chấm điểm', 'Duyệt đăng ký', 'Thống kê', 'Audit Log', 'Thông báo',
    ]
    for (const label of allowedItems) {
      await expect(page.getByRole('link', { name: label })).toBeVisible()
    }
    const forbiddenItems = ['Khoa/Phòng ban', 'Loại câu hỏi']
    for (const label of forbiddenItems) {
      await expect(page.getByRole('link', { name: label })).toHaveCount(0)
    }
  })

  test('Điều hướng thẳng vào /admin/users -> bị chặn, không render trang admin', async ({ page }) => {
    const token = mintToken({
      userId: 305,
      username: 'THP07',
      fullName: 'Phạm Lâm Lạc Thư',
      roleId: 5,
      roleName: 'DeptManager',
      department: 'Công xa',
      managedDeptId: 13,
    })
    await loginWithToken(page, token, '/admin/users')
    await expect(page).not.toHaveURL(/\/admin\/users/, { timeout: 10_000 })
    // ProtectedRoute dieu huong DeptManager ve trang mac dinh cua ho, khong phai trang admin.
    await expect(page).toHaveURL(/\/dept-manager/)
  })
})
